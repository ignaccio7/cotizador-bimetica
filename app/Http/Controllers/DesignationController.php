<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreDesignationRequest;
use App\Http\Requests\UpdateDesignationRequest;
use App\Models\Designation;
use App\Models\InitialForm;
use App\Models\InitialFormService;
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
     * Show the form for creating a new Designation sheet from a quote's formalized services.
     */
    public function create(Quote $quote, InitialForm $initialForm, Request $request): Response|RedirectResponse
    {
        $this->authorizeQuoteAccess($quote, $request);
        abort_if((int) $initialForm->quote_id !== (int) $quote->id, 404);

        $this->loadQuoteContext($quote);

        if ($quote->status === 'cancelled') {
            return to_route('quotes.show', ['quote' => $quote->id])
                ->with('error', 'No se puede generar una Hoja de Designación para una cotización anulada.');
        }

        $sourceInitialForm = $quote->initialForms->firstWhere('id', $initialForm->id) ?? $initialForm;

        $formalizedServiceIds = $this->extractServiceIds($quote->initialForms);
        $closedServiceIds = $this->extractServiceIds($quote->designations);
        $eligibleServiceIds = array_values(array_diff($formalizedServiceIds, $closedServiceIds));

        if ($eligibleServiceIds === []) {
            return to_route('quotes.initial-forms.show', [
                'quote' => $quote->id,
                'initialForm' => $sourceInitialForm->id,
            ])->with('error', 'Todos los servicios formalizados de esta cotización ya cuentan con Hoja de Designación.');
        }

        $sourceServiceIds = $sourceInitialForm->services
            ->pluck('service_id')
            ->map(fn ($id) => (int) $id)
            ->all();
        $preselectedServiceIds = array_values(array_intersect($sourceServiceIds, $eligibleServiceIds));

        return Inertia::render('designations/create', [
            'quote' => $quote,
            'sourceInitialForm' => $sourceInitialForm,
            'eligibleServiceIds' => $eligibleServiceIds,
            'preselectedServiceIds' => $preselectedServiceIds,
            'clientParameterGroup' => $this->resolveClientParameterGroup($quote),
        ]);
    }

    /**
     * Store a newly created Designation sheet for the specified quote.
     */
    public function store(StoreDesignationRequest $request, Quote $quote): RedirectResponse
    {
        if ($quote->status === 'cancelled') {
            return back()->with('error', 'No se puede generar una Hoja de Designación para una cotización anulada.');
        }

        $validated = $request->validated();
        $serviceRows = $this->buildServiceRows($quote, $validated['services']);

        $designation = DB::transaction(function () use ($quote, $validated, $serviceRows) {
            $created = $quote->designations()->create([
                'initial_form_id' => $validated['initial_form_id'] ?? null,
                'contract_date' => $validated['contract_date'],
            ]);

            $created->services()->createMany($serviceRows);

            if ($quote->status === 'formalized') {
                $quote->update(['status' => 'designated']);
            }

            return $created;
        });

        return to_route('quotes.designations.show', [
            'quote' => $quote->id,
            'designation' => $designation->id,
        ])->with('success', "Hoja de Designación de {$quote->code} registrada correctamente.");
    }

    /**
     * Display (view, edit or print) an existing Designation sheet for the specified quote.
     */
    public function show(Quote $quote, Designation $designation, Request $request): Response
    {
        $this->authorizeQuoteAccess($quote, $request);
        abort_if((int) $designation->quote_id !== (int) $quote->id, 404);

        $this->loadQuoteContext($quote);

        $activeDesignation = $quote->designations->firstWhere('id', $designation->id) ?? $designation;

        $formalizedServiceIds = $this->extractServiceIds($quote->initialForms);
        $allClosedIds = $this->extractServiceIds($quote->designations);
        $closedInOtherDesignations = $this->extractServiceIds(
            $quote->designations->where('id', '!=', $activeDesignation->id)
        );

        $eligibleServiceIds = array_values(array_diff($formalizedServiceIds, $closedInOtherDesignations));
        $pendingServiceIds = array_values(array_diff($formalizedServiceIds, $allClosedIds));

        $sourceInitialForm = $activeDesignation->initial_form_id
            ? $quote->initialForms->firstWhere('id', $activeDesignation->initial_form_id)
            : $quote->initialForms->first();

        return Inertia::render('designations/show', [
            'quote' => $quote,
            'activeDesignation' => $activeDesignation,
            'sourceInitialForm' => $sourceInitialForm,
            'eligibleServiceIds' => $eligibleServiceIds,
            'pendingServiceIds' => $pendingServiceIds,
            'clientParameterGroup' => $this->resolveClientParameterGroup($quote),
        ]);
    }

    /**
     * Update an existing Designation sheet for the specified quote.
     */
    public function update(UpdateDesignationRequest $request, Quote $quote, Designation $designation): RedirectResponse
    {
        abort_if((int) $designation->quote_id !== (int) $quote->id, 404);

        if (in_array($quote->status, ['cancelled', 'signed'], true)) {
            return back()->with('error', 'No se puede modificar esta Hoja de Designación porque la cotización está firmada o anulada.');
        }

        $validated = $request->validated();
        $serviceRows = $this->buildServiceRows($quote, $validated['services']);

        DB::transaction(function () use ($designation, $validated, $serviceRows) {
            $designation->update([
                'contract_date' => $validated['contract_date'],
            ]);

            $designation->services()->delete();
            $designation->services()->createMany($serviceRows);
        });

        return to_route('quotes.designations.show', [
            'quote' => $quote->id,
            'designation' => $designation->id,
        ])->with('success', "Hoja de Designación de {$quote->code} actualizada correctamente.");
    }

    /**
     * Ensure the authenticated user is allowed to manage designations for the quote.
     */
    protected function authorizeQuoteAccess(Quote $quote, Request $request): void
    {
        $user = $request->user();

        abort_if(
            !$user || (!$user->isAdmin() && $quote->seller_id !== $user->id),
            403,
            'No tienes permiso para acceder a la Hoja de Designación de esta cotización.'
        );
    }

    /**
     * Load all relations needed to render the Designation screen.
     */
    protected function loadQuoteContext(Quote $quote): void
    {
        $quote->load([
            'client',
            'seller:id,name,email',
            'floorGroups.floors',
            'quoteServices.service:id,name,category,description',
            'quoteServices.floorGroup:id,table_name',
            'initialForms' => function ($query) {
                $query->with('services')->orderBy('id', 'asc');
            },
            'designations' => function ($query) {
                $query->with('services')->orderBy('id', 'asc');
            },
            'contracts' => function ($query) {
                $query->select([
                    'contracts.id',
                    'contracts.initial_form_id',
                    'contracts.designation_id',
                    'contracts.contract_number',
                    'contracts.issue_date',
                ])
                    ->orderBy('contracts.id', 'asc')
                    ->with('services:id,contract_id,service_id');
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
     * Build persistence rows for designation_services cross-referencing quote and initial form services.
     *
     * @param  list<array<string, mixed>>  $services
     * @return list<array<string, mixed>>
     */
    protected function buildServiceRows(Quote $quote, array $services): array
    {
        $quoteServicesByServiceId = $quote->quoteServices()->get()->keyBy('service_id');
        $initialFormServicesByServiceId = InitialFormService::whereHas('initialForm', function ($query) use ($quote) {
            $query->where('quote_id', $quote->id);
        })
            ->get()
            ->keyBy('service_id');

        $serviceRows = [];
        foreach ($services as $item) {
            $serviceId = (int) $item['service_id'];
            $qs = $quoteServicesByServiceId->get($serviceId);
            $ifs = $initialFormServicesByServiceId->get($serviceId);

            $serviceRows[] = [
                'quote_service_id' => $qs?->id,
                'initial_form_service_id' => $ifs?->id,
                'service_id' => $serviceId,
                'project_type' => trim((string) $item['project_type']),
            ];
        }

        return $serviceRows;
    }

    /**
     * Extract unique service IDs across a collection of InitialForm or Designation records.
     *
     * @param  \Illuminate\Support\Collection<int, mixed>  $records
     * @return list<int>
     */
    protected function extractServiceIds($records): array
    {
        return $records
            ->flatMap(fn ($record) => $record->services->pluck('service_id'))
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values()
            ->all();
    }
}
