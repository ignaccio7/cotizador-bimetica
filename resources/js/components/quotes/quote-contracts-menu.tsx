import { Link } from '@inertiajs/react';
import { ChevronDown, FileSignature, FileText, Plus } from 'lucide-react';
import type { QuoteDesignationSummary } from '@/components/quotes/quote-designations-menu';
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

export interface QuoteContractServiceSummary {
    id: number;
    contract_id: number;
    service_id: number;
}

export interface QuoteContractSummary {
    id: number;
    initial_form_id: number;
    designation_id?: number | null;
    contract_number: string;
    issue_date?: string;
    services?: QuoteContractServiceSummary[];
}

interface QuoteContractsMenuProps {
    quoteId: number;
    quoteStatus: 'draft' | 'formalized' | 'designated' | 'signed' | 'cancelled';
    initialForms?: Array<
        | Pick<QuoteInitialFormSummary, 'id' | 'services'>
        | { id: number; services?: Array<{ service_id: number }> }
    >;
    designations?: QuoteDesignationSummary[];
    contracts?: QuoteContractSummary[];
    quoteServices?: QuoteServiceNameSummary[];
    currentDesignationId?: number | null;
    variant?: 'icon' | 'button';
}

/**
 * Menú reutilizable de Contratos de una cotización (aparece únicamente cuando
 * existe al menos una Hoja de Designación y la cotización no está anulada).
 */
export function QuoteContractsMenu({
    quoteId,
    quoteStatus,
    initialForms = [],
    designations = [],
    contracts = [],
    quoteServices = [],
    currentDesignationId = null,
    variant = 'icon',
}: QuoteContractsMenuProps) {
    if (quoteStatus === 'cancelled' || designations.length === 0) {
        return null;
    }

    const formalizedServiceIds = new Set<number>();
    initialForms.forEach((form) => {
        (form.services ?? []).forEach((s) => formalizedServiceIds.add(Number(s.service_id)));
    });

    const contractedServiceIds = new Set<number>();
    contracts.forEach((contract) => {
        (contract.services ?? []).forEach((s) => contractedServiceIds.add(Number(s.service_id)));
    });

    let pendingCount = 0;
    formalizedServiceIds.forEach((id) => {
        if (!contractedServiceIds.has(id)) {
            pendingCount += 1;
        }
    });

    const designationWithPending = designations.find((des) =>
        (des.services ?? []).some((s) => !contractedServiceIds.has(Number(s.service_id)))
    );
    const targetDesignationId =
        currentDesignationId ?? designationWithPending?.id ?? designations[0]?.id ?? null;

    if (contracts.length === 0) {
        if (pendingCount === 0 || !targetDesignationId) {
            return null;
        }

        return (
            <Link
                href={quotesRoute.designations.contracts.create({
                    quote: quoteId,
                    designation: targetDesignationId,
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

                <div className="flex flex-col gap-0.5 max-h-64 overflow-y-auto">
                    {contracts.map((contract, index) => {
                        const assignedServices = contract.services ?? [];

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

                {pendingCount > 0 && targetDesignationId && (
                    <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild className="p-0">
                            <Link
                                href={quotesRoute.designations.contracts.create({
                                    quote: quoteId,
                                    designation: targetDesignationId,
                                })}
                                className="flex w-full items-center justify-between gap-2 rounded-sm px-2.5 py-2 text-xs font-semibold text-primary hover:bg-primary/10 cursor-pointer"
                            >
                                <span className="inline-flex items-center gap-1.5">
                                    <Plus className="size-3.5" />
                                    Nuevo Contrato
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
