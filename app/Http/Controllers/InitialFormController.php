<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreInitialFormRequest;
use App\Http\Requests\UpdateInitialFormRequest;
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
     * Display the closing Initial Form page (create or edit/print) for a quote.
     */
    public function show(Quote $quote, Request $request): Response
    {
        $user = $request->user();

        abort_if(
            !$user || (!$user->isAdmin() && $quote->seller_id !== $user->id),
            403,
            'No tienes permiso para acceder al Formulario Inicial de esta cotización.'
        );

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
            'initialForm',
        ]);

        $parameters = Parameter::active()
            ->orderBy('group', 'asc')
            ->orderBy('name', 'asc')
            ->get(['id', 'group', 'group_label', 'scope', 'name', 'type', 'value', 'description']);

        $filledSettings = $quote->filled_settings ?? [];

        $totalFormula = $filledSettings['total_formula']
            ?? Setting::get('quote_total_formula', 'services_subtotal');

        $clientParameterGroup = array_key_exists('client_parameter_group', $filledSettings)
            ? ($filledSettings['client_parameter_group'] ?? '')
            : Setting::get('quote_client_parameter_group', '');

        $serviceInfoParameterGroup = array_key_exists('service_info_parameter_group', $filledSettings)
            ? ($filledSettings['service_info_parameter_group'] ?? '')
            : Setting::get('quote_service_info_parameter_group', '');

        return Inertia::render('initial-forms/show', [
            'quote' => $quote,
            'initialForm' => $quote->initialForm,
            'parameters' => $parameters,
            'totalFormula' => $totalFormula,
            'clientParameterGroup' => $clientParameterGroup,
            'serviceInfoParameterGroup' => $serviceInfoParameterGroup,
            'fieldOptions' => [
                'advertisingChannels' => StoreInitialFormRequest::ADVERTISING_CHANNELS,
                'attentionTypes' => StoreInitialFormRequest::ATTENTION_TYPES,
                'projectConditions' => StoreInitialFormRequest::PROJECT_CONDITIONS,
                'invoiceTypes' => StoreInitialFormRequest::INVOICE_TYPES,
            ],
        ]);
    }

    /**
     * Store a newly created Initial Form for the specified quote.
     */
    public function store(StoreInitialFormRequest $request, Quote $quote): RedirectResponse
    {
        if ($quote->status === 'cancelled') {
            return back()->with('error', 'No se puede generar un Formulario Inicial para una cotización anulada.');
        }

        if ($quote->initialForm()->exists()) {
            return to_route('quotes.initial-form.show', $quote)
                ->with('error', 'Esta cotización ya cuenta con un Formulario Inicial registrado.');
        }

        $validated = $request->validated();
        $payload = $this->buildPersistencePayload($quote, $validated);

        DB::transaction(function () use ($quote, $payload, $validated) {
            $quote->initialForm()->create($payload);

            if ($quote->status === 'draft') {
                $quote->update(['status' => 'formalized']);
            }

            $this->syncClientCi($quote, $validated);
        });

        return to_route('quotes.initial-form.show', $quote)
            ->with('success', "Formulario Inicial de {$quote->code} registrado correctamente.");
    }

    /**
     * Update the existing Initial Form for the specified quote.
     */
    public function update(UpdateInitialFormRequest $request, Quote $quote): RedirectResponse
    {
        if (in_array($quote->status, ['signed', 'cancelled'], true)) {
            return back()->with('error', 'No se puede modificar el Formulario Inicial de una cotización firmada o anulada.');
        }

        $initialForm = $quote->initialForm;

        if (!$initialForm) {
            return to_route('quotes.initial-form.show', $quote)
                ->with('error', 'La cotización aún no tiene un Formulario Inicial registrado.');
        }

        $validated = $request->validated();
        $payload = $this->buildPersistencePayload($quote, $validated);

        DB::transaction(function () use ($quote, $initialForm, $payload, $validated) {
            $initialForm->update($payload);
            $this->syncClientCi($quote, $validated);
        });

        return to_route('quotes.initial-form.show', $quote)
            ->with('success', "Formulario Inicial de {$quote->code} actualizado correctamente.");
    }

    /**
     * Update the client's CI from the Initial Form when provided.
     *
     * @param  array<string, mixed>  $validated
     */
    protected function syncClientCi(Quote $quote, array $validated): void
    {
        if (!$quote->client || !array_key_exists('client_ci', $validated)) {
            return;
        }

        $ci = trim((string) ($validated['client_ci'] ?? ''));
        $quote->client->update([
            'ci' => $ci !== '' ? $ci : null,
        ]);
    }

    /**
     * Build the persistence array computing real_amount and discount_applied from selected quoted services.
     *
     * @param  array<string, mixed>  $validated
     * @return array<string, mixed>
     */
    protected function buildPersistencePayload(Quote $quote, array $validated): array
    {
        $selectedServiceIds = array_values(array_map('intval', $validated['selected_service_ids']));

        $realAmount = (float) $quote->quoteServices()
            ->whereIn('service_id', $selectedServiceIds)
            ->sum('subtotal');

        $agreedAmount = round((float) $validated['agreed_amount'], 2);

        $discountApplied = ($realAmount > 0 && $agreedAmount < $realAmount)
            ? round((1 - ($agreedAmount / $realAmount)) * 100, 2)
            : 0.0;

        $serviceAgreedAmounts = [];
        if (!empty($validated['service_agreed_amounts']) && is_array($validated['service_agreed_amounts'])) {
            foreach ($selectedServiceIds as $serviceId) {
                $key = (string) $serviceId;
                if (array_key_exists($key, $validated['service_agreed_amounts'])) {
                    $serviceAgreedAmounts[$key] = round((float) $validated['service_agreed_amounts'][$key], 2);
                }
            }
        }

        return [
            'project_address' => trim((string) $validated['project_address']),
            'payment_method' => trim((string) $validated['payment_method']),
            'discount_applied' => $discountApplied,
            'agreed_amount' => $agreedAmount,
            'extra_data' => [
                'selected_service_ids' => $selectedServiceIds,
                'service_agreed_amounts' => $serviceAgreedAmounts,
                'advertising_channel' => $validated['advertising_channel'],
                'attention_type' => $validated['attention_type'],
                'contract_date' => $validated['contract_date'],
                'project_condition' => $validated['project_condition'],
                'invoice_type' => $validated['invoice_type'],
                'real_amount' => round($realAmount, 2),
            ],
        ];
    }
}
