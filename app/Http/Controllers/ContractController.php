<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreContractRequest;
use App\Http\Requests\UpdateContractRequest;
use App\Models\Contract;
use App\Models\ContractTemplate;
use App\Models\Designation;
use App\Models\Parameter;
use App\Models\Quote;
use App\Models\Service;
use App\Models\Setting;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class ContractController extends Controller
{
    /**
     * Show the form for creating a new Contract scoped to one Designation sheet.
     */
    public function create(Quote $quote, Designation $designation, Request $request): Response|RedirectResponse
    {
        $this->authorizeQuoteAccess($quote, $request);
        $designation->loadMissing('initialForm');
        abort_if((int) $designation->initialForm?->quote_id !== (int) $quote->id, 404);

        if ($quote->status === 'cancelled') {
            return to_route('quotes.show', ['quote' => $quote->id])
                ->with('error', 'No se puede generar un Contrato para una cotización anulada.');
        }

        $template = ContractTemplate::active()->first();

        if (! $template) {
            return to_route('quotes.designations.show', [
                'quote' => $quote->id,
                'designation' => $designation->id,
            ])->with('error', 'No existe una plantilla de contrato activa configurada en el sistema.');
        }

        $this->loadContractContext($quote, $designation);

        $designationServiceIds = $this->extractDesignationServiceIds($designation);
        $contractedServiceIds = $this->extractContractServiceIds($designation->contracts);
        $eligibleServiceIds = array_values(array_diff($designationServiceIds, $contractedServiceIds));

        if ($eligibleServiceIds === []) {
            return to_route('quotes.designations.show', [
                'quote' => $quote->id,
                'designation' => $designation->id,
            ])->with('error', 'Todos los servicios de esta Hoja de Designación ya cuentan con contrato.');
        }

        return Inertia::render('contracts/create', [
            'quote' => $quote,
            'sourceInitialForm' => $designation->initialForm,
            'sourceDesignation' => $designation,
            'template' => [
                'id' => $template->id,
                'name' => $template->name,
                'header_data' => $template->header_data,
                'clauses' => $template->clauses,
            ],
            'companyServices' => $this->loadCompanyServices(),
            'parameters' => $this->loadActiveParameters(),
            'eligibleServiceIds' => $eligibleServiceIds,
            'nextContractNumber' => Contract::generateNextNumber(),
            'clientParameterGroup' => $this->resolveClientParameterGroup($quote),
        ]);
    }

    /**
     * Store a newly created Contract under its parent Designation.
     */
    public function store(StoreContractRequest $request, Quote $quote): RedirectResponse
    {
        if ($quote->status === 'cancelled') {
            return back()->with('error', 'No se puede generar un Contrato para una cotización anulada.');
        }

        $template = ContractTemplate::active()->first();

        if (! $template) {
            return back()->with('error', 'No existe una plantilla de contrato activa configurada en el sistema.');
        }

        $validated = $request->validated();
        $designation = Designation::with('initialForm:id,quote_id')->findOrFail($validated['designation_id']);
        abort_if((int) $designation->initialForm?->quote_id !== (int) $quote->id, 404);

        $serviceRows = $this->buildServiceRows($designation, $validated['service_ids']);

        $contract = DB::transaction(function () use ($quote, $designation, $template, $validated, $serviceRows) {
            $created = $designation->contracts()->create([
                'contract_template_id' => $template->id,
                'contract_number' => trim((string) $validated['contract_number']),
                'form_date' => $validated['form_date'],
                'contract_data' => $validated['contract_data'],
                'template_snapshot' => [
                    'name' => $template->name,
                    'header_data' => $template->header_data,
                    'clauses' => $template->clauses,
                ],
            ]);

            $created->services()->createMany($serviceRows);
            $quote->syncWorkflowStatus();

            return $created;
        });

        return to_route('quotes.contracts.show', [
            'quote' => $quote->id,
            'contract' => $contract->id,
        ])->with('success', "Contrato {$contract->contract_number} de {$quote->code} registrado correctamente.");
    }

    /**
     * Display (view or edit) an existing Contract within its parent Designation.
     */
    public function show(Quote $quote, Contract $contract, Request $request): Response
    {
        $this->authorizeQuoteAccess($quote, $request);
        $contract->loadMissing('designation.initialForm');
        abort_if((int) $contract->designation?->initialForm?->quote_id !== (int) $quote->id, 404);

        $sourceDesignation = $contract->designation;
        $this->loadContractContext($quote, $sourceDesignation);

        $activeContract = $sourceDesignation->contracts->firstWhere('id', $contract->id) ?? $contract;

        $designationServiceIds = $this->extractDesignationServiceIds($sourceDesignation);
        $allContractedIds = $this->extractContractServiceIds($sourceDesignation->contracts);
        $contractedInOther = $this->extractContractServiceIds(
            $sourceDesignation->contracts->where('id', '!=', $activeContract->id)
        );

        $eligibleServiceIds = array_values(array_diff($designationServiceIds, $contractedInOther));
        $pendingServiceIds = array_values(array_diff($designationServiceIds, $allContractedIds));

        $snapshot = $activeContract->template_snapshot ?? [];
        $templatePayload = [
            'id' => $activeContract->contract_template_id ?? 0,
            'name' => $snapshot['name'] ?? 'Plantilla de Contrato',
            'header_data' => $snapshot['header_data'] ?? [],
            'clauses' => $snapshot['clauses'] ?? [],
        ];

        return Inertia::render('contracts/show', [
            'quote' => $quote,
            'sourceInitialForm' => $sourceDesignation->initialForm,
            'sourceDesignation' => $sourceDesignation,
            'activeContract' => $activeContract,
            'template' => $templatePayload,
            'companyServices' => $this->loadCompanyServices(),
            'parameters' => $this->loadActiveParameters(),
            'eligibleServiceIds' => $eligibleServiceIds,
            'pendingServiceIds' => $pendingServiceIds,
            'clientParameterGroup' => $this->resolveClientParameterGroup($quote),
        ]);
    }

    /**
     * Update an existing Contract within its parent Designation.
     */
    public function update(UpdateContractRequest $request, Quote $quote, Contract $contract): RedirectResponse
    {
        $contract->loadMissing('designation.initialForm:id,quote_id');
        abort_if((int) $contract->designation?->initialForm?->quote_id !== (int) $quote->id, 404);

        if ($quote->status === 'cancelled') {
            return back()->with('error', 'No se puede modificar este Contrato porque la cotización está anulada.');
        }

        $validated = $request->validated();
        $serviceRows = $this->buildServiceRows($contract->designation, $validated['service_ids']);

        DB::transaction(function () use ($quote, $contract, $validated, $serviceRows) {
            $contract->update([
                'contract_number' => trim((string) $validated['contract_number']),
                'form_date' => $validated['form_date'],
                'contract_data' => $validated['contract_data'],
            ]);

            $contract->services()->delete();
            $contract->services()->createMany($serviceRows);
            $quote->syncWorkflowStatus();
        });

        return to_route('quotes.contracts.show', [
            'quote' => $quote->id,
            'contract' => $contract->id,
        ])->with('success', "Contrato {$contract->contract_number} de {$quote->code} actualizado correctamente.");
    }

    /**
     * Remove a Contract (Admin only) and resynchronize the parent Quote workflow status.
     */
    public function destroy(Quote $quote, Contract $contract): RedirectResponse
    {
        $contract->loadMissing('designation.initialForm:id,quote_id');
        abort_if((int) $contract->designation?->initialForm?->quote_id !== (int) $quote->id, 404);

        if ($quote->status === 'cancelled') {
            return back()->with('error', 'No se puede eliminar este Contrato porque la cotización está anulada.');
        }

        $sourceDesignation = $contract->designation;
        $contractNumber = $contract->contract_number;

        DB::transaction(function () use ($quote, $contract) {
            $contract->delete();
            $quote->syncWorkflowStatus();
        });

        $remainingContract = $sourceDesignation->contracts()->orderBy('id', 'asc')->first();

        if ($remainingContract) {
            return to_route('quotes.contracts.show', [
                'quote' => $quote->id,
                'contract' => $remainingContract->id,
            ])->with('success', "Contrato {$contractNumber} de {$quote->code} eliminado correctamente.");
        }

        return to_route('quotes.designations.show', [
            'quote' => $quote->id,
            'designation' => $sourceDesignation->id,
        ])->with('success', "Contrato {$contractNumber} de {$quote->code} eliminado correctamente.");
    }

    /**
     * Build persistence rows for contract_services directly from the parent Designation's services.
     *
     * @param  list<int>  $serviceIds
     * @return list<array<string, int>>
     */
    protected function buildServiceRows(Designation $designation, array $serviceIds): array
    {
        $dsByServiceId = $designation->services()->get()->keyBy('service_id');

        $rows = [];
        foreach ($serviceIds as $serviceId) {
            $id = (int) $serviceId;
            $ds = $dsByServiceId->get($id);

            $rows[] = [
                'designation_service_id' => $ds->id,
                'service_id' => $id,
            ];
        }

        return $rows;
    }

    /**
     * Ensure the authenticated user (admin or quote owner seller) can manage contracts for this quote.
     */
    protected function authorizeQuoteAccess(Quote $quote, Request $request): void
    {
        $user = $request->user();

        abort_if(
            ! $user || (! $user->isAdmin() && $quote->seller_id !== $user->id),
            403,
            'No tienes permiso para acceder a los contratos de esta cotización.'
        );
    }

    /**
     * Load only the quote metadata and the parent Designation's linear subtree.
     */
    protected function loadContractContext(Quote $quote, Designation $designation): void
    {
        $quote->load([
            'client',
            'seller:id,name,email',
            'floorGroups.floors',
            'quoteServices' => function ($query) {
                $query->with([
                    'floorGroup:id,table_name',
                    'service' => function ($sq) {
                        $sq->select(['id', 'name', 'category', 'description'])
                            ->with([
                                'formulas' => function ($fq) {
                                    $fq->with('variables:id,name,type,value_type,default_value,options')
                                        ->orderBy('is_subtotal', 'asc')
                                        ->orderBy('id', 'asc');
                                },
                            ]);
                    },
                ])->orderBy('id', 'asc');
            },
        ]);

        $designation->load([
            'initialForm.services',
            'services',
            'contracts' => function ($query) {
                $query->with('services')->orderBy('id', 'asc');
            },
        ]);
    }

    /**
     * Load the company services catalog rendered in the contract table.
     *
     * @return Collection<int, Service>
     */
    protected function loadCompanyServices(): Collection
    {
        return Service::orderBy('id', 'asc')
            ->get(['id', 'name', 'category', 'description']);
    }

    /**
     * Load active parameters needed to compute contract technical metrics.
     *
     * @return Collection<int, Parameter>
     */
    protected function loadActiveParameters(): Collection
    {
        return Parameter::active()
            ->orderBy('group', 'asc')
            ->orderBy('name', 'asc')
            ->get(['id', 'group', 'group_label', 'scope', 'name', 'type', 'value', 'description']);
    }

    /**
     * Extract unique service IDs assigned to a single Designation sheet.
     *
     * @return list<int>
     */
    protected function extractDesignationServiceIds(Designation $designation): array
    {
        return $designation->services
            ->pluck('service_id')
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values()
            ->all();
    }

    /**
     * Extract unique service IDs across a collection of Contract records.
     *
     * @param  \Illuminate\Support\Collection<int, Contract>  $contracts
     * @return list<int>
     */
    protected function extractContractServiceIds($contracts): array
    {
        return $contracts
            ->flatMap(fn (Contract $contract) => $contract->services->pluck('service_id'))
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values()
            ->all();
    }

    /**
     * Resolve the configured client location parameter group for the quote.
     */
    protected function resolveClientParameterGroup(Quote $quote): string
    {
        $filledSettings = $quote->filled_settings ?? [];

        return array_key_exists('client_parameter_group', $filledSettings)
            ? ($filledSettings['client_parameter_group'] ?? '')
            : Setting::get('quote_client_parameter_group', '');
    }
}
