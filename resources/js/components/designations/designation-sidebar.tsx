import { QuoteServicesSelector } from '@/components/quotes/quote-services-selector';
import type { ServiceItem } from '@/lib/quote-services';

interface DesignationSidebarProps {
    eligibleServicesCatalog: ServiceItem[];
    selectedServiceIds: number[];
    lockedServiceIds?: number[];
    isLocked: boolean;
    errorMessage?: string;
    onToggleService: (serviceId: number) => void;
    onSelectAllServices: () => void;
}

/**
 * Panel lateral derecho para seleccionar qué servicios del Formulario Inicial
 * entran en esta Hoja de Designación de Proyectista.
 */
export function DesignationSidebar({
    eligibleServicesCatalog,
    selectedServiceIds,
    lockedServiceIds = [],
    isLocked,
    errorMessage,
    onToggleService,
    onSelectAllServices,
}: DesignationSidebarProps) {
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
                                Servicios a Designar
                            </h2>
                            <p className="text-[11px] text-muted-foreground">
                                Elige qué servicios formalizados entran en esta hoja
                            </p>
                        </div>
                    </div>

                    {!isLocked && selectedServiceIds.length < eligibleServicesCatalog.length && (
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
                    {eligibleServicesCatalog.length > 0 ? (
                        <div className="space-y-2">
                            <QuoteServicesSelector
                                servicesCatalog={eligibleServicesCatalog}
                                selectedServiceIds={selectedServiceIds}
                                lockedServiceIds={lockedServiceIds}
                                onToggleService={onToggleService}
                                errorMessage={errorMessage}
                            />
                            {lockedServiceIds.length > 0 && (
                                <p className="text-[11px] text-muted-foreground leading-snug">
                                    Los servicios con candado ya tienen Contrato emitido y no pueden
                                    quitarse ni modificarse.
                                </p>
                            )}
                        </div>
                    ) : (
                        <div className="rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
                            No hay servicios pendientes de designación en este Formulario Inicial.
                        </div>
                    )}
                </div>

                <div className="border-t border-border pt-3 flex items-center justify-between text-xs text-muted-foreground">
                    <span>Servicios en esta designación:</span>
                    <span className="font-mono font-bold text-foreground">
                        {selectedServiceIds.length} / {eligibleServicesCatalog.length}
                    </span>
                </div>
            </div>
        </aside>
    );
}
