import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowLeft,
    CheckCircle2,
    ClipboardCheck,
    Printer,
    Save,
} from 'lucide-react';
import { useState } from 'react';
import { InitialFormSheet } from '@/components/initial-forms/initial-form-sheet';
import { InitialFormSidebar } from '@/components/initial-forms/initial-form-sidebar';
import {
    buildServiceBlocks,
    computeSuggestedAgreed,
    getTodayIsoDate,
    mapDesignParameters,
    resolveClientLocationLabel,
    type InitialFormPageProps,
    type QuotePayload,
} from '@/lib/initial-forms';
import { evaluateServiceInfoOptions, type ServiceItem } from '@/lib/quote-services';
import quotesRoute from '@/routes/quotes';

const STATUS_BADGE: Record<QuotePayload['status'], { label: string; className: string }> = {
    draft: {
        label: 'Borrador',
        className: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
    },
    formalized: {
        label: 'Formalizado',
        className: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800',
    },
    signed: {
        label: 'Firmado',
        className: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
    },
    cancelled: {
        label: 'Anulado',
        className: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
    },
};

export default function InitialFormShow({
    quote,
    initialForm = null,
    parameters = [],
    totalFormula = 'services_subtotal',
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

    const isEditing = Boolean(initialForm);
    const isLocked = quote.status === 'cancelled' || quote.status === 'signed';
    const statusCfg = STATUS_BADGE[quote.status] || STATUS_BADGE.draft;

    const quotedServicesCatalog: ServiceItem[] = (quote.quote_services || [])
        .map((qs) => qs.service)
        .filter((s): s is ServiceItem => Boolean(s));
    const quotedServiceIdsAll = quotedServicesCatalog.map((s) => s.id);
    const designParameters = mapDesignParameters(quote.filled_parameters);
    const clientLocationLabel = resolveClientLocationLabel(
        clientParameterGroup,
        designParameters,
        parameters
    );

    const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>(() => {
        const saved = initialForm?.extra_data?.selected_service_ids;
        if (Array.isArray(saved) && saved.length > 0) {
            return saved.map(Number).filter((id) => quotedServiceIdsAll.includes(id));
        }
        return quotedServiceIdsAll;
    });

    const [serviceAgreedAmounts, setServiceAgreedAmounts] = useState<Record<number, string>>(() => {
        const map: Record<number, string> = {};
        const savedMap = initialForm?.extra_data?.service_agreed_amounts;
        (quote.quote_services || []).forEach((qs) => {
            const savedVal = savedMap?.[String(qs.service_id)];
            map[qs.service_id] =
                savedVal !== undefined && savedVal !== null && savedVal !== ''
                    ? String(Number(savedVal) || 0)
                    : String(
                          computeSuggestedAgreed(
                              Number(qs.subtotal) || 0,
                              totalFormula,
                              designParameters,
                              parameters
                          )
                      );
        });
        return map;
    });

    const [values, setValues] = useState({
        clientCi: quote.client?.ci ?? '',
        projectAddress: initialForm?.project_address ?? quote.client?.address ?? '',
        advertisingChannel:
            initialForm?.extra_data?.advertising_channel ?? fieldOptions.advertisingChannels[0] ?? '',
        attentionType:
            initialForm?.extra_data?.attention_type ?? fieldOptions.attentionTypes[0] ?? '',
        contractDate: initialForm?.extra_data?.contract_date ?? getTodayIsoDate(),
        projectCondition:
            initialForm?.extra_data?.project_condition ?? fieldOptions.projectConditions[0] ?? '',
        paymentMethod: initialForm?.payment_method ?? '',
        invoiceType: initialForm?.extra_data?.invoice_type ?? fieldOptions.invoiceTypes[0] ?? '',
    });
    const [processing, setProcessing] = useState(false);

    const selectedServiceBlocks = buildServiceBlocks(
        quote,
        selectedServiceIds,
        serviceAgreedAmounts,
        designParameters,
        parameters
    );

    const realAmount =
        Math.round(selectedServiceBlocks.reduce((sum, b) => sum + b.serviceReal, 0) * 100) / 100;
    const totalAgreedAmount =
        Math.round(selectedServiceBlocks.reduce((sum, b) => sum + b.serviceAgreed, 0) * 100) / 100;
    const discountApplied =
        realAmount > 0 && totalAgreedAmount < realAmount
            ? Math.round((1 - totalAgreedAmount / realAmount) * 10000) / 100
            : 0;

    // Resumen informativo de la columna configurada en la cotización (si existe, ej. Al contado / 2 pagos)
    const serviceInfoParams = serviceInfoParameterGroup
        ? parameters.filter((p) => p.group === serviceInfoParameterGroup)
        : [];
    const serviceInfoSummary = (() => {
        if (!serviceInfoParameterGroup || serviceInfoParams.length === 0 || selectedServiceBlocks.length === 0) {
            return null;
        }
        const totalsByOptionId = new Map<number, number>();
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

        return {
            label: serviceInfoParams[0].group_label || serviceInfoParameterGroup,
            options: serviceInfoParams.map((opt) => ({
                id: opt.id,
                name: opt.name,
                description: opt.description,
                totalAmount: totalsByOptionId.has(opt.id)
                    ? Math.round((totalsByOptionId.get(opt.id) ?? 0) * 100) / 100
                    : null,
            })),
        };
    })();

    const handleFieldChange = (field: keyof typeof values, value: string) => {
        setValues((prev) => ({ ...prev, [field]: value }));
    };

    const handleToggleService = (serviceId: number) => {
        if (isLocked) return;
        setSelectedServiceIds((prev) =>
            prev.includes(serviceId) ? prev.filter((id) => id !== serviceId) : [...prev, serviceId]
        );
    };

    const handleResetAgreed = () => {
        const nextMap: Record<number, string> = {};
        (quote.quote_services || []).forEach((qs) => {
            nextMap[qs.service_id] = String(
                computeSuggestedAgreed(
                    Number(qs.subtotal) || 0,
                    totalFormula,
                    designParameters,
                    parameters
                )
            );
        });
        setServiceAgreedAmounts(nextMap);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isLocked || processing) return;

        const agreedMapPayload: Record<string, number> = {};
        selectedServiceBlocks.forEach(({ qs, serviceAgreed }) => {
            agreedMapPayload[String(qs.service_id)] = serviceAgreed;
        });

        const payload = {
            selected_service_ids: selectedServiceIds,
            service_agreed_amounts: agreedMapPayload,
            client_ci: values.clientCi,
            project_address: values.projectAddress,
            payment_method: values.paymentMethod,
            agreed_amount: totalAgreedAmount,
            advertising_channel: values.advertisingChannel,
            attention_type: values.attentionType,
            contract_date: values.contractDate,
            project_condition: values.projectCondition,
            invoice_type: values.invoiceType,
        };

        setProcessing(true);
        const options = { preserveScroll: true, onFinish: () => setProcessing(false) };
        if (isEditing) {
            router.put(quotesRoute.initialForm.update.url({ quote: quote.id }), payload, options);
        } else {
            router.post(quotesRoute.initialForm.store.url({ quote: quote.id }), payload, options);
        }
    };

    const displayCode = quote.client?.code || quote.code;
    const validationErrors = Object.values(errors).filter(Boolean);

    return (
        <>
            <Head title={`Formulario Inicial ${displayCode} — BIMETICA`} />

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
                                    Formulario Inicial —{' '}
                                    <span className="font-mono text-primary">{displayCode}</span>
                                </h1>
                                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${statusCfg.className}`}>
                                    {statusCfg.label}
                                </span>
                                {isEditing && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                                        <ClipboardCheck className="size-3" />
                                        Registrado
                                    </span>
                                )}
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                                Cotización origen: <span className="font-mono font-semibold">{quote.code}</span> · Ejecutivo: {quote.seller?.name || 'Asesor Bimetica'}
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

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start w-full print:block">
                    <InitialFormSheet
                        quote={quote}
                        displayCode={displayCode}
                        clientLocationLabel={clientLocationLabel}
                        selectedServiceBlocks={selectedServiceBlocks}
                        realAmount={realAmount}
                        totalAgreedAmount={totalAgreedAmount}
                        discountApplied={discountApplied}
                        isLocked={isLocked}
                        fieldOptions={fieldOptions}
                        serviceInfoNames={serviceInfoParams.map((p) => p.name)}
                        values={values}
                        onChangeField={handleFieldChange}
                        onChangeServiceAgreed={(serviceId, val) =>
                            setServiceAgreedAmounts((prev) => ({ ...prev, [serviceId]: val }))
                        }
                    />

                    <InitialFormSidebar
                        quotedServicesCatalog={quotedServicesCatalog}
                        selectedServiceIds={selectedServiceIds}
                        realAmount={realAmount}
                        discountApplied={discountApplied}
                        totalAgreedAmount={totalAgreedAmount}
                        isLocked={isLocked}
                        errorMessage={errors.selected_service_ids}
                        serviceInfoSummary={serviceInfoSummary}
                        onToggleService={handleToggleService}
                        onSelectAllServices={() => setSelectedServiceIds(quotedServiceIdsAll)}
                        onResetAgreed={handleResetAgreed}
                    />
                </div>
            </form>
        </>
    );
}

InitialFormShow.layout = {
    breadcrumbs: [
        { title: 'Cotizaciones', href: quotesRoute.index() },
        { title: 'Formulario Inicial', href: '#' },
    ],
};
