import { Link } from '@inertiajs/react';
import { BellRing, Check, FileCheck2, FileX2 } from 'lucide-react';
import { QuoteServicesSelector } from '@/components/quotes/quote-services-selector';
import type { CompanyServiceItem, ContractServiceRecord } from '@/lib/contracts';
import type { ServiceItem } from '@/lib/quote-services';
import actsRoute from '@/routes/quotes/contracts/acts';

interface ContractSidebarProps {
    eligibleServices: ServiceItem[];
    selectedServiceIds: number[];
    formDate: string;
    isLocked?: boolean;
    onToggleService: (serviceId: number) => void;
    onSelectAllServices: () => void;
    onChangeFormDate: (value: string) => void;
    quoteId?: number;
    contractId?: number;
    contractServices?: ContractServiceRecord[];
    companyServices?: CompanyServiceItem[];
}

/**
 * Panel lateral derecho para elegir los servicios de la Hoja de Designación incluidos
 * en este contrato, la fecha del documento y acceder a las Actas de Entrega / Desistimiento.
 */
export function ContractSidebar({
    eligibleServices,
    selectedServiceIds,
    formDate,
    isLocked = false,
    onToggleService,
    onSelectAllServices,
    onChangeFormDate,
    quoteId,
    contractId,
    contractServices = [],
    companyServices = [],
}: ContractSidebarProps) {
    const canShowActs = Boolean(quoteId && contractId && contractServices.length > 0);

    const resolveServiceName = (serviceId: number): string => {
        const fromEligible = eligibleServices.find((s) => s.id === serviceId);
        if (fromEligible) return fromEligible.name;
        const fromCatalog = companyServices.find((s) => s.id === serviceId);
        return fromCatalog?.name ?? `Servicio #${serviceId}`;
    };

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

            {/* Actas de Entrega, Notificación y Desistimiento por cada servicio contratado */}
            {canShowActs && quoteId && contractId && (
                <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-3">
                    <div>
                        <h2 className="font-bold text-foreground text-sm tracking-tight">
                            Actas y Notificaciones
                        </h2>
                        <p className="text-[11px] text-muted-foreground">
                            Genera Entrega, Notificación de Resolución o Desistimiento por servicio.
                        </p>
                    </div>

                    <div className="space-y-2.5 border-t border-border pt-3">
                        {contractServices.map((cs) => {
                            const hasDelivery = (cs.acts ?? []).some((a) => a.type === 'delivery');
                            const hasNotification = (cs.acts ?? []).some(
                                (a) => a.type === 'notification'
                            );
                            const hasWithdrawal = (cs.acts ?? []).some(
                                (a) => a.type === 'withdrawal'
                            );

                            return (
                                <div
                                    key={cs.id}
                                    className="rounded-lg border border-border/80 bg-muted/20 p-2.5 space-y-2"
                                >
                                    <div className="text-xs font-bold text-foreground leading-snug">
                                        {resolveServiceName(cs.service_id)}
                                    </div>
                                    <div className="grid grid-cols-3 gap-1.5">
                                        <Link
                                            href={actsRoute.show({
                                                quote: quoteId,
                                                contract: contractId,
                                                contractService: cs.id,
                                                type: 'delivery',
                                            })}
                                            className={`inline-flex items-center justify-center gap-1 rounded-md border px-1.5 py-1.5 text-[10.5px] font-semibold transition-colors ${
                                                hasDelivery
                                                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                                    : 'border-border bg-background text-foreground hover:bg-muted'
                                            }`}
                                        >
                                            {hasDelivery ? (
                                                <Check className="size-3 text-emerald-600 shrink-0" />
                                            ) : (
                                                <FileCheck2 className="size-3 text-emerald-600 shrink-0" />
                                            )}
                                            <span className="truncate">Entrega</span>
                                        </Link>

                                        <Link
                                            href={actsRoute.show({
                                                quote: quoteId,
                                                contract: contractId,
                                                contractService: cs.id,
                                                type: 'notification',
                                            })}
                                            className={`inline-flex items-center justify-center gap-1 rounded-md border px-1.5 py-1.5 text-[10.5px] font-semibold transition-colors ${
                                                hasNotification
                                                    ? 'border-sky-300 bg-sky-50 text-sky-800 hover:bg-sky-100'
                                                    : 'border-border bg-background text-foreground hover:bg-muted'
                                            }`}
                                        >
                                            {hasNotification ? (
                                                <Check className="size-3 text-sky-600 shrink-0" />
                                            ) : (
                                                <BellRing className="size-3 text-sky-600 shrink-0" />
                                            )}
                                            <span className="truncate">Notificación</span>
                                        </Link>

                                        <Link
                                            href={actsRoute.show({
                                                quote: quoteId,
                                                contract: contractId,
                                                contractService: cs.id,
                                                type: 'withdrawal',
                                            })}
                                            className={`inline-flex items-center justify-center gap-1 rounded-md border px-1.5 py-1.5 text-[10.5px] font-semibold transition-colors ${
                                                hasWithdrawal
                                                    ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                                                    : 'border-border bg-background text-foreground hover:bg-muted'
                                            }`}
                                        >
                                            {hasWithdrawal ? (
                                                <Check className="size-3 text-amber-600 shrink-0" />
                                            ) : (
                                                <FileX2 className="size-3 text-amber-600 shrink-0" />
                                            )}
                                            <span className="truncate">Desistimiento</span>
                                        </Link>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </aside>
    );
}
