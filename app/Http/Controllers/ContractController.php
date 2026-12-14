<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreContractRequest;
use App\Http\Requests\UpdateContractRequest;
use App\Models\Contract;
use App\Models\ContractService;
use App\Models\ContractTemplate;
use App\Models\Designation;
use App\Models\DesignationService;
use App\Models\InitialForm;
use App\Models\InitialFormService;
use App\Models\Parameter;
use App\Models\Quote;
use App\Models\Service;
use App\Models\Setting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class ContractController extends Controller
{
    /**
     * Show the form for creating a new Contract from a designation's originating initial form.
     */
    public function create(Quote $quote, Designation $designation, Request $request): Response|RedirectResponse
    {
        $this->authorizeQuoteAccess($quote, $request);
        abort_if((int) $designation->quote_id !== (int) $quote->id, 404);

        $this->loadQuoteContext($quote);

        if ($quote->status === 'cancelled') {
            return to_route('quotes.show', ['quote' => $quote->id])
                ->with('error', 'No se puede generar un Contrato para una cotización anulada.');
        }

        $sourceDesignation = $quote->designations->firstWhere('id', $designation->id) ?? $designation;
        $sourceInitialForm = $sourceDesignation->initial_form_id
            ? $quote->initialForms->firstWhere('id', $sourceDesignation->initial_form_id)
            : null;

        if (! $sourceInitialForm) {
            return to_route('quotes.designations.show', [
                'quote' => $quote->id,
                'designation' => $sourceDesignation->id,
            ])->with('error', 'No existe un Formulario Inicial asociado a esta Hoja de Designación.');
        }

        $template = ContractTemplate::active()->first();

        if (! $template) {
            return to_route('quotes.designations.show', [
                'quote' => $quote->id,
                'designation' => $sourceDesignation->id,
            ])->with('error', 'No existe una plantilla de contrato activa configurada en el sistema.');
        }

        // Todos los servicios formalizados en todos los Formularios Iniciales de esta cotización
        $formalizedServiceIds = $quote->initialForms
            ->flatMap(fn ($form) => $form->services->pluck('service_id'))
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values()
            ->all();

        // Servicios de esta cotización que ya tienen un contrato creado
        $contractedServiceIds = $quote->initialForms
            ->flatMap(fn ($form) => $form->contracts->flatMap(fn ($contract) => $contract->services->pluck('service_id')))
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values()
            ->all();

        // Elegibles: todos los servicios formalizados de la cotización que aún no tienen contrato
        $eligibleServiceIds = array_values(array_diff($formalizedServiceIds, $contractedServiceIds));

        if ($eligibleServiceIds === []) {
            return to_route('quotes.designations.show', [
                'quote' => $quote->id,
                'designation' => $sourceDesignation->id,
            ])->with('error', 'Todos los servicios formalizados de esta cotización ya cuentan con contrato.');
        }

        // Premarcados: los servicios que vienen de la Hoja de Designación actual
        $sourceDesignationServiceIds = $sourceDesignation->services
            ->pluck('service_id')
            ->map(fn ($id) => (int) $id)
            ->all();

        $preselectedServiceIds = array_values(array_intersect($sourceDesignationServiceIds, $eligibleServiceIds));

        $companyServices = Service::orderBy('id', 'asc')
            ->get(['id', 'name', 'category', 'description']);

        $parameters = Parameter::active()
            ->orderBy('group', 'asc')
            ->orderBy('name', 'asc')
            ->get(['id', 'group', 'group_label', 'scope', 'name', 'type', 'value', 'description']);

        $existingContracts = $quote->initialForms
            ->flatMap(fn ($form) => $form->contracts)
            ->sortBy('id')
            ->values();

        return Inertia::render('contracts/create', [
            'quote' => $quote,
            'sourceInitialForm' => $sourceInitialForm,
            'sourceDesignation' => $sourceDesignation,
            'existingContracts' => $existingContracts,
            'template' => [
                'id' => $template->id,
                'name' => $template->name,
                'header_data' => $template->header_data,
                'clauses' => $template->clauses,
            ],
            'companyServices' => $companyServices,
            'parameters' => $parameters,
            'eligibleServiceIds' => $eligibleServiceIds,
            'preselectedServiceIds' => $preselectedServiceIds,
            'nextContractNumber' => Contract::generateNextNumber(),
            'clientParameterGroup' => $this->resolveClientParameterGroup($quote),
        ]);
    }

    /**
     * Store a newly created Contract for the specified quote.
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
        $initialForm = InitialForm::where('id', $validated['initial_form_id'])
            ->where('quote_id', $quote->id)
            ->firstOrFail();

        $serviceRows = $this->buildServiceRows($quote, $validated['service_ids']);

        $contract = DB::transaction(function () use ($quote, $initialForm, $template, $validated, $serviceRows) {
            $created = $initialForm->contracts()->create([
                'designation_id' => $validated['designation_id'] ?? null,
                'contract_template_id' => $template->id,
                'contract_number' => Contract::generateNextNumber(),
                'issue_date' => $validated['issue_date'],
                'contract_data' => $validated['contract_data'],
                'template_snapshot' => [
                    'name' => $template->name,
                    'header_data' => $template->header_data,
                    'clauses' => $template->clauses,
                ],
            ]);

            $created->services()->createMany($serviceRows);
            $this->syncQuoteSignedStatus($quote);

            return $created;
        });

        return to_route('quotes.contracts.show', [
            'quote' => $quote->id,
            'contract' => $contract->id,
        ])->with('success', "Contrato {$contract->contract_number} de {$quote->code} registrado correctamente.");
    }

    /**
     * Display (view or edit) an existing Contract for the specified quote.
     */
    public function show(Quote $quote, Contract $contract, Request $request): Response
    {
        $this->authorizeQuoteAccess($quote, $request);
        $contract->loadMissing('initialForm:id,quote_id');
        abort_if((int) $contract->initialForm?->quote_id !== (int) $quote->id, 404);

        $this->loadQuoteContext($quote);

        $existingContracts = $quote->initialForms
            ->flatMap(fn ($form) => $form->contracts)
            ->sortBy('id')
            ->values();

        $activeContract = $existingContracts->firstWhere('id', $contract->id) ?? $contract;

        $formalizedServiceIds = $quote->initialForms
            ->flatMap(fn ($form) => $form->services->pluck('service_id'))
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values()
            ->all();

        $allContractedIds = $existingContracts
            ->flatMap(fn ($item) => $item->services->pluck('service_id'))
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values()
            ->all();

        $contractedInOtherContracts = $existingContracts
            ->where('id', '!=', $activeContract->id)
            ->flatMap(fn ($item) => $item->services->pluck('service_id'))
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values()
            ->all();

        $eligibleServiceIds = array_values(array_diff($formalizedServiceIds, $contractedInOtherContracts));
        $pendingServiceIds = array_values(array_diff($formalizedServiceIds, $allContractedIds));

        $sourceInitialForm = $quote->initialForms->firstWhere('id', $activeContract->initial_form_id);
        $sourceDesignation = $activeContract->designation_id
            ? $quote->designations->firstWhere('id', $activeContract->designation_id)
            : $quote->designations->first();

        $snapshot = $activeContract->template_snapshot ?? [];
        $templatePayload = [
            'id' => $activeContract->contract_template_id ?? 0,
            'name' => $snapshot['name'] ?? 'Plantilla de Contrato',
            'header_data' => $snapshot['header_data'] ?? [],
            'clauses' => $snapshot['clauses'] ?? [],
        ];

        $companyServices = Service::orderBy('id', 'asc')
            ->get(['id', 'name', 'category', 'description']);

        $parameters = Parameter::active()
            ->orderBy('group', 'asc')
            ->orderBy('name', 'asc')
            ->get(['id', 'group', 'group_label', 'scope', 'name', 'type', 'value', 'description']);

        return Inertia::render('contracts/show', [
            'quote' => $quote,
            'sourceInitialForm' => $sourceInitialForm,
            'sourceDesignation' => $sourceDesignation,
            'activeContract' => $activeContract,
            'existingContracts' => $existingContracts,
            'template' => $templatePayload,
            'companyServices' => $companyServices,
            'parameters' => $parameters,
            'eligibleServiceIds' => $eligibleServiceIds,
            'pendingServiceIds' => $pendingServiceIds,
            'clientParameterGroup' => $this->resolveClientParameterGroup($quote),
        ]);
    }

    /**
     * Update an existing Contract for the specified quote.
     */
    public function update(UpdateContractRequest $request, Quote $quote, Contract $contract): RedirectResponse
    {
        $contract->loadMissing('initialForm:id,quote_id');
        abort_if((int) $contract->initialForm?->quote_id !== (int) $quote->id, 404);

        if ($quote->status === 'cancelled') {
            return back()->with('error', 'No se puede modificar este Contrato porque la cotización está anulada.');
        }

        $validated = $request->validated();
        $serviceRows = $this->buildServiceRows($quote, $validated['service_ids']);

        DB::transaction(function () use ($quote, $contract, $validated, $serviceRows) {
            $contract->update([
                'issue_date' => $validated['issue_date'],
                'contract_data' => $validated['contract_data'],
            ]);

            $contract->services()->delete();
            $contract->services()->createMany($serviceRows);
            $this->syncQuoteSignedStatus($quote);
        });

        return to_route('quotes.contracts.show', [
            'quote' => $quote->id,
            'contract' => $contract->id,
        ])->with('success', "Contrato {$contract->contract_number} de {$quote->code} actualizado correctamente.");
    }

    /**
     * Build persistence rows for contract_services cross-referencing initial form and designation services.
     *
     * @param  list<int>  $serviceIds
     * @return list<array<string, int|null>>
     */
    protected function buildServiceRows(Quote $quote, array $serviceIds): array
    {
        $ifsByServiceId = InitialFormService::whereHas('initialForm', function ($query) use ($quote) {
            $query->where('quote_id', $quote->id);
        })->get()->keyBy('service_id');

        $dsByServiceId = DesignationService::whereHas('designation', function ($query) use ($quote) {
            $query->where('quote_id', $quote->id);
        })->get()->keyBy('service_id');

        $rows = [];
        foreach ($serviceIds as $serviceId) {
            $id = (int) $serviceId;
            $rows[] = [
                'initial_form_service_id' => $ifsByServiceId->get($id)?->id,
                'designation_service_id' => $dsByServiceId->get($id)?->id,
                'service_id' => $id,
            ];
        }

        return $rows;
    }

    /**
     * Transition quote status to signed only when all formalized services have a contract.
     */
    protected function syncQuoteSignedStatus(Quote $quote): void
    {
        $formalizedIds = InitialFormService::whereHas('initialForm', function ($query) use ($quote) {
            $query->where('quote_id', $quote->id);
        })->pluck('service_id')->map(fn ($id) => (int) $id)->unique()->values()->all();

        $contractedIds = ContractService::whereHas('contract.initialForm', function ($query) use ($quote) {
            $query->where('quote_id', $quote->id);
        })->pluck('service_id')->map(fn ($id) => (int) $id)->unique()->values()->all();

        if ($formalizedIds !== [] && array_diff($formalizedIds, $contractedIds) === []) {
            $quote->update(['status' => 'signed']);

            return;
        }

        if ($quote->status === 'signed') {
            $fallbackStatus = $quote->designations()->exists() ? 'designated' : 'formalized';
            $quote->update(['status' => $fallbackStatus]);
        }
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
     * Load all relations needed to render the Contract creation screen.
     */
    protected function loadQuoteContext(Quote $quote): void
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
            'initialForms' => function ($query) {
                $query->with([
                    'services',
                    'contracts' => function ($cq) {
                        $cq->with('services')->orderBy('id', 'asc');
                    },
                ])->orderBy('id', 'asc');
            },
            'designations' => function ($query) {
                $query->with('services')->orderBy('id', 'asc');
            },
        ]);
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
