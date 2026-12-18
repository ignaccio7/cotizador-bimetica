<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreInitialFormRequest;
use App\Http\Requests\UpdateInitialFormRequest;
use App\Models\InitialForm;
use App\Models\InitialFormService;
use App\Models\Parameter;
use App\Models\Quote;
use App\Models\Setting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class InitialFormController extends Controller
{
    /**
     * Show the form to create a new Initial Form with the pending quoted services.
     */
    public function create(Quote $quote, Request $request): Response|RedirectResponse
    {
        $this->authorizeQuoteAccess($quote, $request);
        $this->loadQuoteContext($quote);

        $initialForms = $quote->initialForms;
        $quotedServiceIds = $this->extractQuotedServiceIds($quote);
        $closedServiceIds = $this->extractClosedServiceIds($initialForms);
        $pendingServiceIds = array_values(array_diff($quotedServiceIds, $closedServiceIds));

        if ($pendingServiceIds === [] && $initialForms->isNotEmpty()) {
            return to_route('quotes.initial-forms.show', [
                'quote' => $quote->id,
                'initialForm' => $initialForms->last()->id,
            ]);
        }

        return Inertia::render(
            'initial-forms/show',
            $this->buildViewProps($quote, null, true, $closedServiceIds, $pendingServiceIds)
        );
    }

    /**
     * Display (view, edit or print) an existing Initial Form for the specified quote.
     */
    public function show(Quote $quote, InitialForm $initialForm, Request $request): Response
    {
        $this->authorizeQuoteAccess($quote, $request);
        abort_if((int) $initialForm->quote_id !== (int) $quote->id, 404);

        $this->loadQuoteContext($quote);

        $initialForms = $quote->initialForms;
        $activeInitialForm = $initialForms->firstWhere('id', $initialForm->id) ?? $initialForm;

        $quotedServiceIds = $this->extractQuotedServiceIds($quote);
        $allClosedServiceIds = $this->extractClosedServiceIds($initialForms);
        $pendingServiceIds = array_values(array_diff($quotedServiceIds, $allClosedServiceIds));
        $closedInOtherForms = $this->extractClosedServiceIds($initialForms->where('id', '!=', $activeInitialForm->id));

        return Inertia::render(
            'initial-forms/show',
            $this->buildViewProps($quote, $activeInitialForm, false, $closedInOtherForms, $pendingServiceIds)
        );
    }

    /**
     * Store a newly created Initial Form for the specified quote.
     */
    public function store(StoreInitialFormRequest $request, Quote $quote): RedirectResponse
    {
        if ($quote->status === 'cancelled') {
            return back()->with('error', 'No se puede generar un Formulario Inicial para una cotización anulada.');
        }

        $validated = $request->validated();
        $data = $this->buildPersistenceData($quote, $validated);

        $initialForm = DB::transaction(function () use ($quote, $data, $validated) {
            $form = $quote->initialForms()->create($data['header']);
            $form->services()->createMany($data['services']);
            $quote->syncWorkflowStatus();
            $this->syncClientCi($quote, $validated);

            return $form;
        });

        return to_route('quotes.initial-forms.show', ['quote' => $quote->id, 'initialForm' => $initialForm->id])
            ->with('success', "Formulario Inicial de {$quote->code} registrado correctamente.");
    }

    /**
     * Update an existing Initial Form for the specified quote.
     */
    public function update(UpdateInitialFormRequest $request, Quote $quote, InitialForm $initialForm): RedirectResponse
    {
        abort_if((int) $initialForm->quote_id !== (int) $quote->id, 404);

        if ($quote->status === 'cancelled') {
            return back()->with('error', 'No se puede modificar este Formulario Inicial porque la cotización está anulada.');
        }

        $validated = $request->validated();
        $data = $this->buildPersistenceData($quote, $validated);

        DB::transaction(function () use ($quote, $initialForm, $data, $validated) {
            $initialForm->update($data['header']);
            $this->syncServices($initialForm, $data['services']);
            $this->syncClientCi($quote, $validated);
        });

        return to_route('quotes.initial-forms.show', ['quote' => $quote->id, 'initialForm' => $initialForm->id])
            ->with('success', "Formulario Inicial de {$quote->code} actualizado correctamente.");
    }

    /**
     * Remove an Initial Form when it has no child Designation sheets.
     */
    public function destroy(Quote $quote, InitialForm $initialForm, Request $request): RedirectResponse
    {
        $this->authorizeQuoteAccess($quote, $request);
        abort_if((int) $initialForm->quote_id !== (int) $quote->id, 404);

        if ($quote->status === 'cancelled') {
            return back()->with('error', 'No se puede eliminar este Formulario Inicial porque la cotización está anulada.');
        }

        if ($initialForm->designations()->exists()) {
            return back()->with('error', 'No se puede eliminar este Formulario Inicial porque ya tiene Hojas de Designación asociadas.');
        }

        DB::transaction(function () use ($quote, $initialForm) {
            $initialForm->delete();
            $quote->syncWorkflowStatus();
        });

        $remainingForm = $quote->initialForms()->orderBy('id', 'asc')->first();

        if ($remainingForm) {
            return to_route('quotes.initial-forms.show', [
                'quote' => $quote->id,
                'initialForm' => $remainingForm->id,
            ])->with('success', "Formulario Inicial de {$quote->code} eliminado correctamente.");
        }

        return to_route('quotes.show', ['quote' => $quote->id])
            ->with('success', "Formulario Inicial de {$quote->code} eliminado correctamente.");
    }

    /**
     * Ensure the authenticated user is allowed to manage Initial Forms for the quote.
     */
    protected function authorizeQuoteAccess(Quote $quote, Request $request): void
    {
        $user = $request->user();

        abort_if(
            !$user || (!$user->isAdmin() && $quote->seller_id !== $user->id),
            403,
            'No tienes permiso para acceder al Formulario Inicial de esta cotización.'
        );
    }

    /**
     * Load all relations needed to render the Initial Form screen.
     */
    protected function loadQuoteContext(Quote $quote): void
    {
        $quote->load([
            'client',
            'seller:id,name,email',
            'floorGroups.floors',
            'quoteServices.service' => function ($query) {
                $query->select(['id', 'name', 'category', 'description'])
                    ->with([
                        'formulas' => function ($fq) {
                            $fq->with('variables:id,name,type,value_type,default_value,options')
                                ->orderBy('is_subtotal', 'asc')
                                ->orderBy('id', 'asc');
                        },
                    ]);
            },
            'quoteServices.floorGroup:id,table_name',
            'initialForms' => function ($query) {
                $query->with([
                    'services.designationService' => function ($dsQuery) {
                        $dsQuery->select(['id', 'initial_form_service_id', 'designation_id', 'service_id'])
                            ->with('contractService:id,designation_service_id,contract_id,service_id');
                    },
                    'designations' => function ($desQuery) {
                        $desQuery->select(['id', 'initial_form_id', 'form_date'])
                            ->orderBy('id', 'asc')
                            ->with('services:id,designation_id,service_id,project_type');
                    },
                ])->orderBy('id', 'asc');
            },
        ]);
    }

    /**
     * Extract all quoted service IDs for the quote.
     *
     * @return list<int>
     */
    protected function extractQuotedServiceIds(Quote $quote): array
    {
        return $quote->quoteServices
            ->pluck('service_id')
            ->map(fn ($id) => (int) $id)
            ->values()
            ->all();
    }

    /**
     * Extract unique service IDs closed across the given InitialForm collection.
     *
     * @param  \Illuminate\Support\Collection<int, InitialForm>  $forms
     * @return list<int>
     */
    protected function extractClosedServiceIds($forms): array
    {
        return $forms
            ->flatMap(fn (InitialForm $form) => $form->services->pluck('service_id'))
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values()
            ->all();
    }

    /**
     * Build the shared Inertia props payload for create and show screens.
     *
     * @param  list<int>  $closedServiceIds
     * @param  list<int>  $pendingServiceIds
     * @return array<string, mixed>
     */
    protected function buildViewProps(
        Quote $quote,
        ?InitialForm $activeInitialForm,
        bool $isCreatingNew,
        array $closedServiceIds,
        array $pendingServiceIds
    ): array {
        $suggestedServiceCodes = [];
        foreach ($pendingServiceIds as $offset => $serviceId) {
            $suggestedServiceCodes[(string) $serviceId] = InitialFormService::generateNextCode($offset);
        }

        $parameters = Parameter::active()
            ->orderBy('group', 'asc')
            ->orderBy('name', 'asc')
            ->get(['id', 'group', 'group_label', 'scope', 'name', 'type', 'value', 'description']);

        $filledSettings = $quote->filled_settings ?? [];

        $clientParameterGroup = array_key_exists('client_parameter_group', $filledSettings)
            ? ($filledSettings['client_parameter_group'] ?? '')
            : Setting::get('quote_client_parameter_group', '');

        $serviceInfoParameterGroup = array_key_exists('service_info_parameter_group', $filledSettings)
            ? ($filledSettings['service_info_parameter_group'] ?? '')
            : Setting::get('quote_service_info_parameter_group', '');

        return [
            'quote' => $quote,
            'initialForms' => $quote->initialForms,
            'activeInitialForm' => $activeInitialForm,
            'isCreatingNew' => $isCreatingNew,
            'closedServiceIds' => $closedServiceIds,
            'pendingServiceIds' => $pendingServiceIds,
            'suggestedServiceCodes' => $suggestedServiceCodes,
            'parameters' => $parameters,
            'clientParameterGroup' => $clientParameterGroup,
            'serviceInfoParameterGroup' => $serviceInfoParameterGroup,
            'fieldOptions' => [
                'advertisingChannels' => StoreInitialFormRequest::ADVERTISING_CHANNELS,
                'attentionTypes' => StoreInitialFormRequest::ATTENTION_TYPES,
                'projectConditions' => StoreInitialFormRequest::PROJECT_CONDITIONS,
                'invoiceTypes' => StoreInitialFormRequest::INVOICE_TYPES,
            ],
        ];
    }

    /**
     * Update existing InitialFormService rows in place to preserve Designation links,
     * insert newly added services, and delete unchecked services without a Designation.
     *
     * @param  list<array<string, mixed>>  $serviceRows
     */
    protected function syncServices(InitialForm $initialForm, array $serviceRows): void
    {
        $existingByServiceId = $initialForm->services()->get()->keyBy('service_id');
        $incomingServiceIds = [];

        foreach ($serviceRows as $row) {
            $serviceId = (int) $row['service_id'];
            $incomingServiceIds[] = $serviceId;
            $existing = $existingByServiceId->get($serviceId);

            if ($existing) {
                $existing->update($row);
            } else {
                $initialForm->services()->create($row);
            }
        }

        $initialForm->services()
            ->whereNotIn('service_id', $incomingServiceIds)
            ->doesntHave('designationService')
            ->delete();
    }

    /**
     * Update the primary and additional clients' CIs from the Initial Form when provided.
     *
     * @param  array<string, mixed>  $validated
     */
    protected function syncClientCi(Quote $quote, array $validated): void
    {
        if (! $quote->client) {
            return;
        }

        $updates = [];

        if (array_key_exists('client_ci', $validated)) {
            $ci = trim((string) ($validated['client_ci'] ?? ''));
            $updates['ci'] = $ci !== '' ? $ci : null;
        }

        if (
            array_key_exists('additional_client_cis', $validated)
            && is_array($validated['additional_client_cis'])
            && is_array($quote->client->additional_clients)
            && count($quote->client->additional_clients) > 0
        ) {
            $extras = $quote->client->additional_clients;
            foreach ($extras as $idx => $extra) {
                if (! is_array($extra) || ! array_key_exists($idx, $validated['additional_client_cis'])) {
                    continue;
                }
                $extraCi = trim((string) ($validated['additional_client_cis'][$idx] ?? ''));
                $extras[$idx]['ci'] = $extraCi !== '' ? $extraCi : null;
            }
            $updates['additional_clients'] = $extras;
        }

        if ($updates !== []) {
            $quote->client->update($updates);
        }
    }

    /**
     * Build the header and per-service persistence arrays computing agreed amounts from each service discount.
     *
     * @param  array<string, mixed>  $validated
     * @return array{header: array<string, mixed>, services: list<array<string, mixed>>}
     */
    protected function buildPersistenceData(Quote $quote, array $validated): array
    {
        $quoteServicesByServiceId = $quote->quoteServices()->get()->keyBy('service_id');

        $serviceRows = [];
        $totalReal = 0.0;
        $totalAgreed = 0.0;

        foreach ($validated['services'] as $item) {
            $serviceId = (int) $item['service_id'];
            $qs = $quoteServicesByServiceId->get($serviceId);

            $serviceReal = round((float) ($qs?->subtotal ?? 0), 2);
            $serviceDiscount = (int) $item['discount_applied'];
            $serviceAgreed = (float) ceil(round($serviceReal * (1 - ($serviceDiscount / 100)), 6));

            $totalReal += $serviceReal;
            $totalAgreed += $serviceAgreed;

            $serviceRows[] = [
                'quote_service_id' => $qs?->id,
                'service_id' => $serviceId,
                'service_code' => trim((string) $item['service_code']),
                'real_amount' => $serviceReal,
                'agreed_amount' => $serviceAgreed,
                'discount_applied' => $serviceDiscount,
                'payment_method' => trim((string) $item['payment_method']),
                'invoice_type' => $item['invoice_type'],
            ];
        }

        $totalReal = round($totalReal, 2);
        $totalAgreed = round($totalAgreed, 2);

        $globalDiscount = ($totalReal > 0 && $totalAgreed < $totalReal)
            ? round((1 - ($totalAgreed / $totalReal)) * 100, 2)
            : 0.0;

        return [
            'header' => [
                'project_address' => trim((string) $validated['project_address']),
                'form_date' => $validated['form_date'],
                'discount_applied' => $globalDiscount,
                'agreed_amount' => $totalAgreed,
                'extra_data' => [
                    'advertising_channel' => $validated['advertising_channel'],
                    'attention_type' => $validated['attention_type'],
                    'project_condition' => $validated['project_condition'],
                    'real_amount' => $totalReal,
                ],
            ],
            'services' => $serviceRows,
        ];
    }
}
