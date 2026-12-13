import { Link } from '@inertiajs/react';
import { ChevronDown, DraftingCompass, FileText, Plus } from 'lucide-react';
import type {
    QuoteInitialFormSummary,
    QuoteServiceNameSummary,
} from '@/components/quotes/quote-initial-forms-menu';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import quotesRoute from '@/routes/quotes';

export interface QuoteDesignationServiceSummary {
    id: number;
    designation_id: number;
    service_id: number;
}

export interface QuoteDesignationSummary {
    id: number;
    quote_id: number;
    initial_form_id?: number | null;
    services?: QuoteDesignationServiceSummary[];
}

interface QuoteDesignationsMenuProps {
    quoteId: number;
    quoteStatus: 'draft' | 'formalized' | 'designated' | 'signed' | 'cancelled';
    initialForms?: Array<Pick<QuoteInitialFormSummary, 'id' | 'services'> | {
        id: number;
        services?: Array<{ service_id: number }>;
    }>;
    designations?: QuoteDesignationSummary[];
    quoteServices?: QuoteServiceNameSummary[];
    currentInitialFormId?: number | null;
    variant?: 'icon' | 'button';
}

/**
 * Dynamic trigger + dropdown menu listing all Designations of a quote
 * and a shortcut to create a new one when formalized services remain pending.
 */
export function QuoteDesignationsMenu({
    quoteId,
    quoteStatus,
    initialForms = [],
    designations = [],
    quoteServices = [],
    currentInitialFormId = null,
    variant = 'icon',
}: QuoteDesignationsMenuProps) {
    if (quoteStatus === 'cancelled' || initialForms.length === 0) {
        return null;
    }

    const formalizedServiceIds = new Set<number>();
    initialForms.forEach((form) => {
        (form.services ?? []).forEach((s) => formalizedServiceIds.add(Number(s.service_id)));
    });

    const designatedServiceIds = new Set<number>();
    designations.forEach((des) => {
        (des.services ?? []).forEach((s) => designatedServiceIds.add(Number(s.service_id)));
    });

    let pendingCount = 0;
    formalizedServiceIds.forEach((id) => {
        if (!designatedServiceIds.has(id)) {
            pendingCount += 1;
        }
    });

    const formWithPending = initialForms.find((form) =>
        (form.services ?? []).some((s) => !designatedServiceIds.has(Number(s.service_id)))
    );
    const targetInitialFormId =
        currentInitialFormId ?? formWithPending?.id ?? initialForms[0]?.id ?? null;

    if (designations.length === 0) {
        if (pendingCount === 0 || !targetInitialFormId) {
            return null;
        }

        return (
            <Link
                href={quotesRoute.initialForms.designations.create({
                    quote: quoteId,
                    initialForm: targetInitialFormId,
                })}
                className={
                    variant === 'icon'
                        ? 'inline-flex items-center justify-center size-7 rounded-md text-[#2684a8] hover:bg-[#2684a8]/15 transition-colors'
                        : 'bg-[#2684a8] hover:bg-[#1f6d8b] text-white font-bold h-9 px-3.5 text-xs rounded-lg shadow-sm inline-flex items-center justify-center gap-1.5 transition-colors'
                }
                title="Generar Hoja de Designación de Proyectista"
            >
                <DraftingCompass className="size-4" />
                {variant === 'button' && <span>Hoja de Designación</span>}
            </Link>
        );
    }

    const serviceNameById = new Map<number, string>();
    quoteServices.forEach((qs) => {
        if (qs.service?.name) {
            serviceNameById.set(qs.service_id, qs.service.name);
        }
    });

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                {variant === 'icon' ? (
                    <button
                        type="button"
                        className="relative inline-flex items-center justify-center size-7 rounded-md text-indigo-700 hover:bg-indigo-500/15 dark:text-indigo-400 transition-colors cursor-pointer"
                        title={`Ver o crear Hojas de Designación (${designations.length})`}
                    >
                        <DraftingCompass className="size-4" />
                        {designations.length > 1 && (
                            <span className="absolute -top-1 -right-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-indigo-600 px-1 text-[9px] font-bold text-white leading-none shadow-2xs">
                                {designations.length}
                            </span>
                        )}
                    </button>
                ) : (
                    <button
                        type="button"
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold h-9 px-3.5 text-xs rounded-lg shadow-sm inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        title="Ver, editar o crear Hojas de Designación"
                    >
                        <DraftingCompass className="size-4" />
                        <span>
                            {designations.length > 1
                                ? `Hojas de Designación (${designations.length})`
                                : 'Hojas de Designación'}
                        </span>
                        <ChevronDown className="size-3.5 opacity-85" />
                    </button>
                )}
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-72 p-1.5">
                <DropdownMenuLabel className="flex items-center justify-between px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <span>Hojas de Designación</span>
                    <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                        {designations.length}
                    </span>
                </DropdownMenuLabel>

                <DropdownMenuSeparator />

                <div className="flex flex-col gap-0.5 max-h-64 overflow-y-auto">
                    {designations.map((des, index) => {
                        const assignedServices = des.services ?? [];

                        return (
                            <DropdownMenuItem
                                key={des.id}
                                asChild
                                className="p-0 focus:bg-indigo-50 dark:focus:bg-indigo-950/30"
                            >
                                <Link
                                    href={quotesRoute.designations.show({
                                        quote: quoteId,
                                        designation: des.id,
                                    })}
                                    className="flex w-full flex-col gap-1 rounded-sm px-2.5 py-2 cursor-pointer"
                                >
                                    <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                                        <FileText className="size-3.5 text-indigo-600 dark:text-indigo-400" />
                                        <span>Designación #{index + 1}</span>
                                    </div>

                                    {assignedServices.length > 0 && (
                                        <div className="flex flex-wrap gap-1 pl-5">
                                            {assignedServices.map((srv) => (
                                                <span
                                                    key={srv.id}
                                                    className="inline-flex items-center rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-foreground/85 truncate max-w-[200px]"
                                                >
                                                    {serviceNameById.get(srv.service_id) ??
                                                        `Servicio #${srv.service_id}`}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </Link>
                            </DropdownMenuItem>
                        );
                    })}
                </div>

                {pendingCount > 0 && targetInitialFormId && (
                    <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild className="p-0">
                            <Link
                                href={quotesRoute.initialForms.designations.create({
                                    quote: quoteId,
                                    initialForm: targetInitialFormId,
                                })}
                                className="flex w-full items-center justify-between gap-2 rounded-sm px-2.5 py-2 text-xs font-semibold text-primary hover:bg-primary/10 cursor-pointer"
                            >
                                <span className="inline-flex items-center gap-1.5">
                                    <Plus className="size-3.5" />
                                    Nueva Designación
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
