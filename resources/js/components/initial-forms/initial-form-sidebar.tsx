import { RotateCcw } from 'lucide-react';
import { QuoteServicesSelector } from '@/components/quotes/quote-services-selector';
import { formatCurrency } from '@/lib/initial-forms';
import type { ServiceItem } from '@/lib/quote-services';

interface ServiceInfoSummary {
    label: string;
    options: Array<{
        id: number;
        name: string;
        description?: string | null;
        totalAmount: number | null;
    }>;
}

interface InitialFormSidebarProps {
    quotedServicesCatalog: ServiceItem[];
    selectedServiceIds: number[];
    realAmount: number;
    discountApplied: number;
    totalAgreedAmount: number;
    isLocked: boolean;
    errorMessage?: string;
    serviceInfoSummary: ServiceInfoSummary | null;
    onToggleService: (serviceId: number) => void;
    onSelectAllServices: () => void;
    onResetAgreed: () => void;
}

/**
 * Panel lateral derecho de control para elegir servicios tomados y revisar montos en vivo.
 */
export function InitialFormSidebar({
    quotedServicesCatalog,
    selectedServiceIds,
    realAmount,
    discountApplied,
    totalAgreedAmount,
    isLocked,
    errorMessage,
    serviceInfoSummary,
    onToggleService,
    onSelectAllServices,
    onResetAgreed,
}: InitialFormSidebarProps) {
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

                    {!isLocked && selectedServiceIds.length < quotedServicesCatalog.length && (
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
                    <QuoteServicesSelector
                        servicesCatalog={quotedServicesCatalog}
                        selectedServiceIds={selectedServiceIds}
                        onToggleService={onToggleService}
                        errorMessage={errorMessage}
                    />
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
                            Bs. {formatCurrency(totalAgreedAmount)}
                        </span>
                    </div>

                    {!isLocked && (
                        <button
                            type="button"
                            onClick={onResetAgreed}
                            className="w-full inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold text-muted-foreground hover:text-primary py-1 cursor-pointer"
                        >
                            <RotateCcw className="size-3" />
                            Restablecer montos según cotización
                        </button>
                    )}

                    {serviceInfoSummary && serviceInfoSummary.options.length > 0 && (
                        <div className="rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50/60 dark:bg-sky-950/30 p-2.5 space-y-1.5">
                            <div className="text-[10.5px] font-black uppercase tracking-wide text-[#003e65] dark:text-sky-300">
                                Referencia: {serviceInfoSummary.label}
                            </div>
                            {serviceInfoSummary.options.map((opt) => (
                                <div key={opt.id} className="flex items-center justify-between text-[11px]">
                                    <span className="text-muted-foreground">{opt.name}:</span>
                                    <span className="font-mono font-bold text-foreground">
                                        {opt.totalAmount !== null ? `Bs. ${formatCurrency(opt.totalAmount)}` : '—'}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </aside>
    );
}
