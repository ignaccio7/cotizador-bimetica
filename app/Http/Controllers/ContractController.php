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
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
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
            $this->syncClientPersonalAddresses($quote, $validated['contract_data'] ?? []);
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
        $activeContract->load('services.acts:id,contract_service_id,type,act_date');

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

            // Preservar las filas de contract_services existentes para no borrar sus Actas (service_acts)
            $incomingServiceIds = collect($serviceRows)
                ->pluck('service_id')
                ->map(fn ($id) => (int) $id)
                ->all();

            $contract->services()
                ->whereNotIn('service_id', $incomingServiceIds)
                ->doesntHave('acts')
                ->delete();

            $existingServiceIds = $contract->services()
                ->pluck('service_id')
                ->map(fn ($id) => (int) $id)
                ->all();

            foreach ($serviceRows as $row) {
                if (! in_array((int) $row['service_id'], $existingServiceIds, true)) {
                    $contract->services()->create($row);
                }
            }

            $this->syncClientPersonalAddresses($quote, $validated['contract_data'] ?? []);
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
     * Render and stream the official printable PDF of a saved Contract with page numbering.
     */
    public function printPdf(Quote $quote, Contract $contract, Request $request): HttpResponse
    {
        $this->authorizeQuoteAccess($quote, $request);
        $contract->loadMissing([
            'designation.initialForm:id,quote_id',
            'services:id,contract_id,service_id',
        ]);
        abort_if((int) $contract->designation?->initialForm?->quote_id !== (int) $quote->id, 404);

        $snapshot = $contract->template_snapshot ?? [];
        $headerData = $snapshot['header_data'] ?? [];
        $orderedClauses = collect($snapshot['clauses'] ?? [])
            ->filter(fn (array $clause): bool => ! empty($clause['is_active']))
            ->sortBy('order')
            ->values()
            ->all();

        $contractData = $contract->contract_data ?? [];
        $selectedServiceIds = $contract->services
            ->pluck('service_id')
            ->map(fn ($id): int => (int) $id)
            ->unique()
            ->values()
            ->all();

        $legalDate = trim((string) ($contractData['legal_date'] ?? ''));
        if ($legalDate === '') {
            $legalDate = $contract->form_date ? $contract->form_date->format('d/m/Y') : '—';
        }

        // Blindaje para hosting compartido (ej. Hostinger donde public_html está fuera de base_path):
        // garantiza directorios escribibles y una ruta pública resoluble antes de instanciar DomPDF.
        File::ensureDirectoryExists(storage_path('fonts'));
        File::ensureDirectoryExists(storage_path('app/dompdf_tmp'));
        $configuredPublicPath = (string) config('dompdf.public_path', '');
        if ($configuredPublicPath === '' || realpath($configuredPublicPath) === false) {
            config([
                'dompdf.public_path' => is_dir(public_path()) ? public_path() : base_path(),
            ]);
        }

        $pdf = Pdf::loadView('pdf.contract', [
            'contractNumber' => $contract->contract_number,
            'headerData' => $headerData,
            'orderedClauses' => $orderedClauses,
            'contractData' => $contractData,
            'companyServices' => $this->loadCompanyServices(),
            'selectedServiceIds' => $selectedServiceIds,
            'legalDate' => $legalDate,
        ])->setPaper('letter', 'portrait');

        $pdf->render();

        $dompdf = $pdf->getDomPDF();
        $canvas = $dompdf->getCanvas();
        $fontMetrics = $dompdf->getFontMetrics();
        $font = $fontMetrics->getFont('DejaVu Serif', 'normal');
        $footerSize = 8.5;
        $totalPages = $canvas->get_page_count();
        $sampleWidth = $fontMetrics->getTextWidth("Página {$totalPages} | {$totalPages}", $font, $footerSize);
        $x = $canvas->get_width() - 62 - $sampleWidth;
        $y = $canvas->get_height() - 40;

        $canvas->page_text($x, $y, 'Página {PAGE_NUM} | {PAGE_COUNT}', $font, $footerSize, [0.25, 0.25, 0.25]);

        $safeNumber = preg_replace('/[^A-Za-z0-9_-]+/', '-', (string) $contract->contract_number) ?: (string) $contract->id;
        $filename = "Contrato-{$safeNumber}.pdf";

        return response($dompdf->output(), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => "inline; filename=\"{$filename}\"",
        ]);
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
            'clients',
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
            ->orderBy('created_at', 'asc')
            ->orderBy('id', 'asc')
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
     * Sync personal C.I. domiciles captured in the Contract onto each real Client row.
     *
     * @param  array<string, mixed>  $contractData
     */
    protected function syncClientPersonalAddresses(Quote $quote, array $contractData): void
    {
        $orderedClients = $quote->clients()->get()->values();
        if ($orderedClients->isEmpty() && $quote->client) {
            $orderedClients = collect([$quote->client]);
        }

        $primaryAddress = trim((string) ($contractData['client_address'] ?? ''));
        if ($primaryAddress !== '' && ($primary = $orderedClients->get(0))) {
            $primary->update(['address' => $primaryAddress]);
        }

        foreach ((array) ($contractData['additional_clients'] ?? []) as $idx => $extra) {
            if (! is_array($extra)) {
                continue;
            }
            $extraAddress = trim((string) ($extra['address'] ?? ''));
            if ($extraAddress !== '' && ($coOwner = $orderedClients->get((int) $idx + 1))) {
                $coOwner->update(['address' => $extraAddress]);
            }
        }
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
