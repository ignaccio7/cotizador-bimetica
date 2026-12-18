import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowLeft,
    CheckCircle2,
    ClipboardCheck,
    Plus,
    Printer,
    Save,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { InitialFormPrintSheet } from '@/components/initial-forms/initial-form-print-sheet';
import { InitialFormSheet } from '@/components/initial-forms/initial-form-sheet';
import { InitialFormSidebar } from '@/components/initial-forms/initial-form-sidebar';
import { QuoteDesignationsMenu } from '@/components/quotes/quote-designations-menu';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    buildServiceBlocks,
    type InitialFormPageProps,
    type ServiceFormEntry,
} from '@/lib/initial-forms';
import type { ServiceItem } from '@/lib/quote-services';
import quotesRoute from '@/routes/quotes';

function formatShortDate(isoDate?: string | null): string {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
    return isoDate.split('-').reverse().join('/');
}

export default function InitialFormShow(props: InitialFormPageProps) {
    const editorKey = `${props.quote.id}-${props.isCreatingNew ? 'new' : (props.activeInitialForm?.id ?? 'none')}`;

    return (
        <>
            <Head title={`Formulario Inicial — ${props.quote.code} — BIMETICA`} />
            <InitialFormEditor key={editorKey} {...props} />
        </>
    );
}

function InitialFormEditor({
    quote,
    initialForms = [],
    activeInitialForm = null,
    isCreatingNew,
    closedServiceIds = [],
    pendingServiceIds = [],
    suggestedServiceCodes = {},
    parameters = [],
    clientParameterGroup = '',
    serviceInfoParameterGroup = '',
    fieldOptions,
}: InitialFormPageProps) {
    const { props } = usePage<{
        flash?: { success?: string; error?: string };
        errors?: Record<string, string>;
    }>();
    const flash = props.flash;
    const errors = props.errors || {};

    const isEditing = !isCreatingNew && Boolean(activeInitialForm);
    const isLocked = quote.status === 'cancelled';
    const canDeleteForm =
        isEditing && !isLocked && (activeInitialForm?.designations?.length ?? 0) === 0;
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const handleConfirmDelete = () => {
        if (!activeInitialForm || !canDeleteForm || deleting) return;
        router.delete(
            quotesRoute.initialForms.destroy.url({
                quote: quote.id,
                initialForm: activeInitialForm.id,
            }),
            {
                onStart: () => setDeleting(true),
                onFinish: () => {
                    setDeleting(false);
                    setDeleteOpen(false);
                },
            }
        );
    };

    const eligibleServices: ServiceItem[] = (quote.quote_services || [])
        .map((qs) => qs.service)
        .filter((s): s is ServiceItem => s !== undefined && !closedServiceIds.includes(s.id));
    const eligibleServiceIds = eligibleServices.map((s) => s.id);
    const lockedServiceIds = (activeInitialForm?.services ?? [])
        .filter((row) => Boolean(row.designation_service))
        .map((row) => Number(row.service_id));
    const contractedServiceIds = (activeInitialForm?.services ?? [])
        .filter((row) => Boolean(row.designation_service?.contract_service))
        .map((row) => Number(row.service_id));

    const designParameters: Record<string, string> = {};
    Object.entries(quote.filled_parameters || {}).forEach(([k, val]) => {
        designParameters[k] = val !== null && val !== undefined ? String(val) : '';
    });

    const clientLocationLabel = clientParameterGroup
        ? designParameters[`${clientParameterGroup}_label`] || designParameters[clientParameterGroup] || ''
        : '';

    const quoteServicesSum = (quote.quote_services || []).reduce(
        (sum, qs) => sum + (Number(qs.subtotal) || 0),
        0
    );
    const defaultQuoteDiscount =
        quoteServicesSum > 0 && Number(quote.total_amount) < quoteServicesSum
            ? Math.round((1 - Number(quote.total_amount) / quoteServicesSum) * 100)
            : 0;
    const defaultQuoteDiscountStr = String(defaultQuoteDiscount);
    const defaultInvoiceType = fieldOptions.invoiceTypes[0] ?? 'FACTURA';
    const serviceInfoNames = serviceInfoParameterGroup
        ? parameters.filter((p) => p.group === serviceInfoParameterGroup).map((p) => p.name)
        : [];
    const defaultPaymentMethod = serviceInfoNames[0] ?? '';

    const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>(() => {
        if (isEditing && activeInitialForm?.services && activeInitialForm.services.length > 0) {
            return activeInitialForm.services
                .map((s) => Number(s.service_id))
                .filter((id) => eligibleServiceIds.includes(id));
        }
        return pendingServiceIds.filter((id) => eligibleServiceIds.includes(id));
    });

    const [serviceEntries, setServiceEntries] = useState<Record<number, ServiceFormEntry>>(() => {
        const savedByServiceId = new Map(
            (activeInitialForm?.services ?? []).map((row) => [Number(row.service_id), row])
        );
        const map: Record<number, ServiceFormEntry> = {};

        (quote.quote_services || []).forEach((qs) => {
            const saved = savedByServiceId.get(Number(qs.service_id));
            if (saved) {
                map[qs.service_id] = {
                    serviceCode: saved.service_code,
                    discountApplied: String(Math.round(Number(saved.discount_applied) || 0)),
                    paymentMethod: saved.payment_method,
                    invoiceType: saved.invoice_type,
                };
            } else {
                map[qs.service_id] = {
                    serviceCode: suggestedServiceCodes[String(qs.service_id)] ?? '',
                    discountApplied: defaultQuoteDiscountStr,
                    paymentMethod: defaultPaymentMethod,
                    invoiceType: defaultInvoiceType,
                };
            }
        });

        return map;
    });

    const [values, setValues] = useState({
        clientCi: quote.client?.ci ?? '',
        projectAddress: activeInitialForm?.project_address ?? quote.client?.address ?? '',
        advertisingChannel:
            activeInitialForm?.extra_data?.advertising_channel ?? fieldOptions.advertisingChannels[0] ?? '',
        attentionType:
            activeInitialForm?.extra_data?.attention_type ?? fieldOptions.attentionTypes[0] ?? '',
        formDate:
            activeInitialForm?.form_date ?? new Date().toLocaleDateString('en-CA'),
        projectCondition:
            activeInitialForm?.extra_data?.project_condition ?? fieldOptions.projectConditions[0] ?? '',
    });
    const [additionalClientCis, setAdditionalClientCis] = useState<string[]>(() =>
        (quote.client?.additional_clients ?? []).map((extra) => extra.ci ?? '')
    );
    const [processing, setProcessing] = useState(false);

    const selectedServiceBlocks = buildServiceBlocks(
        quote,
        selectedServiceIds,
        serviceEntries,
        designParameters,
        parameters,
        defaultInvoiceType
    );

    const realAmount =
        Math.round(selectedServiceBlocks.reduce((sum, b) => sum + b.serviceReal, 0) * 100) / 100;
    const totalAgreedAmount = selectedServiceBlocks.reduce((sum, b) => sum + b.serviceAgreed, 0);
    const discountApplied =
        realAmount > 0 && totalAgreedAmount < realAmount
            ? Math.round((1 - totalAgreedAmount / realAmount) * 10000) / 100
            : 0;

    const handleFieldChange = (field: keyof typeof values, value: string) => {
        setValues((prev) => ({ ...prev, [field]: value }));
    };

    const handleChangeAdditionalClientCi = (index: number, value: string) => {
        setAdditionalClientCis((prev) => prev.map((ci, idx) => (idx === index ? value : ci)));
    };

    const handleToggleService = (serviceId: number) => {
        if (
            isLocked ||
            closedServiceIds.includes(serviceId) ||
            lockedServiceIds.includes(serviceId)
        ) {
            return;
        }
        setSelectedServiceIds((prev) =>
            prev.includes(serviceId) ? prev.filter((id) => id !== serviceId) : [...prev, serviceId]
        );
    };

    const handleChangeServiceEntry = (
        serviceId: number,
        field: keyof ServiceFormEntry,
        value: string
    ) => {
        setServiceEntries((prev) => ({
            ...prev,
            [serviceId]: {
                ...prev[serviceId],
                [field]: value,
            },
        }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isLocked || processing) return;

        const payload = {
            services: selectedServiceBlocks.map((block) => ({
                service_id: block.qs.service_id,
                service_code: block.serviceCode.trim(),
                discount_applied: block.serviceDiscount,
                payment_method: block.paymentMethod.trim(),
                invoice_type: block.invoiceType,
            })),
            client_ci: values.clientCi,
            additional_client_cis: additionalClientCis,
            project_address: values.projectAddress,
            advertising_channel: values.advertisingChannel,
            attention_type: values.attentionType,
            form_date: values.formDate,
            project_condition: values.projectCondition,
        };

        setProcessing(true);
        const options = { preserveScroll: true, onFinish: () => setProcessing(false) };
        if (isEditing && activeInitialForm) {
            router.put(
                quotesRoute.initialForms.update.url({
                    quote: quote.id,
                    initialForm: activeInitialForm.id,
                }),
                payload,
                options
            );
        } else {
            router.post(quotesRoute.initialForms.store.url({ quote: quote.id }), payload, options);
        }
    };

    const validationErrors = Object.values(errors).filter(Boolean);

    return (
        <form
            onSubmit={handleSubmit}
            className="flex flex-1 flex-col gap-5 p-4 md:p-6 transition-colors duration-200 print:p-0 print:gap-0"
        >
            <div className="w-full flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
                <div className="flex items-center gap-2.5">
                    <Link
                        href={quotesRoute.show({ quote: quote.id })}
                        className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors shadow-2xs"
                        title="Volver a la cotización"
                    >
                        <ArrowLeft className="size-4" />
                    </Link>
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <h1 className="text-lg font-bold tracking-tight text-foreground">
                                Formulario Inicial
                            </h1>
                            <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                                    isLocked
                                        ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
                                        : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                                }`}
                            >
                                {isLocked ? 'Anulado' : 'Activo'}
                            </span>
                            {isEditing && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300">
                                    <ClipboardCheck className="size-3" />
                                    Registrado
                                </span>
                            )}
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                            Cotización origen: <span className="font-mono font-semibold">{quote.code}</span> · Ejecutivo:{' '}
                            {quote.seller?.name || 'Asesor Bimetica'}
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => window.print()}
                        className="bg-[#00253d] hover:bg-[#003e65] text-white font-bold h-9 px-3.5 text-xs rounded-lg shadow-sm inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        title="Imprimir Formulario Inicial o guardar como PDF"
                    >
                        <Printer className="size-4 text-secondary" />
                        <span>Imprimir / PDF</span>
                    </button>

                    {isEditing && activeInitialForm && (
                        <QuoteDesignationsMenu
                            quoteId={quote.id}
                            quoteStatus={quote.status}
                            initialForms={initialForms}
                            quoteServices={quote.quote_services}
                            currentInitialFormId={activeInitialForm.id}
                            variant="button"
                        />
                    )}

                    {canDeleteForm && (
                        <button
                            type="button"
                            onClick={() => setDeleteOpen(true)}
                            disabled={deleting}
                            className="border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70 font-bold h-9 px-3.5 text-xs rounded-lg shadow-2xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                            title="Eliminar este Formulario Inicial"
                        >
                            <Trash2 className="size-4" />
                            <span>Eliminar</span>
                        </button>
                    )}

                    {!isLocked && (
                        <button
                            type="submit"
                            disabled={processing || selectedServiceIds.length === 0}
                            className="bg-primary hover:bg-primary/90 disabled:opacity-50 text-primary-foreground font-bold h-9 px-4 text-xs rounded-lg shadow-sm inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                            <Save className="size-4 text-secondary" />
                            <span>
                                {processing
                                    ? 'Guardando...'
                                    : isEditing
                                      ? 'Actualizar Formulario Inicial'
                                      : 'Guardar Formulario Inicial'}
                            </span>
                        </button>
                    )}
                </div>
            </div>

            {initialForms.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border/70 bg-muted/30 p-2 print:hidden">
                    {initialForms.map((form, idx) => {
                        const isActiveTab = !isCreatingNew && activeInitialForm?.id === form.id;
                        const codes = (form.services ?? []).map((s) => s.service_code).filter(Boolean);
                        const dateLabel = formatShortDate(form.form_date);

                        return (
                            <Link
                                key={form.id}
                                href={quotesRoute.initialForms.show({
                                    quote: quote.id,
                                    initialForm: form.id,
                                })}
                                className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                                    isActiveTab
                                        ? 'bg-primary text-primary-foreground shadow-2xs'
                                        : 'bg-card text-foreground border border-border hover:border-primary/40'
                                }`}
                            >
                                <span>Formulario #{idx + 1}</span>
                                {dateLabel && (
                                    <span
                                        className={`font-mono text-[10px] ${
                                            isActiveTab ? 'text-primary-foreground/85' : 'text-muted-foreground'
                                        }`}
                                    >
                                        · {dateLabel}
                                    </span>
                                )}
                                {codes.length > 0 && (
                                    <span
                                        className={`font-mono text-[10px] ${
                                            isActiveTab ? 'text-primary-foreground/85' : 'text-muted-foreground'
                                        }`}
                                    >
                                        ({codes.join(', ')})
                                    </span>
                                )}
                            </Link>
                        );
                    })}

                    {pendingServiceIds.length > 0 && quote.status !== 'cancelled' && (
                        <Link
                            href={quotesRoute.initialForms.create({ quote: quote.id })}
                            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                                isCreatingNew
                                    ? 'bg-secondary text-secondary-foreground shadow-2xs'
                                    : 'border border-dashed border-primary/50 text-primary hover:bg-primary/10'
                            }`}
                        >
                            <Plus className="size-3.5" />
                            <span>Nuevo Formulario Inicial ({pendingServiceIds.length} pend.)</span>
                        </Link>
                    )}
                </div>
            )}

            {flash?.success && (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300 print:hidden">
                    <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>{flash.success}</span>
                </div>
            )}
            {flash?.error && (
                <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-800 dark:border-red-800 dark:bg-red-950/30 dark:text-red-300 print:hidden">
                    <AlertCircle className="size-4 shrink-0 text-red-600 dark:text-red-400" />
                    <span>{flash.error}</span>
                </div>
            )}
            {validationErrors.length > 0 && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 dark:border-red-800 dark:bg-red-950/30 dark:text-red-300 print:hidden space-y-1">
                    <div className="font-bold flex items-center gap-1.5">
                        <AlertCircle className="size-4 shrink-0" />
                        <span>Revisa los campos obligatorios antes de guardar:</span>
                    </div>
                    <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                        {validationErrors.map((msg, idx) => (
                            <li key={idx}>{msg}</li>
                        ))}
                    </ul>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start w-full print:hidden">
                <InitialFormSheet
                    quote={quote}
                    clientLocationLabel={clientLocationLabel}
                    selectedServiceBlocks={selectedServiceBlocks}
                    contractedServiceIds={contractedServiceIds}
                    isLocked={isLocked}
                    fieldOptions={fieldOptions}
                    serviceInfoNames={serviceInfoNames}
                    values={values}
                    additionalClientCis={additionalClientCis}
                    onChangeField={handleFieldChange}
                    onChangeAdditionalClientCi={handleChangeAdditionalClientCi}
                    onChangeServiceEntry={handleChangeServiceEntry}
                />

                <InitialFormSidebar
                    eligibleServices={eligibleServices}
                    selectedServiceIds={selectedServiceIds}
                    lockedServiceIds={lockedServiceIds}
                    selectedServiceBlocks={selectedServiceBlocks}
                    parameters={parameters}
                    serviceInfoParameterGroup={serviceInfoParameterGroup}
                    realAmount={realAmount}
                    discountApplied={discountApplied}
                    totalAgreedAmount={totalAgreedAmount}
                    isLocked={isLocked}
                    errorMessage={errors.services}
                    onToggleService={handleToggleService}
                    onSelectAllServices={() => setSelectedServiceIds(eligibleServiceIds)}
                />
            </div>

            {/* Hoja corporativa dedicada a impresión / PDF con membrete y ajuste multipágina */}
            <div className="hidden print:block">
                <InitialFormPrintSheet
                    quote={quote}
                    clientLocationLabel={clientLocationLabel}
                    selectedServiceBlocks={selectedServiceBlocks}
                    values={values}
                    additionalClientCis={additionalClientCis}
                />
            </div>

            {canDeleteForm && (
                <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle>Eliminar Formulario Inicial</DialogTitle>
                            <DialogDescription>
                                ¿Estás seguro de que deseas eliminar este Formulario Inicial de la
                                cotización <strong>{quote.code}</strong>? Los servicios incluidos
                                volverán a quedar disponibles y esta acción no se puede deshacer.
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
                                {deleting ? 'Eliminando...' : 'Eliminar Formulario'}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </form>
    );
}

InitialFormShow.layout = {
    breadcrumbs: [
        { title: 'Cotizaciones', href: quotesRoute.index() },
        { title: 'Formulario Inicial', href: '#' },
    ],
};
