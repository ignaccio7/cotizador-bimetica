import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowLeft,
    Ban,
    Building2,
    CheckCircle2,
    Clock,
    Eye,
    EyeOff,
    Pencil,
    Printer,
    RotateCcw,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';
import type { QuoteFooterConfig } from '@/components/configurations/quote-footer-settings-card';
import type { ClientData } from '@/components/quotes/quote-client-card';
import {
    QuoteClientsModal,
    type ClientAdditionalRecord,
} from '@/components/quotes/quote-clients-modal';
import { QuoteContractsMenu } from '@/components/quotes/quote-contracts-menu';
import { QuoteDesignationsMenu } from '@/components/quotes/quote-designations-menu';
import { QuoteFinancialPanel } from '@/components/quotes/quote-financial-panel';
import type { FloorGroupItem } from '@/components/quotes/quote-floor-table';
import { QuoteInitialFormsMenu } from '@/components/quotes/quote-initial-forms-menu';
import type { QuoteInitialFormSummary } from '@/components/quotes/quote-initial-forms-menu';
import { QuotePrintSheet } from '@/components/quotes/quote-print-sheet';
import { QuoteShareWhatsappButton } from '@/components/quotes/quote-share-whatsapp-button';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import type { DesignParameters, ParameterItem, ServiceItem } from '@/lib/quote-services';
import quotesRoute from '@/routes/quotes';

interface ClientPayload {
    id: number;
    code: string;
    full_name: string;
    ci?: string | null;
    phone?: string | null;
    address?: string | null;
    additional_clients?: ClientAdditionalRecord[] | null;
}

interface SellerPayload {
    id: number;
    name: string;
    email?: string;
}

interface FloorPayload {
    id: number;
    name: string;
    area: number | string;
    description?: string | null;
}

interface FloorGroupPayload {
    id: number;
    table_name: string;
    total_area: number | string;
    floors: FloorPayload[];
}

interface QuotedServicePayload {
    id: number;
    service_id: number;
    quote_floor_group_id?: number | null;
    subtotal: number | string;
    filled_variables?: Record<string, unknown>;
    service?: ServiceItem;
    floor_group?: {
        id: number;
        table_name: string;
    };
}

interface QuoteDetail {
    id: number;
    code: string;
    client_id: number;
    seller_id: number;
    status: 'draft' | 'formalized' | 'designated' | 'signed' | 'cancelled';
    total_amount: number | string;
    filled_parameters?: Record<string, unknown>;
    filled_settings?: Record<string, string>;
    created_at: string;
    client?: ClientPayload;
    seller?: SellerPayload;
    floor_groups: FloorGroupPayload[];
    quote_services: QuotedServicePayload[];
    initial_forms?: QuoteInitialFormSummary[];
}

interface Props {
    quote: QuoteDetail;
    parameters?: ParameterItem[];
    totalFormula?: string;
    clientParameterGroup?: string;
    serviceInfoParameterGroup?: string;
    quoteFooter?: QuoteFooterConfig;
}

const STATUS_CONFIG: Record<
    QuoteDetail['status'],
    { label: string; bg: string; text: string; border: string; icon: typeof Clock }
> = {
    draft: {
        label: 'Borrador',
        bg: 'bg-amber-50 dark:bg-amber-950/40',
        text: 'text-amber-700 dark:text-amber-300',
        border: 'border-amber-200 dark:border-amber-800',
        icon: Clock,
    },
    formalized: {
        label: 'Formalizado',
        bg: 'bg-sky-50 dark:bg-sky-950/40',
        text: 'text-sky-700 dark:text-sky-300',
        border: 'border-sky-200 dark:border-sky-800',
        icon: Building2,
    },
    designated: {
        label: 'Designado',
        bg: 'bg-indigo-50 dark:bg-indigo-950/40',
        text: 'text-indigo-700 dark:text-indigo-300',
        border: 'border-indigo-200 dark:border-indigo-800',
        icon: Building2,
    },
    signed: {
        label: 'Firmado',
        bg: 'bg-emerald-50 dark:bg-emerald-950/40',
        text: 'text-emerald-700 dark:text-emerald-300',
        border: 'border-emerald-200 dark:border-emerald-800',
        icon: CheckCircle2,
    },
    cancelled: {
        label: 'Anulado',
        bg: 'bg-rose-50 dark:bg-rose-950/40',
        text: 'text-rose-700 dark:text-rose-300',
        border: 'border-rose-200 dark:border-rose-800',
        icon: Clock,
    },
};

export default function QuoteShow({
    quote,
    parameters = [],
    totalFormula = 'services_subtotal',
    clientParameterGroup = '',
    serviceInfoParameterGroup = '',
    quoteFooter,
}: Props) {
    const [showBreakdown, setShowBreakdown] = useState(false);
    const [showPrintTotal, setShowPrintTotal] = useState(true);

    const statusCfg = STATUS_CONFIG[quote.status] || STATUS_CONFIG.draft;
    const StatusIcon = statusCfg.icon;

    // 1. Adaptar datos del cliente (principal + copropietarios) al formato del documento oficial
    const clientData: ClientData = {
        fullName: quote.client?.full_name || '',
        phone: quote.client?.phone || '',
        ci: quote.client?.ci || '',
        address: quote.client?.address || '',
        additionalClients: (quote.client?.additional_clients ?? []).map((extra) => ({
            fullName: extra.full_name ?? '',
            phone: extra.phone ?? '',
            ci: extra.ci ?? '',
        })),
    };

    // 2. Adaptar parámetros de diseño guardados en JSON
    const designParameters: DesignParameters = {};
    if (quote.filled_parameters) {
        Object.entries(quote.filled_parameters).forEach(([key, val]) => {
            designParameters[key] = val !== null && val !== undefined ? String(val) : '';
        });
    }

    // 3. Extraer servicios activos con sus fórmulas y variables cargadas desde BD
    const activeServices: ServiceItem[] = (quote.quote_services || [])
        .map((qs) => qs.service)
        .filter((s): s is ServiceItem => Boolean(s));

    // 4. Reconstruir el mapa de variables ingresadas por cada servicio
    const serviceVariables: Record<number, Record<string, string>> = {};
    (quote.quote_services || []).forEach((qs) => {
        const vars: Record<string, string> = {};
        if (qs.filled_variables) {
            Object.entries(qs.filled_variables).forEach(([key, val]) => {
                vars[key] = val !== null && val !== undefined ? String(val) : '';
            });
        }
        serviceVariables[qs.service_id] = vars;
    });

    // 5. Reconstruir tablas de plantas vinculando los servicios asociados a cada grupo
    const floorGroups: FloorGroupItem[] = (quote.floor_groups || []).map((fg) => {
        const assignedServiceIds = (quote.quote_services || [])
            .filter((qs) => Number(qs.quote_floor_group_id) === Number(fg.id))
            .map((qs) => qs.service_id);

        return {
            id: String(fg.id),
            table_name: fg.table_name,
            assigned_service_ids: assignedServiceIds,
            floors: (fg.floors || []).map((f) => ({
                id: String(f.id),
                name: f.name,
                description: f.description || '',
                area: f.area,
                isActive: true,
            })),
        };
    });

    const formattedQuoteDate = (() => {
        try {
            return new Date(quote.created_at).toLocaleDateString('es-BO', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
            });
        } catch {
            return quote.created_at;
        }
    })();

    const { auth, flash } = usePage<{
        auth?: { user?: { role?: string } };
        flash?: { success?: string; error?: string };
    }>().props;
    const isAdmin = auth?.user?.role === 'admin';
    const advisorName = quote.seller?.name || 'Asesor Bimetica';
    const canEditQuote =
        quote.status === 'draft' && (quote.initial_forms?.length ?? 0) === 0;
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [cancelOpen, setCancelOpen] = useState(false);
    const [statusUpdating, setStatusUpdating] = useState(false);

    const handleConfirmDelete = () => {
        if (!canEditQuote || deleting) return;
        router.delete(quotesRoute.destroy.url({ quote: quote.id }), {
            onStart: () => setDeleting(true),
            onFinish: () => {
                setDeleting(false);
                setDeleteOpen(false);
            },
        });
    };

    const handleConfirmCancel = () => {
        if (quote.status === 'cancelled' || statusUpdating) return;
        router.patch(
            quotesRoute.cancel.url({ quote: quote.id }),
            {},
            {
                preserveScroll: true,
                onStart: () => setStatusUpdating(true),
                onFinish: () => {
                    setStatusUpdating(false);
                    setCancelOpen(false);
                },
            }
        );
    };

    const handleReactivate = () => {
        if (quote.status !== 'cancelled' || !isAdmin || statusUpdating) return;
        router.patch(
            quotesRoute.reactivate.url({ quote: quote.id }),
            {},
            {
                preserveScroll: true,
                onStart: () => setStatusUpdating(true),
                onFinish: () => setStatusUpdating(false),
            }
        );
    };

    return (
        <>
            <Head title={`Cotización ${quote.code} — BIMETICA`} />

            <div className="flex flex-1 flex-col gap-5 p-4 md:p-6 transition-colors duration-200 print:p-0 print:gap-0">
                {/* MENSAJES FLASH DE RETORNO */}
                {flash?.success && (
                    <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 shadow-2xs print:hidden">
                        <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>{flash.success}</span>
                    </div>
                )}
                {flash?.error && (
                    <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300 shadow-2xs print:hidden">
                        <AlertCircle className="size-4 shrink-0 text-red-600 dark:text-red-400" />
                        <span>{flash.error}</span>
                    </div>
                )}
                {/* BARRA DE ACCIONES SUPERIOR (SIN MOTOR DE CÁLCULO — OCULTA AL IMPRIMIR) */}
                <div className="w-full flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
                    <div className="flex items-center gap-2.5">
                        <Link
                            href={quotesRoute.index()}
                            className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors shadow-2xs"
                            title="Volver al listado de cotizaciones"
                        >
                            <ArrowLeft className="size-4" />
                        </Link>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-lg font-bold tracking-tight text-foreground font-mono">
                                    {quote.code}
                                </h1>
                                <span
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${statusCfg.bg} ${statusCfg.text} ${statusCfg.border}`}
                                >
                                    <StatusIcon className="size-3" />
                                    {statusCfg.label}
                                </span>
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                                Asesor: {advisorName} · Fecha: {formattedQuoteDate}
                            </p>
                        </div>
                    </div>

                    {/* Botones de Acción: Editar (si es borrador sin FI), Desglosar, Compartir por WhatsApp e Imprimir */}
                    <div className="flex flex-wrap items-center gap-2">
                        {canEditQuote && (
                            <>
                                <Link
                                    href={quotesRoute.edit({ quote: quote.id })}
                                    className="h-9 px-3 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:hover:bg-amber-950/60 dark:text-amber-200 font-semibold text-xs inline-flex items-center gap-1.5 transition-colors shadow-2xs"
                                    title="Editar cotización en borrador"
                                >
                                    <Pencil className="size-3.5" />
                                    <span>Editar</span>
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => setDeleteOpen(true)}
                                    disabled={deleting}
                                    className="h-9 px-3 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70 font-semibold text-xs inline-flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
                                    title="Eliminar cotización en borrador"
                                >
                                    <Trash2 className="size-3.5" />
                                    <span>Eliminar</span>
                                </button>
                            </>
                        )}

                        {quote.status !== 'cancelled' && (
                            <QuoteClientsModal
                                quoteId={quote.id}
                                quoteCode={quote.code}
                                client={quote.client}
                            />
                        )}

                        {quote.status !== 'cancelled' ? (
                            <button
                                type="button"
                                onClick={() => setCancelOpen(true)}
                                disabled={statusUpdating}
                                className="h-9 px-3 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70 font-semibold text-xs inline-flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
                                title="Anular / Cancelar cotización por desistimiento"
                            >
                                <Ban className="size-3.5" />
                                <span>Anular</span>
                            </button>
                        ) : (
                            isAdmin && (
                                <button
                                    type="button"
                                    onClick={handleReactivate}
                                    disabled={statusUpdating}
                                    className="h-9 px-3 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold text-xs inline-flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
                                    title="Reactivar cotización a su estado correspondiente"
                                >
                                    <RotateCcw className="size-3.5" />
                                    <span>{statusUpdating ? 'Reactivando...' : 'Reactivar'}</span>
                                </button>
                            )
                        )}

                        <button
                            type="button"
                            onClick={() => setShowBreakdown((prev) => !prev)}
                            className="h-9 px-3 rounded-lg border border-border bg-card hover:bg-muted text-foreground font-semibold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                            title={showBreakdown ? 'Ocultar desglose de la propuesta' : 'Desglosar propuesta'}
                        >
                            {showBreakdown ? (
                                <>
                                    <EyeOff className="size-3.5 text-muted-foreground" />
                                    <span>Ocultar desglose</span>
                                </>
                            ) : (
                                <>
                                    <Eye className="size-3.5 text-primary" />
                                    <span>Desglosar propuesta</span>
                                </>
                            )}
                        </button>

                        <QuoteShareWhatsappButton
                            quoteCode={quote.code}
                            clientData={clientData}
                            activeServices={activeServices}
                            serviceVariables={serviceVariables}
                            designParameters={designParameters}
                            availableParameters={parameters}
                            advisorName={advisorName}
                            totalFormula={totalFormula}
                            clientParameterGroup={clientParameterGroup}
                            className="sm:w-auto px-3.5 h-9"
                        />

                        <button
                            type="button"
                            onClick={() => window.print()}
                            className="bg-[#00253d] hover:bg-[#003e65] text-white font-bold h-9 px-3.5 text-xs rounded-lg shadow-sm inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                            title="Imprimir cotización o guardar como PDF"
                        >
                            <Printer className="size-4 text-secondary" />
                            <span>Imprimir / PDF</span>
                        </button>

                        <QuoteInitialFormsMenu
                            quoteId={quote.id}
                            quoteStatus={quote.status}
                            initialForms={quote.initial_forms}
                            quoteServices={quote.quote_services}
                            variant="button"
                        />

                        <QuoteDesignationsMenu
                            quoteId={quote.id}
                            quoteStatus={quote.status}
                            initialForms={quote.initial_forms}
                            quoteServices={quote.quote_services}
                            variant="button"
                        />

                        <QuoteContractsMenu
                            quoteId={quote.id}
                            quoteStatus={quote.status}
                            initialForms={quote.initial_forms}
                            quoteServices={quote.quote_services}
                            variant="button"
                        />
                    </div>
                </div>

                <div className="flex justify-end -mt-3 print:hidden">
                    <label
                        className="text-[11px] text-muted-foreground/70 hover:text-foreground/60 inline-flex items-center gap-1.5 transition-colors cursor-pointer font-medium py-0.5 border-b border-dotted border-muted-foreground/40 select-none"
                        title="Mostrar u ocultar el recuadro de Monto Total en pantalla e impresión"
                    >
                        <input
                            type="checkbox"
                            checked={showPrintTotal}
                            onChange={(e) => setShowPrintTotal(e.target.checked)}
                            className="size-3 rounded accent-primary cursor-pointer"
                        />
                        <span>Monto Total</span>
                    </label>
                </div>

                {/* HOJA OFICIAL BIMETICA (ANCHO COMPLETO EN PANTALLA Y FORMATO CARTA EN IMPRESIÓN) */}
                <div className="w-full bg-white rounded-xl border border-border shadow-sm overflow-hidden text-black print:overflow-visible print:border-none print:shadow-none print:rounded-none">
                    <QuotePrintSheet
                        quoteCode={quote.code}
                        clientData={clientData}
                        floorGroups={floorGroups}
                        activeServices={activeServices}
                        serviceVariables={serviceVariables}
                        designParameters={designParameters}
                        availableParameters={parameters}
                        advisorName={advisorName}
                        quoteDate={formattedQuoteDate}
                        savedTotalAmount={Number(quote.total_amount)}
                        totalFormula={totalFormula}
                        clientParameterGroup={clientParameterGroup}
                        serviceInfoParameterGroup={serviceInfoParameterGroup}
                        showTotalAmount={showPrintTotal}
                        quoteFooter={quoteFooter}
                        beforeFooterSlot={
                            showBreakdown ? (
                                <div className="my-4 print:hidden">
                                    <QuoteFinancialPanel
                                        activeServices={activeServices}
                                        serviceVariables={serviceVariables}
                                        designParameters={designParameters}
                                        availableParameters={parameters}
                                        totalFormula={totalFormula}
                                        onClose={() => setShowBreakdown(false)}
                                    />
                                </div>
                            ) : undefined
                        }
                    />
                </div>
            </div>

            {canEditQuote && (
                <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle>Eliminar Cotización</DialogTitle>
                            <DialogDescription>
                                ¿Estás seguro de que deseas eliminar la cotización{' '}
                                <strong>{quote.code}</strong>? Se eliminarán sus pisos y servicios
                                cotizados y esta acción no se puede deshacer.
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter className="gap-2 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                disabled={deleting}
                                onClick={() => setDeleteOpen(false)}
                            >
                                Cancelar
                            </Button>
                            <Button
                                type="button"
                                variant="destructive"
                                disabled={deleting}
                                onClick={handleConfirmDelete}
                            >
                                {deleting ? 'Eliminando...' : 'Eliminar Cotización'}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}

            {quote.status !== 'cancelled' && (
                <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle>Anular Cotización</DialogTitle>
                            <DialogDescription>
                                ¿Confirmas que deseas marcar la cotización{' '}
                                <strong>{quote.code}</strong> como <strong>Anulada</strong>? Se
                                bloqueará la edición de sus documentos, pero se conservará todo su
                                historial (y un Administrador podrá reactivarla si el cliente
                                reaparece).
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter className="gap-2 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                disabled={statusUpdating}
                                onClick={() => setCancelOpen(false)}
                            >
                                Volver
                            </Button>
                            <Button
                                type="button"
                                variant="destructive"
                                disabled={statusUpdating}
                                onClick={handleConfirmCancel}
                            >
                                {statusUpdating ? 'Anulando...' : 'Sí, Anular Cotización'}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </>
    );
}

QuoteShow.layout = {
    breadcrumbs: [
        {
            title: 'Cotizaciones',
            href: quotesRoute.index(),
        },
    ],
};
