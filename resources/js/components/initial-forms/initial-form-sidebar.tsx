import { QuoteServicesSelector } from '@/components/quotes/quote-services-selector';
import {
    formatCurrency,
    formatIntegerCurrency,
    type ServiceBlockData,
} from '@/lib/initial-forms';
import {
    evaluateServiceInfoOptions,
    type ParameterItem,
    type ServiceItem,
} from '@/lib/quote-services';

interface InitialFormSidebarProps {
    eligibleServices: ServiceItem[];
    selectedServiceIds: number[];
    lockedServiceIds?: number[];
    selectedServiceBlocks: ServiceBlockData[];
    parameters: ParameterItem[];
    serviceInfoParameterGroup: string;
    realAmount: number;
    discountApplied: number;
    totalAgreedAmount: number;
    isLocked: boolean;
    errorMessage?: string;
    onToggleService: (serviceId: number) => void;
    onSelectAllServices: () => void;
}

/**
 * Panel lateral derecho de control para elegir servicios elegibles del formulario
 * y revisar los montos globales calculados en vivo.
 */
export function InitialFormSidebar({
    eligibleServices,
    selectedServiceIds,
    lockedServiceIds = [],
    selectedServiceBlocks,
    parameters,
    serviceInfoParameterGroup,
    realAmount,
    discountApplied,
    totalAgreedAmount,
    isLocked,
    errorMessage,
    onToggleService,
    onSelectAllServices,
}: InitialFormSidebarProps) {
    // Evaluar opciones informativas dinámicas de la cotización (solo si el grupo existe)
    const serviceInfoParams = serviceInfoParameterGroup
        ? parameters.filter((p) => p.group === serviceInfoParameterGroup)
        : [];

    const totalsByOptionId = new Map<number, number>();
    if (serviceInfoParameterGroup && serviceInfoParams.length > 0) {
        selectedServiceBlocks.forEach(({ qs, serviceReal }) => {
            const vars: Record<string, number | string> = { m2: 0 };
            Object.entries(qs.filled_variables || {}).forEach(([k, v]) => {
                vars[k] = isNaN(Number(v)) ? String(v) : Number(v);
            });
            const evalInfo = evaluateServiceInfoOptions(
                serviceInfoParameterGroup,
                parameters,
                vars,
                serviceReal,
                true
            );
            evalInfo?.options.forEach((opt) => {
                if (opt.amount !== null) {
                    totalsByOptionId.set(opt.id, (totalsByOptionId.get(opt.id) ?? 0) + opt.amount);
                }
            });
        });
    }

    return (
        <aside className="order-1 lg:order-2 lg:col-span-4 sticky top-6 print:hidden space-y-4">
            <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="flex size-7 items-center justify-center rounded-lg bg-secondary text-secondary-foreground font-black text-sm shadow-2xs">
                            ✓
                        </div>
                        <div>
                            <h2 className="font-bold text-foreground text-sm tracking-tight">
                                Servicios de Cierre
                            </h2>
                            <p className="text-[11px] text-muted-foreground">
                                Elige qué servicios de la cotización toma el cliente
                            </p>
                        </div>
                    </div>

                    {!isLocked && selectedServiceIds.length < eligibleServices.length && (
                        <button
                            type="button"
                            onClick={onSelectAllServices}
                            className="text-[10px] font-bold text-primary hover:underline cursor-pointer"
                        >
                            Marcar todos
                        </button>
                    )}
                </div>

                <div className="border-t border-border pt-4">
                    {eligibleServices.length > 0 ? (
                        <div className="space-y-2">
                            <QuoteServicesSelector
                                servicesCatalog={eligibleServices}
                                selectedServiceIds={selectedServiceIds}
                                lockedServiceIds={lockedServiceIds}
                                onToggleService={onToggleService}
                                errorMessage={errorMessage}
                            />
                            {lockedServiceIds.length > 0 && (
                                <p className="text-[11px] text-muted-foreground leading-snug">
                                    Los servicios con candado ya tienen Hoja de Designación o
                                    Contrato y no pueden quitarse de este formulario.
                                </p>
                            )}
                        </div>
                    ) : (
                        <div className="rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
                            Todos los servicios de esta cotización ya están asignados a otros formularios iniciales.
                        </div>
                    )}
                </div>

                <div className="border-t border-border pt-4 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between text-muted-foreground">
                        <span>Sumatoria Real (Servicios elegidos):</span>
                        <span className="font-mono font-bold text-foreground">
                            Bs. {formatCurrency(realAmount)}
                        </span>
                    </div>

                    <div className="flex items-center justify-between text-muted-foreground">
                        <span>Descuento Global Aplicado:</span>
                        <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                            {discountApplied.toFixed(2)}%
                        </span>
                    </div>

                    <div className="flex items-center justify-between rounded-lg bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 px-3 py-2">
                        <span className="font-bold text-foreground">Monto Total Acordado:</span>
                        <span className="font-mono font-black text-sm text-primary">
                            Bs. {formatIntegerCurrency(totalAgreedAmount)}
                        </span>
                    </div>

                    {serviceInfoParams.length > 0 && selectedServiceBlocks.length > 0 && (
                        <div className="rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50/60 dark:bg-sky-950/30 p-2.5 space-y-1.5">
                            <div className="text-[10.5px] font-black uppercase tracking-wide text-[#003e65] dark:text-sky-300">
                                Referencia: {serviceInfoParams[0].group_label || serviceInfoParameterGroup}
                            </div>
                            {serviceInfoParams.map((opt) => {
                                const isText = opt.type === 'text';
                                const total = totalsByOptionId.has(opt.id)
                                    ? Math.round((totalsByOptionId.get(opt.id) ?? 0) * 100) / 100
                                    : null;
                                return (
                                    <div key={opt.id} className="space-y-0.5 text-[11px]">
                                        <div className="flex items-center justify-between">
                                            <span className={isText ? 'font-medium text-foreground' : 'text-muted-foreground'}>
                                                {isText ? opt.name : `${opt.name}:`}
                                            </span>
                                            {!isText && (
                                                <span className="font-mono font-bold text-foreground">
                                                    {total !== null ? `Bs. ${formatCurrency(total)}` : '—'}
                                                </span>
                                            )}
                                        </div>
                                        {isText && opt.description && (
                                            <p className="text-[10px] text-muted-foreground whitespace-pre-line leading-tight">
                                                {opt.description}
                                            </p>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </aside>
    );
}
