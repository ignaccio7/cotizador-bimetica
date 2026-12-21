<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreDesignationRequest;
use App\Http\Requests\UpdateDesignationRequest;
use App\Models\Designation;
use App\Models\InitialForm;
use App\Models\Parameter;
use App\Models\Quote;
use App\Models\Setting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DesignationController extends Controller
{
    /**
     * Show the form for creating a new Designation sheet scoped to one Initial Form.
     */
    public function create(Quote $quote, InitialForm $initialForm, Request $request): Response|RedirectResponse
    {
        $this->authorizeQuoteAccess($quote, $request);
        abort_if((int) $initialForm->quote_id !== (int) $quote->id, 404);

        if ($quote->status === 'cancelled') {
            return to_route('quotes.show', ['quote' => $quote->id])
                ->with('error', 'No se puede generar una Hoja de Designación para una cotización anulada.');
        }

        $this->loadDesignationContext($quote, $initialForm);

        $formServiceIds = $this->extractFormServiceIds($initialForm);
        $alreadyDesignatedIds = $this->extractDesignationServiceIds($initialForm->designations);
        $eligibleServiceIds = array_values(array_diff($formServiceIds, $alreadyDesignatedIds));

        if ($eligibleServiceIds === []) {
            return to_route('quotes.initial-forms.show', [
                'quote' => $quote->id,
                'initialForm' => $initialForm->id,
            ])->with('error', 'Todos los servicios de este Formulario Inicial ya cuentan con Hoja de Designación.');
        }

        $projectTypeConfig = $this->resolveProjectTypeConfig($quote);

        return Inertia::render('designations/create', [
            'quote' => $quote,
            'sourceInitialForm' => $initialForm,
            'eligibleServiceIds' => $eligibleServiceIds,
            'clientParameterGroup' => $this->resolveClientParameterGroup($quote),
            'projectTypeOptions' => $projectTypeConfig['options'],
            'defaultProjectType' => $projectTypeConfig['default'],
        ]);
    }

    /**
     * Store a newly created Designation sheet under its parent Initial Form.
     */
    public function store(StoreDesignationRequest $request, Quote $quote): RedirectResponse
    {
        if ($quote->status === 'cancelled') {
            return back()->with('error', 'No se puede generar una Hoja de Designación para una cotización anulada.');
        }

        $validated = $request->validated();
        $initialForm = InitialForm::where('id', $validated['initial_form_id'])
            ->where('quote_id', $quote->id)
            ->firstOrFail();

        $serviceRows = $this->buildServiceRows($initialForm, $validated['services']);

        $designation = DB::transaction(function () use ($quote, $initialForm, $validated, $serviceRows) {
            $created = $initialForm->designations()->create([
                'form_date' => $validated['form_date'],
            ]);

            $created->services()->createMany($serviceRows);
            $quote->syncWorkflowStatus();

            return $created;
        });

        return to_route('quotes.designations.show', [
            'quote' => $quote->id,
            'designation' => $designation->id,
        ])->with('success', "Hoja de Designación de {$quote->code} registrada correctamente.");
    }

    /**
     * Display (view, edit or print) an existing Designation sheet within its parent Initial Form.
     */
    public function show(Quote $quote, Designation $designation, Request $request): Response
    {
        $this->authorizeQuoteAccess($quote, $request);
        $designation->loadMissing('initialForm');
        abort_if((int) $designation->initialForm?->quote_id !== (int) $quote->id, 404);

        $sourceInitialForm = $designation->initialForm;
        $this->loadDesignationContext($quote, $sourceInitialForm);

        $activeDesignation = $sourceInitialForm->designations->firstWhere('id', $designation->id) ?? $designation;

        $formServiceIds = $this->extractFormServiceIds($sourceInitialForm);
        $allDesignatedInForm = $this->extractDesignationServiceIds($sourceInitialForm->designations);
        $designatedInOther = $this->extractDesignationServiceIds(
            $sourceInitialForm->designations->where('id', '!=', $activeDesignation->id)
        );

        $eligibleServiceIds = array_values(array_diff($formServiceIds, $designatedInOther));
        $pendingServiceIds = array_values(array_diff($formServiceIds, $allDesignatedInForm));

        $projectTypeConfig = $this->resolveProjectTypeConfig($quote);

        return Inertia::render('designations/show', [
            'quote' => $quote,
            'sourceInitialForm' => $sourceInitialForm,
            'activeDesignation' => $activeDesignation,
            'eligibleServiceIds' => $eligibleServiceIds,
            'pendingServiceIds' => $pendingServiceIds,
            'clientParameterGroup' => $this->resolveClientParameterGroup($quote),
            'projectTypeOptions' => $projectTypeConfig['options'],
            'defaultProjectType' => $projectTypeConfig['default'],
        ]);
    }

    /**
     * Update an existing Designation sheet preserving service IDs linked to Contracts.
     */
    public function update(UpdateDesignationRequest $request, Quote $quote, Designation $designation): RedirectResponse
    {
        $designation->loadMissing('initialForm');
        abort_if((int) $designation->initialForm?->quote_id !== (int) $quote->id, 404);

        if ($quote->status === 'cancelled') {
            return back()->with('error', 'No se puede modificar esta Hoja de Designación porque la cotización está anulada.');
        }

        $validated = $request->validated();
        $serviceRows = $this->buildServiceRows($designation->initialForm, $validated['services']);

        DB::transaction(function () use ($designation, $validated, $serviceRows) {
            $designation->update([
                'form_date' => $validated['form_date'],
            ]);

            $this->syncServices($designation, $serviceRows);
        });

        return to_route('quotes.designations.show', [
            'quote' => $quote->id,
            'designation' => $designation->id,
        ])->with('success', "Hoja de Designación de {$quote->code} actualizada correctamente.");
    }

    /**
     * Remove a Designation sheet when it has no child Contracts.
     */
    public function destroy(Quote $quote, Designation $designation, Request $request): RedirectResponse
    {
        $this->authorizeQuoteAccess($quote, $request);
        $designation->loadMissing('initialForm');
        abort_if((int) $designation->initialForm?->quote_id !== (int) $quote->id, 404);

        if ($quote->status === 'cancelled') {
            return back()->with('error', 'No se puede eliminar esta Hoja de Designación porque la cotización está anulada.');
        }

        if ($designation->contracts()->exists()) {
            return back()->with('error', 'No se puede eliminar esta Hoja de Designación porque ya tiene Contratos asociados.');
        }

        $sourceInitialForm = $designation->initialForm;

        DB::transaction(function () use ($quote, $designation) {
            $designation->delete();
            $quote->syncWorkflowStatus();
        });

        $remainingDesignation = $sourceInitialForm->designations()->orderBy('id', 'asc')->first();

        if ($remainingDesignation) {
            return to_route('quotes.designations.show', [
                'quote' => $quote->id,
                'designation' => $remainingDesignation->id,
            ])->with('success', "Hoja de Designación de {$quote->code} eliminada correctamente.");
        }

        return to_route('quotes.initial-forms.show', [
            'quote' => $quote->id,
            'initialForm' => $sourceInitialForm->id,
        ])->with('success', "Hoja de Designación de {$quote->code} eliminada correctamente.");
    }

    /**
     * Ensure the authenticated user is allowed to manage designations for the quote.
     */
    protected function authorizeQuoteAccess(Quote $quote, Request $request): void
    {
        $user = $request->user();

        abort_if(
            ! $user || (! $user->isAdmin() && $quote->seller_id !== $user->id),
            403,
            'No tienes permiso para acceder a la Hoja de Designación de esta cotización.'
        );
    }

    /**
     * Load only the quote metadata and the parent Initial Form's linear subtree.
     */
    protected function loadDesignationContext(Quote $quote, InitialForm $initialForm): void
    {
        $quote->load([
            'client',
            'clients',
            'seller:id,name,email',
            'floorGroups.floors',
            'quoteServices.service:id,name,category,description',
            'quoteServices.floorGroup:id,table_name',
        ]);

        $initialForm->load([
            'services',
            'designations' => function ($query) {
                $query->select(['id', 'initial_form_id', 'form_date'])
                    ->orderBy('id', 'asc')
                    ->with([
                        'services.contractService:id,designation_service_id,contract_id,service_id',
                        'contracts' => function ($conQuery) {
                            $conQuery->select(['id', 'designation_id', 'contract_number', 'form_date'])
                                ->orderBy('id', 'asc')
                                ->with('services:id,contract_id,service_id');
                        },
                    ]);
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

    /**
     * Resolve active options and quote-inherited default for the Designation project type selector.
     *
     * @return array{options: list<string>, default: string}
     */
    protected function resolveProjectTypeConfig(Quote $quote): array
    {
        $group = (string) Setting::get('quote_project_type_parameter_group', '');

        if ($group === '') {
            return ['options' => [], 'default' => ''];
        }

        $options = Parameter::active()
            ->where('group', $group)
            ->orderBy('id', 'asc')
            ->pluck('name')
            ->values()
            ->all();

        $filledParams = $quote->filled_parameters ?? [];
        $default = trim((string) ($filledParams["{$group}_label"] ?? ''));

        return [
            'options' => $options,
            'default' => $default,
        ];
    }

    /**
     * Build persistence rows for designation_services directly from the parent Initial Form's services.
     *
     * @param  list<array<string, mixed>>  $services
     * @return list<array<string, mixed>>
     */
    protected function buildServiceRows(InitialForm $initialForm, array $services): array
    {
        $ifsByServiceId = $initialForm->services()->get()->keyBy('service_id');

        $rows = [];
        foreach ($services as $item) {
            $serviceId = (int) $item['service_id'];
            $ifs = $ifsByServiceId->get($serviceId);

            $rows[] = [
                'initial_form_service_id' => $ifs->id,
                'service_id' => $serviceId,
                'project_type' => trim((string) $item['project_type']),
            ];
        }

        return $rows;
    }

    /**
     * Update existing DesignationService rows in place to preserve Contract links,
     * insert newly added services, and delete unchecked services without a Contract.
     *
     * @param  list<array<string, mixed>>  $serviceRows
     */
    protected function syncServices(Designation $designation, array $serviceRows): void
    {
        $existingByServiceId = $designation->services()->get()->keyBy('service_id');
        $incomingServiceIds = [];

        foreach ($serviceRows as $row) {
            $serviceId = (int) $row['service_id'];
            $incomingServiceIds[] = $serviceId;
            $existing = $existingByServiceId->get($serviceId);

            if ($existing) {
                $existing->update($row);
            } else {
                $designation->services()->create($row);
            }
        }

        $designation->services()
            ->whereNotIn('service_id', $incomingServiceIds)
            ->doesntHave('contractService')
            ->delete();
    }

    /**
     * Extract unique service IDs belonging to a single Initial Form.
     *
     * @return list<int>
     */
    protected function extractFormServiceIds(InitialForm $initialForm): array
    {
        return $initialForm->services
            ->pluck('service_id')
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values()
            ->all();
    }

    /**
     * Extract unique service IDs across a collection of Designation records.
     *
     * @param  \Illuminate\Support\Collection<int, Designation>  $designations
     * @return list<int>
     */
    protected function extractDesignationServiceIds($designations): array
    {
        return $designations
            ->flatMap(fn (Designation $des) => $des->services->pluck('service_id'))
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values()
            ->all();
    }
}
