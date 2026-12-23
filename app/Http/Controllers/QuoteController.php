<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreQuoteRequest;
use App\Http\Requests\UpdateQuoteClientsRequest;
use App\Http\Requests\UpdateQuoteRequest;
use App\Models\Client;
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

class QuoteController extends Controller
{
    /**
     * Display a listing of quotes with search and pagination.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();

        $query = Quote::with([
            'client:id,code,full_name,ci,phone',
            'clients:id,code,full_name,ci,phone',
            'seller:id,name',
            'quoteServices.service:id,name',
        ])
            ->with($this->workflowTree())
            ->latest('id');

        // Aislamiento por rol: si no es admin, solo ve sus propias cotizaciones
        if ($user && ! $user->isAdmin()) {
            $query->where('seller_id', $user->id);
        }

        // Búsqueda por código de cotización o cualquier cliente (principal o copropietario)
        if ($search = $request->input('search')) {
            $driver = DB::connection()->getDriverName();
            $like = $driver === 'pgsql' ? 'ilike' : 'like';

            $query->where(function ($q) use ($search, $like) {
                $q->where('code', $like, "%{$search}%")
                    ->orWhereHas('clients', function ($clientQ) use ($search, $like) {
                        $clientQ->where('full_name', $like, "%{$search}%")
                            ->orWhere('ci', $like, "%{$search}%")
                            ->orWhere('code', $like, "%{$search}%")
                            ->orWhere('phone', $like, "%{$search}%");
                    });
            });
        }

        $quotes = $query->paginate(10)->withQueryString();

        return Inertia::render('quotes/index', [
            'quotes' => $quotes,
            'filters' => [
                'search' => $request->input('search', ''),
            ],
        ]);
    }

    /**
     * Show the form for creating a new quote (optionally prefilled with an existing client).
     */
    public function create(Request $request): Response
    {
        $initialClient = null;
        $preselectedClientId = (int) $request->query('client_id');

        if ($preselectedClientId > 0) {
            $user = $request->user();
            $clientQuery = Client::where('id', $preselectedClientId);

            if ($user && ! $user->isAdmin()) {
                $clientQuery->whereHas('quotes', fn ($q) => $q->where('seller_id', $user->id));
            }

            $found = $clientQuery->first(['id', 'code', 'full_name', 'ci', 'phone', 'address']);
            if ($found) {
                $initialClient = $found->toArray();
            }
        }

        return Inertia::render('quotes/create', [
            'services' => $this->loadCatalogServices(),
            'parameters' => $this->loadActiveParameters(),
            'nextQuoteCode' => Quote::generateNextCode(),
            'totalFormula' => Setting::get('quote_total_formula', 'services_subtotal'),
            'clientParameterGroup' => Setting::get('quote_client_parameter_group', ''),
            'serviceInfoParameterGroup' => Setting::get('quote_service_info_parameter_group', ''),
            'initialClient' => $initialClient,
            'quoteFooter' => Setting::getQuoteFooterConfig(),
        ]);
    }

    /**
     * Store a newly created quote in storage.
     */
    public function store(StoreQuoteRequest $request): RedirectResponse
    {
        $quote = DB::transaction(function () use ($request) {
            // 1. Resolver o crear cliente principal y copropietarios reales en `clients` (sin tocar su domicilio personal)
            $clientData = $request->input('client', []);
            $projectAddress = trim((string) ($clientData['address'] ?? '')) ?: null;

            $primaryClient = $this->resolveOrCreateClient([
                'id' => $request->input('client_id'),
                'full_name' => $clientData['full_name'] ?? null,
                'ci' => $clientData['ci'] ?? null,
                'phone' => $clientData['phone'] ?? null,
            ]);

            $orderedClients = [$primaryClient];
            foreach ((array) ($clientData['additional_clients'] ?? []) as $extra) {
                if (! is_array($extra) || trim((string) ($extra['full_name'] ?? '')) === '') {
                    continue;
                }
                $orderedClients[] = $this->resolveOrCreateClient([
                    'id' => $extra['id'] ?? null,
                    'full_name' => $extra['full_name'] ?? null,
                    'ci' => $extra['ci'] ?? null,
                    'phone' => $extra['phone'] ?? null,
                ]);
            }

            // 2. Crear el encabezado de la cotización (con su propia dirección de obra) y sincronizar pivote client_quote
            $quote = Quote::create([
                'code' => Quote::generateNextCode(),
                'client_id' => $primaryClient->id,
                'seller_id' => auth()->id() ?? 1,
                'status' => $request->input('status', 'draft'),
                'project_address' => $projectAddress,
                'total_amount' => $request->input('total_amount'),
                'filled_parameters' => $request->input('filled_parameters', []),
                'filled_settings' => $request->input('filled_settings', []),
            ]);

            $this->syncQuoteClientsPivot($quote, $orderedClients);

            // 3. Persistir grupos de pisos, niveles y servicios cotizados
            $this->persistFloorGroupsAndServices($quote, $request);

            return $quote;
        });

        return redirect()->route('quotes.index')
            ->with('success', "Cotización {$quote->code} guardada exitosamente.");
    }

    /**
     * Display the specified quote (read-only view, breakdown, print and document links).
     */
    public function show(Quote $quote, Request $request): Response
    {
        $this->authorizeQuoteAccess($quote, $request);

        $quote->load([
            'client',
            'clients',
            'seller:id,name,email,phone',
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
        ]);

        $quote->load($this->workflowTree());

        $filledSettings = $quote->filled_settings ?? [];

        $totalFormula = $filledSettings['total_formula']
            ?? Setting::get('quote_total_formula', 'services_subtotal');

        $clientParameterGroup = array_key_exists('client_parameter_group', $filledSettings)
            ? ($filledSettings['client_parameter_group'] ?? '')
            : Setting::get('quote_client_parameter_group', '');

        $serviceInfoParameterGroup = array_key_exists('service_info_parameter_group', $filledSettings)
            ? ($filledSettings['service_info_parameter_group'] ?? '')
            : '';

        return Inertia::render('quotes/show', [
            'quote' => $quote,
            'parameters' => $this->loadActiveParameters(),
            'catalogServiceNames' => Service::orderBy('id')->pluck('name')->values()->all(),
            'totalFormula' => $totalFormula,
            'clientParameterGroup' => $clientParameterGroup,
            'serviceInfoParameterGroup' => $serviceInfoParameterGroup,
            'quoteFooter' => Setting::getQuoteFooterConfig(),
        ]);
    }

    /**
     * Show the interactive quote editor for a draft quote without Initial Forms.
     */
    public function edit(Quote $quote, Request $request): Response|RedirectResponse
    {
        $this->authorizeQuoteAccess($quote, $request);

        if ($quote->status !== 'draft' || $quote->initialForms()->exists()) {
            return to_route('quotes.show', ['quote' => $quote->id])
                ->with('error', 'Solo se pueden editar cotizaciones en borrador que aún no tienen Formularios Iniciales.');
        }

        $quote->load([
            'client',
            'clients',
            'seller:id,name,email,phone',
            'floorGroups.floors',
            'quoteServices',
        ]);

        $filledSettings = $quote->filled_settings ?? [];

        $totalFormula = $filledSettings['total_formula']
            ?? Setting::get('quote_total_formula', 'services_subtotal');

        $clientParameterGroup = array_key_exists('client_parameter_group', $filledSettings)
            ? ($filledSettings['client_parameter_group'] ?? '')
            : Setting::get('quote_client_parameter_group', '');

        $serviceInfoParameterGroup = array_key_exists('service_info_parameter_group', $filledSettings)
            ? ($filledSettings['service_info_parameter_group'] ?? '')
            : Setting::get('quote_service_info_parameter_group', '');

        return Inertia::render('quotes/edit', [
            'quote' => $quote,
            'services' => $this->loadCatalogServices(),
            'parameters' => $this->loadActiveParameters(),
            'totalFormula' => $totalFormula,
            'clientParameterGroup' => $clientParameterGroup,
            'serviceInfoParameterGroup' => $serviceInfoParameterGroup,
            'quoteFooter' => Setting::getQuoteFooterConfig(),
        ]);
    }

    /**
     * Update a draft quote in storage (only allowed while no Initial Forms exist).
     */
    public function update(UpdateQuoteRequest $request, Quote $quote): RedirectResponse
    {
        if ($quote->status !== 'draft' || $quote->initialForms()->exists()) {
            return to_route('quotes.show', ['quote' => $quote->id])
                ->with('error', 'No se puede actualizar esta cotización porque ya no está en borrador o tiene Formularios Iniciales.');
        }

        DB::transaction(function () use ($request, $quote) {
            // 1. Actualizar cliente principal y sincronizar copropietarios reales en client_quote (sin pisar domicilio personal)
            $clientData = $request->input('client', []);
            $projectAddress = trim((string) ($clientData['address'] ?? '')) ?: null;
            if ($quote->client && is_array($clientData) && ! empty($clientData['full_name'])) {
                $quote->client->update([
                    'full_name' => trim((string) $clientData['full_name']),
                    'ci' => Client::normalizeCi($clientData['ci'] ?? null),
                    'phone' => trim((string) ($clientData['phone'] ?? '')) ?: null,
                ]);

                $orderedClients = $this->resolveUpdatedCoOwners(
                    $quote,
                    $quote->client,
                    (array) ($clientData['additional_clients'] ?? [])
                );
                $this->syncQuoteClientsPivot($quote, $orderedClients);
            }

            // 2. Actualizar dirección de obra, totales, parámetros y configuración congelada de la cotización
            $quote->update([
                'project_address' => $projectAddress,
                'total_amount' => $request->input('total_amount'),
                'filled_parameters' => $request->input('filled_parameters', []),
                'filled_settings' => $request->input('filled_settings', []),
            ]);

            // 3. Reemplazar tablas de pisos y servicios (seguro: no existen Formularios Iniciales)
            $quote->quoteServices()->delete();
            $quote->floorGroups()->delete();
            $this->persistFloorGroupsAndServices($quote, $request);
        });

        return to_route('quotes.show', ['quote' => $quote->id])
            ->with('success', "Cotización {$quote->code} actualizada correctamente.");
    }

    /**
     * Update the primary client and co-owners of a quote without unlocking services or prices.
     */
    public function updateClients(UpdateQuoteClientsRequest $request, Quote $quote): RedirectResponse
    {
        if ($quote->status === 'cancelled') {
            return back()->with('error', 'No se pueden modificar los clientes porque la cotización está anulada.');
        }

        $validated = $request->validated();

        DB::transaction(function () use ($quote, $validated) {
            if (! $quote->client) {
                return;
            }

            $phone = trim((string) ($validated['phone'] ?? ''));

            $quote->client->update([
                'full_name' => trim((string) $validated['full_name']),
                'phone' => $phone !== '' ? $phone : null,
                'ci' => Client::normalizeCi($validated['ci'] ?? null),
            ]);

            $orderedClients = $this->resolveUpdatedCoOwners(
                $quote,
                $quote->client,
                (array) ($validated['additional_clients'] ?? [])
            );
            $this->syncQuoteClientsPivot($quote, $orderedClients);
        });

        return back()->with('success', "Clientes de {$quote->code} actualizados correctamente.");
    }

    /**
     * Remove a draft quote when it has no Initial Forms attached.
     */
    public function destroy(Quote $quote, Request $request): RedirectResponse
    {
        $this->authorizeQuoteAccess($quote, $request);

        if ($quote->status !== 'draft' || $quote->initialForms()->exists()) {
            return back()->with('error', 'Solo se pueden eliminar cotizaciones en borrador que no tengan Formularios Iniciales.');
        }

        $quoteCode = $quote->code;
        $attachedClients = $quote->clients()->get();
        if ($quote->client && ! $attachedClients->contains('id', $quote->client->id)) {
            $attachedClients->push($quote->client);
        }

        DB::transaction(function () use ($quote, $attachedClients) {
            $quote->delete();

            foreach ($attachedClients as $client) {
                if ($client->quotes()->doesntExist()) {
                    $client->delete();
                }
            }
        });

        return to_route('quotes.index')
            ->with('success', "Cotización {$quoteCode} eliminada correctamente.");
    }

    /**
     * Cancel a quote (e.g. after client withdrawal / abandonment).
     */
    public function cancel(Quote $quote, Request $request): RedirectResponse
    {
        $this->authorizeQuoteAccess($quote, $request);

        if ($quote->status !== 'cancelled') {
            $quote->update(['status' => 'cancelled']);
        }

        return back()->with('success', "Cotización {$quote->code} cancelada correctamente.");
    }

    /**
     * Reactivate a cancelled quote restoring its real workflow status (Admin only).
     */
    public function reactivate(Quote $quote): RedirectResponse
    {
        if ($quote->status === 'cancelled') {
            $quote->syncWorkflowStatus(forceReactivate: true);
        }

        return back()->with('success', "Cotización {$quote->code} reactivada correctamente.");
    }

    /**
     * Reuse an existing client by ID (filling only empty phone/ci) or create a new Client row.
     * Note: clients.address stores personal C.I. domicile (updated from Contract or Clients module), not quote work-site address.
     *
     * @param  array<string, mixed>  $data
     */
    protected function resolveOrCreateClient(array $data): Client
    {
        $existingId = (int) ($data['id'] ?? 0);
        $normalizedCi = Client::normalizeCi(isset($data['ci']) ? (string) $data['ci'] : null);
        $phone = trim((string) ($data['phone'] ?? '')) ?: null;

        if ($existingId > 0) {
            $existing = Client::findOrFail($existingId);
            $fill = [];

            if (! $existing->ci && $normalizedCi) {
                $fill['ci'] = $normalizedCi;
            }
            if (! $existing->phone && $phone) {
                $fill['phone'] = $phone;
            }

            if ($fill !== []) {
                $existing->update($fill);
            }

            return $existing;
        }

        return Client::create([
            'code' => Client::generateNextCode(),
            'full_name' => trim((string) ($data['full_name'] ?? '')) ?: 'Cliente Sin Nombre',
            'ci' => $normalizedCi,
            'phone' => $phone,
        ]);
    }

    /**
     * Resolve updated co-owner rows for an existing quote without duplicating existing Client records.
     *
     * @param  array<int, mixed>  $extras
     * @return list<Client>
     */
    protected function resolveUpdatedCoOwners(Quote $quote, Client $primaryClient, array $extras): array
    {
        $existingCoOwners = $quote->clients()
            ->where('clients.id', '!=', $primaryClient->id)
            ->get()
            ->values();

        $ordered = [$primaryClient];

        foreach ($extras as $idx => $extra) {
            if (! is_array($extra)) {
                continue;
            }
            $name = trim((string) ($extra['full_name'] ?? ''));
            if ($name === '') {
                continue;
            }

            $phone = trim((string) ($extra['phone'] ?? '')) ?: null;
            $ci = Client::normalizeCi(isset($extra['ci']) ? (string) $extra['ci'] : null);
            $explicitId = (int) ($extra['id'] ?? 0);

            if ($explicitId > 0) {
                $client = Client::findOrFail($explicitId);
                $client->update([
                    'full_name' => $name,
                    'phone' => $phone,
                    'ci' => $ci,
                ]);
                $ordered[] = $client;
            } elseif ($existing = $existingCoOwners->get($idx)) {
                $existing->update([
                    'full_name' => $name,
                    'phone' => $phone,
                    'ci' => $ci,
                ]);
                $ordered[] = $existing;
            } else {
                $ordered[] = Client::create([
                    'code' => Client::generateNextCode(),
                    'full_name' => $name,
                    'phone' => $phone,
                    'ci' => $ci,
                ]);
            }
        }

        return $ordered;
    }

    /**
     * Sync ordered clients into client_quote avoiding duplicate client_id in the same quote.
     *
     * @param  list<Client>  $orderedClients
     */
    protected function syncQuoteClientsPivot(Quote $quote, array $orderedClients): void
    {
        $syncPayload = [];
        $position = 0;

        foreach ($orderedClients as $client) {
            if (! isset($syncPayload[$client->id])) {
                $syncPayload[$client->id] = ['position' => $position];
                $position++;
            }
        }

        $quote->clients()->sync($syncPayload);
    }

    /**
     * Ensure the authenticated user is allowed to view or edit the given quote.
     */
    protected function authorizeQuoteAccess(Quote $quote, Request $request): void
    {
        $user = $request->user();

        abort_if(
            ! $user || (! $user->isAdmin() && $quote->seller_id !== $user->id),
            403,
            'No tienes permiso para acceder a esta cotización.'
        );
    }

    /**
     * Load the services catalog with formulas and variables mapped for the quote calculator.
     *
     * @return Collection<int, Service>
     */
    protected function loadCatalogServices(): Collection
    {
        $services = Service::with([
            'formulas' => function ($query) {
                $query->with('variables:id,name,type,value_type,default_value,options')
                    ->orderBy('is_subtotal', 'asc')
                    ->orderBy('id', 'asc');
            },
        ])
            ->orderBy('id', 'asc')
            ->get(['id', 'name', 'category', 'description']);

        $services->each(function ($service) {
            $service->formulas->transform(function ($formula) {
                return [
                    'id' => $formula->id,
                    'service_id' => $formula->service_id,
                    'name' => $formula->name,
                    'code' => $formula->code,
                    'expression' => $formula->expression,
                    'is_visible' => (bool) $formula->is_visible,
                    'is_subtotal' => (bool) $formula->is_subtotal,
                    'variables' => $formula->variables->map(function ($v) {
                        return [
                            'id' => $v->id,
                            'name' => $v->name,
                            'type' => $v->type,
                            'value_type' => $v->value_type,
                            'default_value' => $v->default_value,
                            'options' => $v->options,
                        ];
                    })->values()->all(),
                ];
            });
        });

        return $services;
    }

    /**
     * Load active parameters ordered by group and creation order.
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
     * Persist floor groups, floors and quoted services identically for store() and update().
     */
    protected function persistFloorGroupsAndServices(Quote $quote, StoreQuoteRequest $request): void
    {
        $createdGroupMap = []; // Mapa ['temp_id' => real_id] para asociar con servicios

        if ($request->has('floor_groups') && is_array($request->input('floor_groups'))) {
            foreach ($request->input('floor_groups') as $groupData) {
                $tempId = $groupData['id'] ?? null;
                $floorGroup = $quote->floorGroups()->create([
                    'table_name' => $groupData['table_name'],
                    'total_area' => $groupData['total_area'] ?? 0,
                ]);

                if ($tempId) {
                    $createdGroupMap[$tempId] = $floorGroup->id;
                }

                if (! empty($groupData['floors']) && is_array($groupData['floors'])) {
                    foreach ($groupData['floors'] as $floorData) {
                        $floorGroup->floors()->create([
                            'name' => $floorData['name'],
                            'area' => $floorData['area'] ?? 0,
                            'description' => $floorData['description'] ?? null,
                        ]);
                    }
                }
            }
        }

        if ($request->has('services') && is_array($request->input('services'))) {
            foreach ($request->input('services') as $serviceData) {
                $groupKey = $serviceData['quote_floor_group_id'] ?? null;
                $floorGroupId = $groupKey !== null ? ($createdGroupMap[$groupKey] ?? null) : null;

                $quote->quoteServices()->create([
                    'service_id' => $serviceData['service_id'],
                    'quote_floor_group_id' => $floorGroupId,
                    'subtotal' => $serviceData['subtotal'] ?? 0,
                    'filled_variables' => $serviceData['filled_variables'] ?? [],
                ]);
            }
        }
    }

    /**
     * Eager load the linear document hierarchy (Initial Forms -> Designations -> Contracts) with their services.
     *
     * @return array<string, \Closure>
     */
    protected function workflowTree(): array
    {
        return [
            'initialForms' => function ($query) {
                $query->select(['id', 'quote_id', 'form_date', 'agreed_amount', 'created_at'])
                    ->orderBy('id', 'asc')
                    ->with([
                        'services:id,initial_form_id,service_id,service_code',
                        'designations' => function ($desQuery) {
                            $desQuery->select(['id', 'initial_form_id', 'form_date'])
                                ->orderBy('id', 'asc')
                                ->with([
                                    'services:id,designation_id,service_id,project_type',
                                    'contracts' => function ($conQuery) {
                                        $conQuery->select(['id', 'designation_id', 'contract_number', 'form_date'])
                                            ->orderBy('id', 'asc')
                                            ->with('services:id,contract_id,service_id');
                                    },
                                ]);
                        },
                    ]);
            },
        ];
    }
}
