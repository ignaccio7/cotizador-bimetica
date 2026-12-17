import { Link } from '@inertiajs/react';
import { ChevronDown, DraftingCompass, FileText, Plus } from 'lucide-react';
import type {
    QuoteDesignationSummary,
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

export type { QuoteDesignationSummary };

interface QuoteDesignationsMenuProps {
    quoteId: number;
    quoteStatus: 'draft' | 'formalized' | 'designated' | 'signed' | 'cancelled';
    initialForms?: Array<
        | Pick<QuoteInitialFormSummary, 'id' | 'services' | 'designations'>
        | {
              id: number;
              services?: Array<{ service_id: number }>;
              designations?: QuoteDesignationSummary[];
          }
    >;
    quoteServices?: QuoteServiceNameSummary[];
    currentInitialFormId?: number | null;
    variant?: 'icon' | 'button';
}

function formatShortDate(isoDate?: string | null): string {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
    return isoDate.split('-').reverse().join('/');
}

/**
 * Menú reutilizable de Hojas de Designación derivadas del árbol `initialForms -> designations`.
 * Si recibe `currentInitialFormId`, opera acotado únicamente a ese Formulario Inicial.
 */
export function QuoteDesignationsMenu({
    quoteId,
    quoteStatus,
    initialForms = [],
    quoteServices = [],
    currentInitialFormId = null,
    variant = 'icon',
}: QuoteDesignationsMenuProps) {
    if (quoteStatus === 'cancelled' || initialForms.length === 0) {
        return null;
    }

    const scopedForms = currentInitialFormId
        ? initialForms.filter((form) => form.id === currentInitialFormId)
        : initialForms;

    const designations = scopedForms.flatMap((form) => form.designations ?? []);

    const pendingForms = scopedForms
        .map((form) => {
            const designatedInForm = new Set<number>(
                (form.designations ?? []).flatMap((des) =>
                    (des.services ?? []).map((s) => Number(s.service_id))
                )
            );
            const pendingInForm = (form.services ?? []).filter(
                (s) => !designatedInForm.has(Number(s.service_id))
            ).length;

            return {
                formId: form.id,
                formNumber: initialForms.findIndex((f) => f.id === form.id) + 1,
                pendingCount: pendingInForm,
            };
        })
        .filter((item) => item.pendingCount > 0);

    if (designations.length === 0 && pendingForms.length === 0) {
        return null;
    }

    if (designations.length === 0 && pendingForms.length === 1) {
        return (
            <Link
                href={quotesRoute.initialForms.designations.create({
                    quote: quoteId,
                    initialForm: pendingForms[0].formId,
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

                {designations.length > 0 && (
                    <div className="flex flex-col gap-0.5 max-h-64 overflow-y-auto">
                        {designations.map((des, index) => {
                            const assignedServices = des.services ?? [];
                            const dateLabel = formatShortDate(des.form_date);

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
                                        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-foreground">
                                            <span className="inline-flex items-center gap-1.5">
                                                <FileText className="size-3.5 text-indigo-600 dark:text-indigo-400" />
                                                <span>Designación #{index + 1}</span>
                                            </span>
                                            {dateLabel && (
                                                <span className="font-mono text-[10px] font-normal text-muted-foreground">
                                                    {dateLabel}
                                                </span>
                                            )}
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
                )}

                {pendingForms.length > 0 && (
                    <>
                        {designations.length > 0 && <DropdownMenuSeparator />}
                        <div className="flex flex-col gap-0.5">
                            {pendingForms.map((item) => (
                                <DropdownMenuItem key={item.formId} asChild className="p-0">
                                    <Link
                                        href={quotesRoute.initialForms.designations.create({
                                            quote: quoteId,
                                            initialForm: item.formId,
                                        })}
                                        className="flex w-full items-center justify-between gap-2 rounded-sm px-2.5 py-2 text-xs font-semibold text-primary hover:bg-primary/10 cursor-pointer"
                                    >
                                        <span className="inline-flex items-center gap-1.5">
                                            <Plus className="size-3.5" />
                                            <span>
                                                {initialForms.length > 1 && !currentInitialFormId
                                                    ? `Nueva Designación (Form #${item.formNumber})`
                                                    : 'Nueva Designación'}
                                            </span>
                                        </span>
                                        <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                                            {item.pendingCount} pend.
                                        </span>
                                    </Link>
                                </DropdownMenuItem>
                            ))}
                        </div>
                    </>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
