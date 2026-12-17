import { Link } from '@inertiajs/react';
import { ChevronDown, ClipboardCheck, ClipboardList, FileText, Plus } from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import quotesRoute from '@/routes/quotes';

export interface QuoteContractServiceSummary {
    id: number;
    contract_id: number;
    service_id: number;
}

export interface QuoteContractSummary {
    id: number;
    designation_id: number;
    contract_number: string;
    form_date?: string;
    services?: QuoteContractServiceSummary[];
}

export interface QuoteDesignationServiceSummary {
    id: number;
    designation_id: number;
    service_id: number;
    project_type?: string;
}

export interface QuoteDesignationSummary {
    id: number;
    initial_form_id: number;
    form_date?: string;
    services?: QuoteDesignationServiceSummary[];
    contracts?: QuoteContractSummary[];
}

export interface QuoteInitialFormServiceSummary {
    id: number;
    initial_form_id: number;
    service_id: number;
    service_code: string;
}

export interface QuoteInitialFormSummary {
    id: number;
    quote_id: number;
    form_date?: string;
    agreed_amount: number | string;
    created_at: string;
    services?: QuoteInitialFormServiceSummary[];
    designations?: QuoteDesignationSummary[];
}

export interface QuoteServiceNameSummary {
    service_id: number;
    service?: {
        id: number;
        name: string;
    };
}

interface QuoteInitialFormsMenuProps {
    quoteId: number;
    quoteStatus: 'draft' | 'formalized' | 'designated' | 'signed' | 'cancelled';
    initialForms?: QuoteInitialFormSummary[];
    quoteServices?: QuoteServiceNameSummary[];
    variant?: 'icon' | 'button';
}

function formatCurrency(amount: number | string): string {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(num)) return 'Bs. 0,00';
    return `Bs. ${num.toLocaleString('es-BO', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

function formatShortDate(dateStr?: string | null): string {
    if (!dateStr) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        return dateStr.split('-').reverse().join('/');
    }
    try {
        return new Intl.DateTimeFormat('es-BO', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        }).format(new Date(dateStr));
    } catch {
        return dateStr;
    }
}

/**
 * Dynamic trigger + dropdown menu listing all Initial Forms of a quote
 * and a shortcut to create a new one when pending services remain.
 */
export function QuoteInitialFormsMenu({
    quoteId,
    quoteStatus,
    initialForms = [],
    quoteServices = [],
    variant = 'icon',
}: QuoteInitialFormsMenuProps) {
    if (quoteStatus === 'cancelled') {
        return null;
    }

    if (initialForms.length === 0) {
        return (
            <Link
                href={quotesRoute.initialForms.create({ quote: quoteId })}
                className={
                    variant === 'icon'
                        ? 'inline-flex items-center justify-center size-7 rounded-md text-amber-700 hover:bg-amber-500/15 dark:text-amber-400 transition-colors'
                        : 'bg-secondary hover:bg-secondary/90 text-secondary-foreground font-bold h-9 px-3.5 text-xs rounded-lg shadow-sm inline-flex items-center justify-center gap-1.5 transition-colors'
                }
                title="Formalizar cotización mediante Formulario Inicial"
            >
                <ClipboardList className="size-4" />
                {variant === 'button' && <span>Formulario Inicial</span>}
            </Link>
        );
    }

    const serviceNameById = new Map<number, string>();
    quoteServices.forEach((qs) => {
        if (qs.service?.name) {
            serviceNameById.set(qs.service_id, qs.service.name);
        }
    });

    const closedServiceIds = new Set<number>();
    initialForms.forEach((form) => {
        (form.services ?? []).forEach((s) => closedServiceIds.add(s.service_id));
    });

    const pendingCount = quoteServices.filter((qs) => !closedServiceIds.has(qs.service_id)).length;

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                {variant === 'icon' ? (
                    <button
                        type="button"
                        className="relative inline-flex items-center justify-center size-7 rounded-md text-sky-700 hover:bg-sky-500/15 dark:text-sky-400 transition-colors cursor-pointer"
                        title={`Ver o crear Formularios Iniciales (${initialForms.length})`}
                    >
                        <ClipboardCheck className="size-4" />
                        {initialForms.length > 1 && (
                            <span className="absolute -top-1 -right-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground leading-none shadow-2xs">
                                {initialForms.length}
                            </span>
                        )}
                    </button>
                ) : (
                    <button
                        type="button"
                        className="bg-[#2684a8] hover:bg-[#1f6d8b] text-white font-bold h-9 px-3.5 text-xs rounded-lg shadow-sm inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        title="Ver, editar o crear Formularios Iniciales"
                    >
                        <ClipboardCheck className="size-4" />
                        <span>
                            {initialForms.length > 1
                                ? `Formularios Iniciales (${initialForms.length})`
                                : 'Formularios Iniciales'}
                        </span>
                        <ChevronDown className="size-3.5 opacity-85" />
                    </button>
                )}
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-72 p-1.5">
                <DropdownMenuLabel className="flex items-center justify-between px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <span>Formularios Iniciales</span>
                    <span className="rounded bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-primary">
                        {initialForms.length}
                    </span>
                </DropdownMenuLabel>

                <DropdownMenuSeparator />

                <div className="flex flex-col gap-0.5 max-h-64 overflow-y-auto">
                    {initialForms.map((form, index) => {
                        const closedServices = form.services ?? [];

                        return (
                            <DropdownMenuItem
                                key={form.id}
                                asChild
                                className="p-0 focus:bg-sky-50 dark:focus:bg-sky-950/30"
                            >
                                <Link
                                    href={quotesRoute.initialForms.show({
                                        quote: quoteId,
                                        initialForm: form.id,
                                    })}
                                    className="flex w-full flex-col gap-1 rounded-sm px-2.5 py-2 cursor-pointer"
                                >
                                    <div className="flex items-center justify-between gap-2 text-xs">
                                        <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                                            <FileText className="size-3.5 text-sky-600 dark:text-sky-400" />
                                            Formulario #{index + 1}
                                        </span>
                                        <span className="font-mono font-bold text-primary">
                                            {formatCurrency(form.agreed_amount)}
                                        </span>
                                    </div>

                                    {closedServices.length > 0 && (
                                        <div className="flex flex-wrap gap-1 pl-5">
                                            {closedServices.map((srv) => (
                                                <span
                                                    key={srv.id}
                                                    className="inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground"
                                                >
                                                    <span className="font-mono font-semibold text-foreground/80">
                                                        {srv.service_code}
                                                    </span>
                                                    <span>·</span>
                                                    <span className="truncate max-w-[130px]">
                                                        {serviceNameById.get(srv.service_id) ?? `Servicio #${srv.service_id}`}
                                                    </span>
                                                </span>
                                            ))}
                                        </div>
                                    )}

                                    <div className="pl-5 text-[10px] font-mono text-muted-foreground">
                                        {formatShortDate(form.form_date || form.created_at)}
                                    </div>
                                </Link>
                            </DropdownMenuItem>
                        );
                    })}
                </div>

                {pendingCount > 0 && (
                    <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild className="p-0">
                            <Link
                                href={quotesRoute.initialForms.create({ quote: quoteId })}
                                className="flex w-full items-center justify-between gap-2 rounded-sm px-2.5 py-2 text-xs font-semibold text-primary hover:bg-primary/10 cursor-pointer"
                            >
                                <span className="inline-flex items-center gap-1.5">
                                    <Plus className="size-3.5" />
                                    Nuevo Formulario Inicial
                                </span>
                                <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                                    {pendingCount} pend.
                                </span>
                            </Link>
                        </DropdownMenuItem>
                    </>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
