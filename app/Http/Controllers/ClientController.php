<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdateClientRequest;
use App\Models\Client;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class ClientController extends Controller
{
    /**
     * Display a paginated directory of clients (Admin: all; Seller: clients linked to their quotes).
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $isAdmin = $user?->isAdmin() === true;
        $search = trim((string) $request->input('search', ''));

        $query = Client::query()
            ->select(['id', 'code', 'full_name', 'ci', 'phone', 'address', 'created_at']);

        if (! $isAdmin && $user) {
            $query->whereHas('quotes', fn ($q) => $q->where('seller_id', $user->id))
                ->withCount(['quotes' => fn ($q) => $q->where('seller_id', $user->id)]);
        } else {
            $query->withCount('quotes');
        }

        if ($search !== '') {
            $like = DB::getDriverName() === 'pgsql' ? 'ilike' : 'like';
            $pattern = "%{$search}%";

            $query->where(function ($sub) use ($like, $pattern) {
                $sub->where('full_name', $like, $pattern)
                    ->orWhere('ci', $like, $pattern)
                    ->orWhere('phone', $like, $pattern)
                    ->orWhere('code', $like, $pattern);
            });
        }

        $clients = $query
            ->latest('id')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('clients/index', [
            'clients' => $clients,
            'filters' => [
                'search' => $search,
            ],
        ]);
    }

    /**
     * Display a client profile and full history of quotes where they participated.
     */
    public function show(Client $client, Request $request): Response
    {
        $this->authorizeClientAccess($client, $request);

        $user = $request->user();
        $isAdmin = $user?->isAdmin() === true;

        $quotesQuery = $client->quotes()
            ->with([
                'seller:id,name',
                'clients:id,code,full_name',
                'quoteServices.service:id,name',
            ])
            ->withCount(['initialForms', 'designations'])
            ->orderByDesc('quotes.id');

        if (! $isAdmin && $user) {
            $quotesQuery->where('quotes.seller_id', $user->id);
        }

        $quotes = $quotesQuery->get()->map(function ($quote) use ($client) {
            return [
                'id' => $quote->id,
                'code' => $quote->code,
                'status' => $quote->status,
                'total_amount' => $quote->total_amount,
                'created_at' => $quote->created_at,
                'position' => (int) ($quote->pivot?->position ?? 0),
                'seller' => $quote->seller ? [
                    'id' => $quote->seller->id,
                    'name' => $quote->seller->name,
                ] : null,
                'services' => $quote->quoteServices
                    ->map(fn ($qs) => $qs->service?->name)
                    ->filter()
                    ->values()
                    ->all(),
                'co_owners' => $quote->clients
                    ->filter(fn (Client $other) => (int) $other->id !== (int) $client->id)
                    ->map(fn (Client $other) => [
                        'id' => $other->id,
                        'full_name' => $other->full_name,
                    ])
                    ->values()
                    ->all(),
                'initial_forms_count' => (int) $quote->initial_forms_count,
                'designations_count' => (int) $quote->designations_count,
                'contracts_count' => $quote->contractsQuery()->count(),
            ];
        })->values();

        return Inertia::render('clients/show', [
            'client' => $client->only(['id', 'code', 'full_name', 'ci', 'phone', 'address', 'created_at']),
            'quotes' => $quotes,
        ]);
    }

    /**
     * Update the master profile of a client.
     */
    public function update(UpdateClientRequest $request, Client $client): RedirectResponse
    {
        $validated = $request->validated();

        $phone = trim((string) ($validated['phone'] ?? ''));
        $address = trim((string) ($validated['address'] ?? ''));

        $client->update([
            'full_name' => trim((string) $validated['full_name']),
            'ci' => Client::normalizeCi($validated['ci'] ?? null),
            'phone' => $phone !== '' ? $phone : null,
            'address' => $address !== '' ? $address : null,
        ]);

        return back()->with('success', "Datos del cliente {$client->code} actualizados correctamente.");
    }

    /**
     * Search existing clients by name, C.I., phone or code for autocomplete.
     */
    public function search(Request $request): JsonResponse
    {
        $term = trim((string) $request->query('q', ''));
        if (mb_strlen($term, 'UTF-8') < 2) {
            return response()->json(['clients' => []]);
        }

        $user = $request->user();
        $isAdmin = $user?->isAdmin() === true;
        $like = DB::getDriverName() === 'pgsql' ? 'ilike' : 'like';
        $pattern = "%{$term}%";

        $query = Client::query()
            ->select(['id', 'code', 'full_name', 'ci', 'phone', 'address'])
            ->where(function ($sub) use ($like, $pattern) {
                $sub->where('full_name', $like, $pattern)
                    ->orWhere('ci', $like, $pattern)
                    ->orWhere('phone', $like, $pattern)
                    ->orWhere('code', $like, $pattern);
            });

        if (! $isAdmin && $user) {
            $query->whereHas('quotes', fn ($q) => $q->where('seller_id', $user->id));
        }

        $clients = $query
            ->orderByDesc('id')
            ->limit(8)
            ->get();

        return response()->json(['clients' => $clients]);
    }

    /**
     * Ensure the authenticated user can access the given client.
     */
    protected function authorizeClientAccess(Client $client, Request $request): void
    {
        $user = $request->user();
        $allowed = $user !== null && (
            $user->isAdmin()
            || $client->quotes()->where('seller_id', $user->id)->exists()
        );

        abort_unless($allowed, 403, 'No tienes permiso para ver este cliente.');
    }
}
