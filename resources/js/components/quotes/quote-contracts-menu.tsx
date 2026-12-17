import { Link } from '@inertiajs/react';
import { ChevronDown, FileSignature, FileText, Plus } from 'lucide-react';
import type {
    QuoteContractSummary,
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

export type { QuoteContractSummary };

interface QuoteContractsMenuProps {
    quoteId: number;
    quoteStatus: 'draft' | 'formalized' | 'designated' | 'signed' | 'cancelled';
    initialForms?: Array<
        | Pick<QuoteInitialFormSummary, 'id' | 'designations'>
        | {
              id: number;
              designations?: QuoteDesignationSummary[];
          }
    >;
    quoteServices?: QuoteServiceNameSummary[];
    currentDesignationId?: number | null;
    variant?: 'icon' | 'button';
}

function formatShortDate(isoDate?: string | null): string {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
    return isoDate.split('-').reverse().join('/');
}

/**
 * Menú reutilizable de Contratos derivados del árbol `initialForms -> designations -> contracts`.
 * Solo aparece cuando existe al menos una Hoja de Designación y cuenta servicios pendientes
 * estrictamente dentro de cada Designación.
 */
export function QuoteContractsMenu({
    quoteId,
    quoteStatus,
    initialForms = [],
    quoteServices = [],
    currentDesignationId = null,
    variant = 'icon',
}: QuoteContractsMenuProps) {
    const allDesignations = initialForms.flatMap((form) => form.designations ?? []);

    if (quoteStatus === 'cancelled' || allDesignations.length === 0) {
        return null;
    }

    const scopedDesignations = currentDesignationId
        ? allDesignations.filter((des) => des.id === currentDesignationId)
        : allDesignations;

    const contracts = scopedDesignations.flatMap((des) => des.contracts ?? []);

    const pendingDesignations = scopedDesignations
        .map((des) => {
            const contractedInDes = new Set<number>(
                (des.contracts ?? []).flatMap((contract) =>
                    (contract.services ?? []).map((s) => Number(s.service_id))
                )
            );
            const pendingInDes = (des.services ?? []).filter(
                (s) => !contractedInDes.has(Number(s.service_id))
            ).length;

            return {
                designationId: des.id,
                designationNumber: allDesignations.findIndex((d) => d.id === des.id) + 1,
                pendingCount: pendingInDes,
            };
        })
        .filter((item) => item.pendingCount > 0);

    if (contracts.length === 0 && pendingDesignations.length === 0) {
        return null;
    }

    if (contracts.length === 0 && pendingDesignations.length === 1) {
        return (
            <Link
                href={quotesRoute.designations.contracts.create({
                    quote: quoteId,
                    designation: pendingDesignations[0].designationId,
                })}
                className={
                    variant === 'icon'
                        ? 'inline-flex items-center justify-center size-7 rounded-md text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-400 transition-colors'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-9 px-3.5 text-xs rounded-lg shadow-sm inline-flex items-center justify-center gap-1.5 transition-colors'
                }
                title="Generar Contrato"
            >
                <FileSignature className="size-4" />
                {variant === 'button' && <span>Generar Contrato</span>}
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
                        className="relative inline-flex items-center justify-center size-7 rounded-md text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-400 transition-colors cursor-pointer"
                        title={`Ver o crear Contratos (${contracts.length})`}
                    >
                        <FileSignature className="size-4" />
                        {contracts.length > 1 && (
                            <span className="absolute -top-1 -right-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-emerald-600 px-1 text-[9px] font-bold text-white leading-none shadow-2xs">
                                {contracts.length}
                            </span>
                        )}
                    </button>
                ) : (
                    <button
                        type="button"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-9 px-3.5 text-xs rounded-lg shadow-sm inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        title="Ver, editar o crear Contratos"
                    >
                        <FileSignature className="size-4" />
                        <span>
                            {contracts.length > 1
                                ? `Contratos (${contracts.length})`
                                : 'Contratos'}
                        </span>
                        <ChevronDown className="size-3.5 opacity-85" />
                    </button>
                )}
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-72 p-1.5">
                <DropdownMenuLabel className="flex items-center justify-between px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <span>Contratos</span>
                    <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                        {contracts.length}
                    </span>
                </DropdownMenuLabel>

                <DropdownMenuSeparator />

                {contracts.length > 0 && (
                    <div className="flex flex-col gap-0.5 max-h-64 overflow-y-auto">
                        {contracts.map((contract, index) => {
                            const assignedServices = contract.services ?? [];
                            const dateLabel = formatShortDate(contract.form_date);

                            return (
                                <DropdownMenuItem
                                    key={contract.id}
                                    asChild
                                    className="p-0 focus:bg-emerald-50 dark:focus:bg-emerald-950/30"
                                >
                                    <Link
                                        href={quotesRoute.contracts.show({
                                            quote: quoteId,
                                            contract: contract.id,
                                        })}
                                        className="flex w-full flex-col gap-1 rounded-sm px-2.5 py-2 cursor-pointer"
                                    >
                                        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-foreground">
                                            <span className="inline-flex items-center gap-1.5">
                                                <FileText className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                                                <span>Contrato #{index + 1}</span>
                                            </span>
                                            <span className="font-mono text-[10px] text-muted-foreground">
                                                {contract.contract_number}
                                                {dateLabel ? ` · ${dateLabel}` : ''}
                                            </span>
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

                {pendingDesignations.length > 0 && (
                    <>
                        {contracts.length > 0 && <DropdownMenuSeparator />}
                        <div className="flex flex-col gap-0.5">
                            {pendingDesignations.map((item) => (
                                <DropdownMenuItem key={item.designationId} asChild className="p-0">
                                    <Link
                                        href={quotesRoute.designations.contracts.create({
                                            quote: quoteId,
                                            designation: item.designationId,
                                        })}
                                        className="flex w-full items-center justify-between gap-2 rounded-sm px-2.5 py-2 text-xs font-semibold text-primary hover:bg-primary/10 cursor-pointer"
                                    >
                                        <span className="inline-flex items-center gap-1.5">
                                            <Plus className="size-3.5" />
                                            <span>
                                                {allDesignations.length > 1 && !currentDesignationId
                                                    ? `Nuevo Contrato (Desig. #${item.designationNumber})`
                                                    : 'Nuevo Contrato'}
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
