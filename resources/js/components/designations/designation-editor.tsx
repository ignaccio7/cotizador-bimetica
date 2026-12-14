import { Link, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowLeft,
    CheckCircle2,
    ClipboardCheck,
    Plus,
    Printer,
    Save,
} from 'lucide-react';
import { useState } from 'react';
import { DesignationSheet } from '@/components/designations/designation-sheet';
import { DesignationSidebar } from '@/components/designations/designation-sidebar';
import { QuoteContractsMenu } from '@/components/quotes/quote-contracts-menu';
import {
    buildDesignationBlocks,
    type DesignationPageProps,
} from '@/lib/designations';
import type { QuotePayload } from '@/lib/initial-forms';
import type { ServiceItem } from '@/lib/quote-services';
import quotesRoute from '@/routes/quotes';

interface DesignationEditorProps extends DesignationPageProps {
    mode: 'create' | 'edit';
}

const STATUS_BADGE: Record<QuotePayload['status'], { label: string; className: string }> = {
    draft: {
        label: 'Borrador',
        className:
            'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
    },
    formalized: {
        label: 'Formalizado',
        className:
            'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800',
    },
    designated: {
        label: 'Designado',
        className:
            'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800',
    },
    signed: {
        label: 'Firmado',
        className:
            'bg-emerald-50 text-emerald-700 border-emerald-200 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300',
    },
    cancelled: {
        label: 'Anulado',
        className:
            'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
    },
};

/**
 * Editor compartido de Hoja de Designación de Proyectista.
 * Opera en modo creación (POST) o edición (PUT) según la ruta activa.
 */
export function DesignationEditor({
    mode,
    quote,
    sourceInitialForm,
    activeDesignation = null,
    eligibleServiceIds = [],
    preselectedServiceIds = [],
    pendingServiceIds = [],
    clientParameterGroup = '',
}: DesignationEditorProps) {
    const { props } = usePage<{
        flash?: { success?: string; error?: string };
        errors?: Record<string, string>;
    }>();
    const flash = props.flash;
    const errors = props.errors || {};

    const isEditing = mode === 'edit' && Boolean(activeDesignation);
    const isLocked = quote.status === 'cancelled' || quote.status === 'signed';
    const statusCfg = STATUS_BADGE[quote.status] || STATUS_BADGE.formalized;

    const eligibleServicesCatalog: ServiceItem[] = (quote.quote_services || [])
        .filter((qs) => eligibleServiceIds.includes(qs.service_id))
        .map((qs) => qs.service)
        .filter((s): s is ServiceItem => Boolean(s));

    const clientLocationLabel = clientParameterGroup
        ? String(
              quote.filled_parameters?.[`${clientParameterGroup}_label`] ??
                  quote.filled_parameters?.[clientParameterGroup] ??
                  ''
          )
        : '';

    const projectAddress = sourceInitialForm?.project_address || quote.client?.address || '';
    const projectCondition = sourceInitialForm?.extra_data?.project_condition || '—';

    const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>(() => {
        if (isEditing && activeDesignation?.services) {
            return activeDesignation.services
                .map((s) => Number(s.service_id))
                .filter((id) => eligibleServiceIds.includes(id));
        }
        return preselectedServiceIds;
    });

    const [projectTypesByService, setProjectTypesByService] = useState<Record<number, string>>(
        () => {
            if (!isEditing || !activeDesignation?.services) {
                return {};
            }
            const map: Record<number, string> = {};
            activeDesignation.services.forEach((s) => {
                map[Number(s.service_id)] = s.project_type ?? '';
            });
            return map;
        }
    );

    const [contractDate, setContractDate] = useState<string>(() => {
        if (isEditing && activeDesignation?.contract_date) {
            return activeDesignation.contract_date;
        }
        return sourceInitialForm?.extra_data?.contract_date ?? new Date().toLocaleDateString('en-CA');
    });

    const [processing, setProcessing] = useState(false);

    const selectedBlocks = buildDesignationBlocks(
        quote,
        selectedServiceIds,
        projectTypesByService
    );

    const handleToggleService = (serviceId: number) => {
        if (isLocked || !eligibleServiceIds.includes(serviceId)) return;
        setSelectedServiceIds((prev) =>
            prev.includes(serviceId) ? prev.filter((id) => id !== serviceId) : [...prev, serviceId]
        );
    };

    const handleChangeProjectType = (serviceId: number, value: string) => {
        setProjectTypesByService((prev) => ({
            ...prev,
            [serviceId]: value,
        }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isLocked || processing) return;

        const servicesPayload = selectedBlocks.map((block) => ({
            service_id: block.qs.service_id,
            project_type: block.projectType.trim(),
        }));

        setProcessing(true);
        const options = { preserveScroll: true, onFinish: () => setProcessing(false) };

        if (isEditing && activeDesignation) {
            router.put(
                quotesRoute.designations.update.url({
                    quote: quote.id,
                    designation: activeDesignation.id,
                }),
                {
                    contract_date: contractDate,
                    services: servicesPayload,
                },
                options
            );
        } else {
            router.post(
                quotesRoute.designations.store.url({ quote: quote.id }),
                {
                    initial_form_id: sourceInitialForm?.id ?? null,
                    contract_date: contractDate,
                    services: servicesPayload,
                },
                options
            );
        }
    };

    const existingDesignations = quote.designations ?? [];
    const effectivePendingIds = isEditing ? pendingServiceIds : eligibleServiceIds;
    const designatedServiceSet = new Set(
        existingDesignations.flatMap((d) => (d.services ?? []).map((s) => Number(s.service_id)))
    );
    const formWithPending = (quote.initial_forms ?? []).find((form) =>
        (form.services ?? []).some((s) => !designatedServiceSet.has(Number(s.service_id)))
    );
    const createInitialFormId =
        formWithPending?.id ?? sourceInitialForm?.id ?? quote.initial_forms?.[0]?.id ?? null;

    const backHref = sourceInitialForm
        ? quotesRoute.initialForms.show({ quote: quote.id, initialForm: sourceInitialForm.id })
        : quotesRoute.show({ quote: quote.id });

    const validationErrors = Object.values(errors).filter(Boolean);

    return (
        <form
            onSubmit={handleSubmit}
            className="flex flex-1 flex-col gap-5 p-4 md:p-6 transition-colors duration-200 print:p-0 print:gap-0"
        >
            <div className="w-full flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
                <div className="flex items-center gap-2.5">
                    <Link
                        href={backHref}
                        className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors shadow-2xs"
                        title="Volver al Formulario Inicial"
                    >
                        <ArrowLeft className="size-4" />
                    </Link>
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <h1 className="text-lg font-bold tracking-tight text-foreground">
                                Hoja de Designación de Proyectista
                            </h1>
                            <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${statusCfg.className}`}
                            >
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
                            Cotización origen:{' '}
                            <span className="font-mono font-semibold">{quote.code}</span> · Coordinador:{' '}
                            {quote.seller?.name || 'Asesor Bimetica'}
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => window.print()}
                        className="bg-[#00253d] hover:bg-[#003e65] text-white font-bold h-9 px-3.5 text-xs rounded-lg shadow-sm inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        title="Imprimir Hoja de Designación o guardar como PDF"
                    >
                        <Printer className="size-4 text-secondary" />
                        <span>Imprimir / PDF</span>
                    </button>

                    {isEditing && activeDesignation && (
                        <QuoteContractsMenu
                            quoteId={quote.id}
                            quoteStatus={quote.status}
                            initialForms={quote.initial_forms}
                            designations={quote.designations}
                            contracts={quote.contracts}
                            quoteServices={quote.quote_services}
                            currentDesignationId={activeDesignation.id}
                            variant="button"
                        />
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
                                      ? 'Actualizar Hoja de Designación'
                                      : 'Guardar Hoja de Designación'}
                            </span>
                        </button>
                    )}
                </div>
            </div>

            {existingDesignations.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border/70 bg-muted/30 p-2 print:hidden">
                    {existingDesignations.map((des, idx) => {
                        const isActiveTab = isEditing && activeDesignation?.id === des.id;
                        const count = (des.services ?? []).length;

                        return (
                            <Link
                                key={des.id}
                                href={quotesRoute.designations.show({
                                    quote: quote.id,
                                    designation: des.id,
                                })}
                                className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                                    isActiveTab
                                        ? 'bg-indigo-600 text-white shadow-2xs'
                                        : 'bg-card text-foreground border border-border hover:border-indigo-400'
                                }`}
                            >
                                <span>Designación #{idx + 1}</span>
                                {count > 0 && (
                                    <span
                                        className={`font-mono text-[10px] ${
                                            isActiveTab ? 'text-white/85' : 'text-muted-foreground'
                                        }`}
                                    >
                                        ({count} {count === 1 ? 'serv.' : 'servs.'})
                                    </span>
                                )}
                            </Link>
                        );
                    })}

                    {effectivePendingIds.length > 0 &&
                        createInitialFormId &&
                        quote.status !== 'cancelled' && (
                            <Link
                                href={quotesRoute.initialForms.designations.create({
                                    quote: quote.id,
                                    initialForm: createInitialFormId,
                                })}
                                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                                    !isEditing
                                        ? 'bg-secondary text-secondary-foreground shadow-2xs'
                                        : 'border border-dashed border-indigo-500/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/10'
                                }`}
                            >
                                <Plus className="size-3.5" />
                                <span>Nueva Designación ({effectivePendingIds.length} pend.)</span>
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

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start w-full print:block">
                <DesignationSheet
                    quote={quote}
                    clientLocationLabel={clientLocationLabel}
                    projectAddress={projectAddress}
                    projectCondition={projectCondition}
                    contractDate={contractDate}
                    selectedBlocks={selectedBlocks}
                    isLocked={isLocked}
                    onChangeContractDate={setContractDate}
                    onChangeProjectType={handleChangeProjectType}
                />

                <DesignationSidebar
                    eligibleServicesCatalog={eligibleServicesCatalog}
                    selectedServiceIds={selectedServiceIds}
                    isLocked={isLocked}
                    errorMessage={errors.services}
                    onToggleService={handleToggleService}
                    onSelectAllServices={() => setSelectedServiceIds(eligibleServiceIds)}
                />
            </div>
        </form>
    );
}
