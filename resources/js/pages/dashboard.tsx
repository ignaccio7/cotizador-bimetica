import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    BarChart3,
    ClipboardCheck,
    Contact,
    FileCheck2,
    FileSignature,
    FileSpreadsheet,
    FileX2,
    Plus,
    TrendingUp,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';
import clientsRoute from '@/routes/clients';
import quotesRoute from '@/routes/quotes';
import type { Auth, BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Dashboard',
        href: dashboard(),
    },
];

interface DashboardStats {
    total_quotes: number;
    prev_month_quotes: number;
    with_initial_form: number;
    with_designation: number;
    with_contract: number;
    total_clients: number;
    total_quoted_amount: number;
    contracted_amount: number;
    delivered_acts: number;
    withdrawal_acts: number;
}

interface StageBreakdown {
    quote: number;
    initial_form: number;
    designation: number;
    contract: number;
    cancelled: number;
}

interface MonthlyPoint {
    key: string;
    label: string;
    quotes: number;
    contracts: number;
}

interface TopServiceItem {
    id: number;
    name: string;
    total: number;
}

interface RecentQuoteItem {
    id: number;
    code: string;
    status: 'draft' | 'formalized' | 'designated' | 'signed' | 'cancelled';
    total_amount: number;
    created_at: string | null;
    client_name: string;
    seller_name: string;
    services: string[];
}

interface DashboardProps {
    isAdmin?: boolean;
    periodLabel?: string;
    stats?: DashboardStats;
    stageBreakdown?: StageBreakdown;
    monthlySeries?: MonthlyPoint[];
    topServices?: TopServiceItem[];
    recentQuotes?: RecentQuoteItem[];
}

const STAGE_BADGE: Record<
    RecentQuoteItem['status'],
    { label: string; className: string }
> = {
    draft: {
        label: 'Cotización',
        className:
            'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
    },
    formalized: {
        label: 'Formulario Inicial',
        className:
            'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800',
    },
    designated: {
        label: 'Designación',
        className:
            'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800',
    },
    signed: {
        label: 'Con Contrato',
        className:
            'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
    },
    cancelled: {
        label: 'Anulada',
        className:
            'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
    },
};

const EMPTY_STATS: DashboardStats = {
    total_quotes: 0,
    prev_month_quotes: 0,
    with_initial_form: 0,
    with_designation: 0,
    with_contract: 0,
    total_clients: 0,
    total_quoted_amount: 0,
    contracted_amount: 0,
    delivered_acts: 0,
    withdrawal_acts: 0,
};

const EMPTY_BREAKDOWN: StageBreakdown = {
    quote: 0,
    initial_form: 0,
    designation: 0,
    contract: 0,
    cancelled: 0,
};

function formatCurrency(amount: number): string {
    return `Bs. ${amount.toLocaleString('es-BO', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

function formatShortDate(iso: string | null): string {
    if (!iso) return '—';
    try {
        return new Intl.DateTimeFormat('es-BO', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        }).format(new Date(iso));
    } catch {
        return iso;
    }
}

export default function Dashboard({
    isAdmin = false,
    periodLabel = 'mes actual',
    stats = EMPTY_STATS,
    stageBreakdown = EMPTY_BREAKDOWN,
    monthlySeries = [],
    topServices = [],
    recentQuotes = [],
}: DashboardProps) {
    const { auth } = usePage<{ auth?: Auth }>().props;
    const firstName = (auth?.user?.name ?? 'Equipo').split(' ')[0];
    const [hoveredMonthKey, setHoveredMonthKey] = useState<string | null>(null);

    const formalizationRate =
        stats.total_quotes > 0
            ? Math.round((stats.with_initial_form / stats.total_quotes) * 100)
            : 0;
    const contractRate =
        stats.total_quotes > 0
            ? Math.round((stats.with_contract / stats.total_quotes) * 100)
            : 0;

    const maxMonthValue = Math.max(
        1,
        ...monthlySeries.map((m) => Math.max(m.quotes, m.contracts))
    );
    const maxServiceCount = Math.max(1, ...topServices.map((s) => s.total));

    const stageRows = [
        {
            key: 'quote',
            label: 'En Cotización',
            count: stageBreakdown.quote,
            barClass: 'bg-[#fbad03]',
            dotClass: 'bg-[#fbad03]',
        },
        {
            key: 'initial_form',
            label: 'Con Formulario Inicial',
            count: stageBreakdown.initial_form,
            barClass: 'bg-[#2684a8]',
            dotClass: 'bg-[#2684a8]',
        },
        {
            key: 'designation',
            label: 'En Designación',
            count: stageBreakdown.designation,
            barClass: 'bg-indigo-500',
            dotClass: 'bg-indigo-500',
        },
        {
            key: 'contract',
            label: 'Con Contrato',
            count: stageBreakdown.contract,
            barClass: 'bg-emerald-600',
            dotClass: 'bg-emerald-600',
        },
        ...(stageBreakdown.cancelled > 0
            ? [
                  {
                      key: 'cancelled',
                      label: 'Anuladas',
                      count: stageBreakdown.cancelled,
                      barClass: 'bg-rose-500',
                      dotClass: 'bg-rose-500',
                  },
              ]
            : []),
    ];

    const todayLabel = new Intl.DateTimeFormat('es-BO', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(new Date());

    return (
        <>
            <Head title="Dashboard — Bimetica" />

            <div className="w-full flex flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Cabecera Ejecutiva */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-[#003e65]/20 bg-gradient-to-r from-[#071526] via-[#002845] to-[#003e65] p-5 text-white shadow-sm">
                    <div className="space-y-1">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#fbad03]">
                            {isAdmin
                                ? `Panel Mensual · Bimetica (${periodLabel})`
                                : `Tu Resumen de ${periodLabel}`}
                        </div>
                        <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                            Hola, {firstName}
                        </h1>
                        <p className="text-xs text-white/75 capitalize">{todayLabel}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            asChild
                            className="bg-[#fbad03] hover:bg-[#eca000] text-[#071526] font-bold shadow-xs"
                        >
                            <Link href={quotesRoute.create()}>
                                <Plus className="size-4" />
                                <span>Nueva Cotización</span>
                            </Link>
                        </Button>
                        <Button
                            asChild
                            variant="outline"
                            className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                        >
                            <Link href={quotesRoute.index()}>
                                <FileSpreadsheet className="size-4" />
                                <span>Ver Cotizaciones</span>
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* 4 Tarjetas KPI */}
                <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {/* KPI 1: Total Cotizaciones */}
                    <div className="group rounded-xl border border-border bg-card p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                    Cotizaciones
                                </p>
                                <p className="mt-2 text-3xl font-black tracking-tight text-foreground">
                                    {stats.total_quotes}
                                </p>
                            </div>
                            <div className="flex size-10 items-center justify-center rounded-lg bg-[#003e65]/10 text-[#003e65] dark:bg-[#003e65]/30 dark:text-sky-300">
                                <FileSpreadsheet className="size-5" />
                            </div>
                        </div>
                        <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                            <span className="inline-flex items-center gap-1 font-medium">
                                <TrendingUp className="size-3.5 text-primary" />
                                Mes anterior: {stats.prev_month_quotes}
                            </span>
                            <span className="font-mono text-[11px]">
                                {formatCurrency(stats.total_quoted_amount)}
                            </span>
                        </div>
                    </div>

                    {/* KPI 2: Formalizadas (Formulario Inicial) */}
                    <div className="group rounded-xl border border-border bg-card p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2684a8]/50 hover:shadow-md">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                    Formalizadas
                                </p>
                                <p className="mt-2 text-3xl font-black tracking-tight text-foreground">
                                    {stats.with_initial_form}
                                </p>
                            </div>
                            <div className="flex size-10 items-center justify-center rounded-lg bg-[#2684a8]/15 text-[#2684a8]">
                                <ClipboardCheck className="size-5" />
                            </div>
                        </div>
                        <div className="mt-3 space-y-1.5">
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <span>Con Formulario Inicial</span>
                                <span className="font-bold text-[#2684a8]">
                                    {formalizationRate}%
                                </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                <div
                                    className="h-full rounded-full bg-[#2684a8] transition-all duration-500"
                                    style={{ width: `${formalizationRate}%` }}
                                />
                            </div>
                        </div>
                    </div>

                    {/* KPI 3: Con Contrato */}
                    <div className="group rounded-xl border border-border bg-card p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-500/40 hover:shadow-md">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                    Con Contrato
                                </p>
                                <p className="mt-2 text-3xl font-black tracking-tight text-foreground">
                                    {stats.with_contract}
                                </p>
                            </div>
                            <div className="flex size-10 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
                                <FileSignature className="size-5" />
                            </div>
                        </div>
                        <div className="mt-3 space-y-1.5">
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <span>Tasa de cierre ({contractRate}%)</span>
                                <span className="font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                    {formatCurrency(stats.contracted_amount)}
                                </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                <div
                                    className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                                    style={{ width: `${contractRate}%` }}
                                />
                            </div>
                        </div>
                    </div>

                    {/* KPI 4: Clientes & Entregas */}
                    <div className="group rounded-xl border border-border bg-card p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#fbad03]/60 hover:shadow-md">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                    Clientes
                                </p>
                                <p className="mt-2 text-3xl font-black tracking-tight text-foreground">
                                    {stats.total_clients}
                                </p>
                            </div>
                            <div className="flex size-10 items-center justify-center rounded-lg bg-[#fbad03]/20 text-[#9c6a00] dark:text-[#fbad03]">
                                <Contact className="size-5" />
                            </div>
                        </div>
                        <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                                <FileCheck2 className="size-3.5 text-emerald-600" />
                                <span>{stats.delivered_acts} actas de entrega</span>
                            </span>
                            <Link
                                href={clientsRoute.index()}
                                className="font-semibold text-primary hover:underline"
                            >
                                Ver todos
                            </Link>
                        </div>
                    </div>
                </section>

                {/* Gráficas Simples: Actividad Mensual + Distribución por Etapa */}
                <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    {/* Gráfica de Barras: Últimos 6 meses */}
                    <div className="lg:col-span-7 rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-border/60">
                            <div className="flex items-center gap-2">
                                <BarChart3 className="size-4 text-primary" />
                                <div>
                                    <h2 className="text-sm font-bold text-foreground">
                                        Actividad de los Últimos 6 Meses
                                    </h2>
                                    <p className="text-[11px] text-muted-foreground">
                                        Comparativa entre cotizaciones emitidas y proyectos con
                                        contrato
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3 text-[11px] font-medium text-muted-foreground">
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="size-2.5 rounded-xs bg-[#003e65]" />
                                    Cotizaciones
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="size-2.5 rounded-xs bg-[#fbad03]" />
                                    Con Contrato
                                </span>
                            </div>
                        </div>

                        <div className="mt-6 grid grid-cols-6 gap-2 sm:gap-4 items-end h-52 pt-6">
                            {monthlySeries.map((point) => {
                                const qHeight = Math.round((point.quotes / maxMonthValue) * 100);
                                const cHeight = Math.round(
                                    (point.contracts / maxMonthValue) * 100
                                );
                                const isHovered = hoveredMonthKey === point.key;

                                return (
                                    <div
                                        key={point.key}
                                        onMouseEnter={() => setHoveredMonthKey(point.key)}
                                        onMouseLeave={() => setHoveredMonthKey(null)}
                                        className="relative flex flex-col items-center h-full justify-end group"
                                    >
                                        {/* Tooltip interactivo al pasar el mouse */}
                                        {isHovered && (
                                            <div className="absolute -top-8 z-10 whitespace-nowrap rounded-md bg-[#071526] px-2 py-1 text-[10px] font-semibold text-white shadow-md">
                                                {point.quotes} cot. · {point.contracts} contr.
                                            </div>
                                        )}

                                        <div className="flex w-full max-w-14 items-end justify-center gap-1.5 h-40 border-b border-border/60 pb-0.5">
                                            <div className="flex flex-1 flex-col items-center justify-end h-full">
                                                <span className="text-[10px] font-bold text-muted-foreground mb-1">
                                                    {point.quotes > 0 ? point.quotes : ''}
                                                </span>
                                                <div
                                                    className="w-full rounded-t-md bg-[#003e65] transition-all duration-300 group-hover:bg-[#005082]"
                                                    style={{
                                                        height:
                                                            point.quotes > 0
                                                                ? `${Math.max(qHeight, 8)}%`
                                                                : '3px',
                                                        opacity: point.quotes > 0 ? 1 : 0.2,
                                                    }}
                                                />
                                            </div>
                                            <div className="flex flex-1 flex-col items-center justify-end h-full">
                                                <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 mb-1">
                                                    {point.contracts > 0 ? point.contracts : ''}
                                                </span>
                                                <div
                                                    className="w-full rounded-t-md bg-[#fbad03] transition-all duration-300 group-hover:bg-[#ffbe2e]"
                                                    style={{
                                                        height:
                                                            point.contracts > 0
                                                                ? `${Math.max(cHeight, 8)}%`
                                                                : '3px',
                                                        opacity: point.contracts > 0 ? 1 : 0.2,
                                                    }}
                                                />
                                            </div>
                                        </div>

                                        <span className="mt-2 text-[11px] font-semibold text-muted-foreground group-hover:text-foreground transition-colors">
                                            {point.label}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Distribución por Etapa Comercial */}
                    <div className="lg:col-span-5 rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between space-y-5">
                        <div className="pb-3 border-b border-border/60">
                            <h2 className="text-sm font-bold text-foreground">
                                Estado del Mes ({periodLabel})
                            </h2>
                            <p className="text-[11px] text-muted-foreground">
                                Distribución de cotizaciones de este mes por etapa comercial
                            </p>
                        </div>

                        <div className="space-y-3.5 flex-1">
                            {stageRows.map((row) => {
                                const pct =
                                    stats.total_quotes > 0
                                        ? Math.round((row.count / stats.total_quotes) * 100)
                                        : 0;
                                return (
                                    <div key={row.key} className="space-y-1.5">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="inline-flex items-center gap-2 font-medium text-foreground">
                                                <span
                                                    className={`size-2.5 rounded-full ${row.dotClass}`}
                                                />
                                                {row.label}
                                            </span>
                                            <span className="font-mono font-bold text-foreground">
                                                {row.count}{' '}
                                                <span className="text-[11px] font-normal text-muted-foreground">
                                                    ({pct}%)
                                                </span>
                                            </span>
                                        </div>
                                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                                            <div
                                                className={`h-full rounded-full ${row.barClass} transition-all duration-500`}
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Resumen rápido de Actas de Cierre */}
                        <div className="grid grid-cols-2 gap-2.5 border-t border-border/60 pt-3.5">
                            <div className="flex items-center gap-2 rounded-lg border border-emerald-200/80 bg-emerald-50/70 dark:border-emerald-900 dark:bg-emerald-950/30 px-3 py-2">
                                <FileCheck2 className="size-4 text-emerald-600 shrink-0" />
                                <div className="leading-tight">
                                    <div className="text-sm font-black text-emerald-800 dark:text-emerald-300">
                                        {stats.delivered_acts}
                                    </div>
                                    <div className="text-[10px] font-medium text-emerald-700/80 dark:text-emerald-400">
                                        Actas de Entrega
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 rounded-lg border border-amber-200/80 bg-amber-50/70 dark:border-amber-900 dark:bg-amber-950/30 px-3 py-2">
                                <FileX2 className="size-4 text-amber-600 shrink-0" />
                                <div className="leading-tight">
                                    <div className="text-sm font-black text-amber-800 dark:text-amber-300">
                                        {stats.withdrawal_acts}
                                    </div>
                                    <div className="text-[10px] font-medium text-amber-700/80 dark:text-amber-400">
                                        Desistimientos
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Fila Inferior: Últimas Cotizaciones + Servicios Más Cotizados */}
                <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    {/* Últimas Cotizaciones */}
                    <div className="lg:col-span-8 overflow-hidden rounded-xl border border-border bg-card shadow-xs">
                        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
                            <h2 className="text-sm font-bold text-foreground">
                                Cotizaciones Recientes
                            </h2>
                            <Link
                                href={quotesRoute.index()}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                            >
                                <span>Ver todas</span>
                                <ArrowRight className="size-3.5" />
                            </Link>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b border-border bg-muted/40 text-[11px] uppercase tracking-wider text-muted-foreground">
                                    <tr>
                                        <th className="px-4 py-2.5 font-semibold">Cotización</th>
                                        <th className="px-4 py-2.5 font-semibold">Cliente</th>
                                        <th className="px-4 py-2.5 font-semibold">Etapa</th>
                                        <th className="px-4 py-2.5 font-semibold text-right">
                                            Monto
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {recentQuotes.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={4}
                                                className="px-4 py-8 text-center text-xs text-muted-foreground"
                                            >
                                                Aún no tienes cotizaciones registradas. ¡Crea tu
                                                primera cotización arriba!
                                            </td>
                                        </tr>
                                    ) : (
                                        recentQuotes.map((q) => {
                                            const badge = STAGE_BADGE[q.status] ?? STAGE_BADGE.draft;
                                            return (
                                                <tr
                                                    key={q.id}
                                                    className="hover:bg-muted/30 transition-colors"
                                                >
                                                    <td className="px-4 py-2.5 whitespace-nowrap">
                                                        <Link
                                                            href={quotesRoute.show({ quote: q.id })}
                                                            className="font-mono text-xs font-bold text-primary hover:underline"
                                                        >
                                                            {q.code}
                                                        </Link>
                                                        <div className="text-[11px] text-muted-foreground">
                                                            {formatShortDate(q.created_at)}
                                                            {isAdmin ? ` · ${q.seller_name}` : ''}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-2.5">
                                                        <div className="text-xs font-semibold text-foreground">
                                                            {q.client_name}
                                                        </div>
                                                        {q.services.length > 0 && (
                                                            <div className="text-[11px] text-muted-foreground truncate max-w-xs">
                                                                {q.services.join(', ')}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-2.5 whitespace-nowrap">
                                                        <span
                                                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${badge.className}`}
                                                        >
                                                            {badge.label}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-2.5 text-right font-mono text-xs font-bold text-foreground whitespace-nowrap">
                                                        {formatCurrency(q.total_amount)}
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Servicios más cotizados */}
                    <div className="lg:col-span-4 rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
                        <div className="pb-3 border-b border-border/60">
                            <h2 className="text-sm font-bold text-foreground">
                                Servicios Más Cotizados
                            </h2>
                            <p className="text-[11px] text-muted-foreground">
                                Top servicios solicitados en {periodLabel}
                            </p>
                        </div>

                        {topServices.length === 0 ? (
                            <p className="py-6 text-center text-xs text-muted-foreground">
                                Sin datos todavía.
                            </p>
                        ) : (
                            <div className="space-y-3.5">
                                {topServices.map((srv, idx) => {
                                    const widthPct = Math.round(
                                        (srv.total / maxServiceCount) * 100
                                    );
                                    return (
                                        <div key={srv.id} className="space-y-1">
                                            <div className="flex items-center justify-between gap-2 text-xs">
                                                <span className="font-semibold text-foreground truncate">
                                                    <span className="mr-1.5 text-[11px] font-bold text-muted-foreground">
                                                        #{idx + 1}
                                                    </span>
                                                    {srv.name}
                                                </span>
                                                <span className="font-mono text-xs font-bold text-[#2684a8] shrink-0">
                                                    {srv.total}
                                                </span>
                                            </div>
                                            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                                                <div
                                                    className="h-full rounded-full bg-gradient-to-r from-[#003e65] to-[#2684a8] transition-all duration-500"
                                                    style={{ width: `${widthPct}%` }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </section>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs,
};
