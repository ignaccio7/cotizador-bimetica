import { QuoteServicesSelector } from '@/components/quotes/quote-services-selector';
import type { ServiceItem } from '@/lib/quote-services';

interface ContractSidebarProps {
    eligibleServices: ServiceItem[];
    selectedServiceIds: number[];
    formDate: string;
    isLocked?: boolean;
    onToggleService: (serviceId: number) => void;
    onSelectAllServices: () => void;
    onChangeFormDate: (value: string) => void;
}

/**
 * Panel lateral derecho para elegir los servicios de la Hoja de Designación incluidos
 * en este contrato y la fecha del documento.
 */
export function ContractSidebar({
    eligibleServices,
    selectedServiceIds,
    formDate,
    isLocked = false,
    onToggleService,
    onSelectAllServices,
    onChangeFormDate,
}: ContractSidebarProps) {
    return (
        <aside className="order-1 lg:order-2 lg:col-span-4 lg:sticky lg:top-6 space-y-4 print:hidden">
            <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <div className="flex size-7 items-center justify-center rounded-lg bg-secondary text-secondary-foreground font-black text-sm shadow-2xs">
                            ✓
                        </div>
                        <div>
                            <h2 className="font-bold text-foreground text-sm tracking-tight">
                                Servicios a Contratar
                            </h2>
                            <p className="text-[11px] text-muted-foreground">
                                Servicios disponibles de la Hoja de Designación
                            </p>
                        </div>
                    </div>

                    {!isLocked && selectedServiceIds.length < eligibleServices.length && (
                        <button
                            type="button"
                            onClick={onSelectAllServices}
                            className="text-[10px] font-bold text-primary hover:underline cursor-pointer shrink-0"
                        >
                            Marcar todos
                        </button>
                    )}
                </div>

                <div className="border-t border-border pt-4">
                    <QuoteServicesSelector
                        servicesCatalog={eligibleServices}
                        selectedServiceIds={selectedServiceIds}
                        onToggleService={onToggleService}
                    />
                </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-1.5">
                <label
                    htmlFor="contract-form-date"
                    className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
                >
                    Fecha del Contrato
                </label>
                <input
                    id="contract-form-date"
                    type="date"
                    value={formDate}
                    disabled={isLocked}
                    onChange={(e) => onChangeFormDate(e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground"
                />
            </div>
        </aside>
    );
}
