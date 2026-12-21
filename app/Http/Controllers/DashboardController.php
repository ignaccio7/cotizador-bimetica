<?php

namespace App\Http\Controllers;

use App\Models\Client;
use App\Models\Quote;
use App\Models\ServiceAct;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    private const SHORT_MONTHS = [
        1 => 'Ene',
        2 => 'Feb',
        3 => 'Mar',
        4 => 'Abr',
        5 => 'May',
        6 => 'Jun',
        7 => 'Jul',
        8 => 'Ago',
        9 => 'Sep',
        10 => 'Oct',
        11 => 'Nov',
        12 => 'Dic',
    ];

    private const FULL_MONTHS = [
        1 => 'enero',
        2 => 'febrero',
        3 => 'marzo',
        4 => 'abril',
        5 => 'mayo',
        6 => 'junio',
        7 => 'julio',
        8 => 'agosto',
        9 => 'septiembre',
        10 => 'octubre',
        11 => 'noviembre',
        12 => 'diciembre',
    ];

    /**
     * Render the monthly commercial dashboard scoped to the authenticated user (or global for Admin).
     */
    public function __invoke(Request $request): Response
    {
        $user = $request->user();
        $isAdmin = $user?->isAdmin() === true;

        $monthStart = now()->startOfMonth();
        $monthEnd = now()->endOfMonth();
        $prevMonthStart = now()->subMonthNoOverflow()->startOfMonth();
        $prevMonthEnd = now()->subMonthNoOverflow()->endOfMonth();
        $currentMonthLabel = (self::FULL_MONTHS[(int) now()->month] ?? '') . ' ' . now()->year;

        $allUserQuotes = Quote::query();
        if (! $isAdmin && $user) {
            $allUserQuotes->where('seller_id', $user->id);
        }

        // Cotizaciones únicamente del mes actual para los KPIs, etapas y servicios top
        $monthQuotes = (clone $allUserQuotes)
            ->whereBetween('created_at', [$monthStart, $monthEnd]);

        $statusCounts = (clone $monthQuotes)
            ->select('status', DB::raw('COUNT(*) as aggregate'))
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        $countQuoteOnly = (int) ($statusCounts['draft'] ?? 0);
        $countInitialForm = (int) ($statusCounts['formalized'] ?? 0);
        $countDesignated = (int) ($statusCounts['designated'] ?? 0);
        $countContract = (int) ($statusCounts['signed'] ?? 0);
        $countCancelled = (int) ($statusCounts['cancelled'] ?? 0);
        $totalQuotes = $countQuoteOnly + $countInitialForm + $countDesignated + $countContract + $countCancelled;

        $prevMonthQuotes = (clone $allUserQuotes)
            ->whereBetween('created_at', [$prevMonthStart, $prevMonthEnd])
            ->count();

        $withInitialFormCount = (clone $monthQuotes)->whereHas('initialForms')->count();
        $withDesignationCount = (clone $monthQuotes)->whereHas('designations')->count();
        $withContractCount = (clone $monthQuotes)
            ->whereHas('initialForms.designations.contracts')
            ->count();

        $totalQuotedAmount = (float) (clone $monthQuotes)
            ->where('status', '!=', 'cancelled')
            ->sum('total_amount');

        $contractedAmount = (float) (clone $monthQuotes)
            ->where('status', 'signed')
            ->sum('total_amount');

        // Clientes atendidos en cotizaciones del mes actual
        $clientsQuery = Client::query()->whereHas('quotes', function ($q) use ($isAdmin, $user, $monthStart, $monthEnd) {
            $q->whereBetween('quotes.created_at', [$monthStart, $monthEnd]);
            if (! $isAdmin && $user) {
                $q->where('quotes.seller_id', $user->id);
            }
        });
        $totalClients = $clientsQuery->count();

        // Actas de entrega y desistimiento emitidas en el mes actual
        $actsQuery = ServiceAct::query()->whereBetween('act_date', [
            $monthStart->toDateString(),
            $monthEnd->toDateString(),
        ]);
        if (! $isAdmin && $user) {
            $actsQuery->whereHas('contractService.contract.designation.initialForm.quote', function ($q) use ($user) {
                $q->where('seller_id', $user->id);
            });
        }
        $deliveredActsCount = (clone $actsQuery)->where('type', ServiceAct::TYPE_DELIVERY)->count();
        $withdrawalActsCount = (clone $actsQuery)->where('type', ServiceAct::TYPE_WITHDRAWAL)->count();

        // Serie mensual de los últimos 6 meses para contexto comparativo
        $sixMonthsStart = now()->startOfMonth()->subMonths(5);
        $recentForChart = (clone $allUserQuotes)
            ->where('created_at', '>=', $sixMonthsStart)
            ->get(['id', 'status', 'created_at']);

        $monthlyBuckets = [];
        for ($i = 5; $i >= 0; $i--) {
            $month = now()->startOfMonth()->subMonths($i);
            $key = $month->format('Y-m');
            $monthlyBuckets[$key] = [
                'key' => $key,
                'label' => self::SHORT_MONTHS[(int) $month->month] . ' ' . $month->format('y'),
                'quotes' => 0,
                'contracts' => 0,
            ];
        }

        foreach ($recentForChart as $q) {
            $created = Carbon::parse($q->created_at);
            $key = $created->format('Y-m');
            if (! isset($monthlyBuckets[$key])) {
                continue;
            }
            $monthlyBuckets[$key]['quotes']++;
            if ($q->status === 'signed') {
                $monthlyBuckets[$key]['contracts']++;
            }
        }

        // Top 5 servicios más cotizados del mes actual
        $topServicesQuery = DB::table('quote_services')
            ->join('quotes', 'quotes.id', '=', 'quote_services.quote_id')
            ->join('services', 'services.id', '=', 'quote_services.service_id')
            ->whereBetween('quotes.created_at', [$monthStart, $monthEnd])
            ->select('services.id', 'services.name', DB::raw('COUNT(quote_services.id) as total'))
            ->groupBy('services.id', 'services.name')
            ->orderByDesc('total')
            ->limit(5);

        if (! $isAdmin && $user) {
            $topServicesQuery->where('quotes.seller_id', $user->id);
        }

        $topServices = $topServicesQuery->get()->map(fn ($row) => [
            'id' => (int) $row->id,
            'name' => (string) $row->name,
            'total' => (int) $row->total,
        ])->values()->all();

        // Últimas 6 cotizaciones del usuario (o empresa si es Admin)
        $recentQuotes = (clone $allUserQuotes)
            ->with([
                'client:id,code,full_name',
                'seller:id,name',
                'quoteServices.service:id,name',
            ])
            ->latest('id')
            ->limit(6)
            ->get()
            ->map(fn (Quote $q) => [
                'id' => $q->id,
                'code' => $q->code,
                'status' => $q->status,
                'total_amount' => (float) $q->total_amount,
                'created_at' => $q->created_at?->toISOString(),
                'client_name' => $q->client?->full_name ?? 'Sin cliente',
                'seller_name' => $q->seller?->name ?? '—',
                'services' => $q->quoteServices
                    ->map(fn ($qs) => $qs->service?->name)
                    ->filter()
                    ->values()
                    ->all(),
            ])
            ->values()
            ->all();

        return Inertia::render('dashboard', [
            'isAdmin' => $isAdmin,
            'periodLabel' => $currentMonthLabel,
            'stats' => [
                'total_quotes' => $totalQuotes,
                'prev_month_quotes' => $prevMonthQuotes,
                'with_initial_form' => $withInitialFormCount,
                'with_designation' => $withDesignationCount,
                'with_contract' => $withContractCount,
                'total_clients' => $totalClients,
                'total_quoted_amount' => $totalQuotedAmount,
                'contracted_amount' => $contractedAmount,
                'delivered_acts' => $deliveredActsCount,
                'withdrawal_acts' => $withdrawalActsCount,
            ],
            'stageBreakdown' => [
                'quote' => $countQuoteOnly,
                'initial_form' => $countInitialForm,
                'designation' => $countDesignated,
                'contract' => $countContract,
                'cancelled' => $countCancelled,
            ],
            'monthlySeries' => array_values($monthlyBuckets),
            'topServices' => $topServices,
            'recentQuotes' => $recentQuotes,
        ]);
    }
}
