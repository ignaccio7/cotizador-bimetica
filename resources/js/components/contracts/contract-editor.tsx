import { Link, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowLeft,
    CheckCircle2,
    ClipboardCheck,
    Eye,
    EyeOff,
    FileSignature,
    Plus,
    Save,
} from 'lucide-react';
import { useState } from 'react';
import { ContractSheet } from '@/components/contracts/contract-sheet';
import { ContractSidebar } from '@/components/contracts/contract-sidebar';
import {
    computeContractMetrics,
    type CompanyServiceItem,
    type ContractFormData,
    type ContractPageProps,
} from '@/lib/contracts';
import type { QuotePayload } from '@/lib/initial-forms';
import quotesRoute from '@/routes/quotes';

interface ContractEditorProps extends ContractPageProps {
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
 * Editor compartido de Contratos Privados de Prestación de Servicios.
 * Opera en modo creación (POST) o edición (PUT) con pestañas de navegación entre contratos.
 */
export function ContractEditor({
    mode,
    quote,
    sourceInitialForm,
    sourceDesignation,
    activeContract = null,
    existingContracts = [],
    template,
    companyServices,
    parameters,
    eligibleServiceIds = [],
    preselectedServiceIds = [],
    pendingServiceIds = [],
    nextContractNumber = '',
    clientParameterGroup = '',
}: ContractEditorProps) {
    const { props } = usePage<{
        flash?: { success?: string; error?: string };
        errors?: Record<string, string>;
    }>();
    const flash = props.flash;
    const errorMessages = Object.values(props.errors || {});

    const isEditing = mode === 'edit' && Boolean(activeContract);
    const isLocked = quote.status === 'cancelled';
    const statusCfg = STATUS_BADGE[quote.status] || STATUS_BADGE.designated;
    const contractNumber = isEditing ? activeContract!.contract_number : nextContractNumber;

    const eligibleServices: CompanyServiceItem[] = companyServices.filter((srv) =>
        eligibleServiceIds.includes(srv.id)
    );

    const clientLocationLabel = clientParameterGroup
        ? String(
              quote.filled_parameters?.[`${clientParameterGroup}_label`] ??
                  quote.filled_parameters?.[clientParameterGroup] ??
                  ''
          )
        : '';

    const inheritedAddress =
        sourceInitialForm?.project_address ||
        quote.client?.address ||
        clientLocationLabel ||
        '';

    const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>(() => {
        if (isEditing && activeContract?.services) {
            return activeContract.services
                .map((s) => Number(s.service_id))
                .filter((id) => eligibleServiceIds.includes(id));
        }
        return preselectedServiceIds;
    });

    const [issueDate, setIssueDate] = useState<string>(() => {
        if (isEditing && activeContract?.issue_date) {
            return activeContract.issue_date;
        }
        return (
            sourceDesignation?.contract_date ||
            sourceInitialForm?.extra_data?.contract_date ||
            new Date().toLocaleDateString('en-CA')
        );
    });

    const [formData, setFormData] = useState<ContractFormData>(() => {
        if (isEditing && activeContract?.contract_data) {
            const saved = activeContract.contract_data;
            return {
                client_name: saved.client_name ?? '',
                client_ci: saved.client_ci ?? '',
                client_address: saved.client_address ?? inheritedAddress,
                client_email: saved.client_email ?? '',
                client_whatsapp: saved.client_whatsapp ?? '',
                project_focus: Array.isArray(saved.project_focus) ? saved.project_focus : [],
                price_text: saved.price_text ?? '',
                area_text: saved.area_text ?? '',
                tariff_text: saved.tariff_text ?? '',
            };
        }

        const initialMetrics = computeContractMetrics(quote, preselectedServiceIds, parameters);

        return {
            client_name: quote.client?.full_name || '',
            client_ci: quote.client?.ci ? `No ${quote.client.ci}` : '',
            client_address: inheritedAddress,
            client_email: '',
            client_whatsapp: quote.client?.phone || '',
            project_focus: [],
            price_text: initialMetrics.priceText,
            area_text: initialMetrics.areaText,
            tariff_text: initialMetrics.tariffText,
        };
    });

    const [previewMode, setPreviewMode] = useState<boolean>(false);
    const [processing, setProcessing] = useState<boolean>(false);

    const recalculatePriceFields = (serviceIds: number[]) => {
        const metrics = computeContractMetrics(quote, serviceIds, parameters);
        setFormData((prev) => ({
            ...prev,
            price_text: metrics.priceText,
            area_text: metrics.areaText,
            tariff_text: metrics.tariffText,
        }));
    };

    const handleToggleService = (serviceId: number) => {
        if (isLocked || !eligibleServiceIds.includes(serviceId)) return;

        setSelectedServiceIds((prev) => {
            const next = prev.includes(serviceId)
                ? prev.filter((id) => id !== serviceId)
                : [...prev, serviceId];
            recalculatePriceFields(next);
            return next;
        });
    };

    const handleSelectAllServices = () => {
        if (isLocked) return;
        setSelectedServiceIds(eligibleServiceIds);
        recalculatePriceFields(eligibleServiceIds);
    };

    const handleChangeField = <K extends keyof ContractFormData>(
        field: K,
        value: ContractFormData[K]
    ) => {
        setFormData((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    const handleToggleProjectFocus = (option: string) => {
        setFormData((prev) => {
            const exists = prev.project_focus.includes(option);
            return {
                ...prev,
                project_focus: exists
                    ? prev.project_focus.filter((item) => item !== option)
                    : [...prev.project_focus, option],
            };
        });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isLocked || processing || selectedServiceIds.length === 0) return;

        setProcessing(true);
        const options = {
            preserveScroll: true,
            onFinish: () => setProcessing(false),
        };

        if (isEditing && activeContract) {
            router.put(
                quotesRoute.contracts.update.url({
                    quote: quote.id,
                    contract: activeContract.id,
                }),
                {
                    issue_date: issueDate,
                    service_ids: selectedServiceIds,
                    contract_data: formData,
                },
                options
            );
        } else if (sourceInitialForm) {
            router.post(
                quotesRoute.contracts.store.url({ quote: quote.id }),
                {
                    initial_form_id: sourceInitialForm.id,
                    designation_id: sourceDesignation?.id ?? null,
                    issue_date: issueDate,
                    service_ids: selectedServiceIds,
                    contract_data: formData,
                },
                options
            );
        }
    };

    const effectivePendingIds = isEditing ? pendingServiceIds : eligibleServiceIds;
    const createDesignationId =
        sourceDesignation?.id ??
        (quote.designations && quote.designations.length > 0 ? quote.designations[0].id : null);

    const backHref = sourceDesignation
        ? quotesRoute.designations.show({ quote: quote.id, designation: sourceDesignation.id })
        : quotesRoute.show({ quote: quote.id });

    return (
        <form
            onSubmit={handleSubmit}
            className="flex flex-1 flex-col gap-5 p-4 md:p-6 max-w-7xl mx-auto w-full"
        >
            {/* BARRA SUPERIOR */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
                <div className="flex items-center gap-3">
                    <Link
                        href={backHref}
                        className="inline-flex items-center justify-center size-9 rounded-lg border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-colors shrink-0"
                        title="Volver"
                    >
                        <ArrowLeft className="size-4" />
                    </Link>
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <h1 className="text-lg font-bold tracking-tight text-foreground inline-flex items-center gap-2">
                                <FileSignature className="size-5 text-emerald-600" />
                                <span>{isEditing ? 'Contrato' : 'Generar Contrato'}</span>
                            </h1>
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-mono font-bold border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                                N° {contractNumber}
                            </span>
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
                            <span className="font-mono font-semibold">{quote.code}</span> ·
                            Plantilla: {template.name}
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setPreviewMode((prev) => !prev)}
                        className="border border-border bg-card hover:bg-muted text-foreground font-semibold h-9 px-3.5 text-xs rounded-lg shadow-2xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                        {previewMode ? (
                            <>
                                <EyeOff className="size-4 text-primary" />
                                <span>Volver a editar</span>
                            </>
                        ) : (
                            <>
                                <Eye className="size-4 text-primary" />
                                <span>Vista Previa Limpia</span>
                            </>
                        )}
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
                                      ? 'Actualizar Contrato'
                                      : 'Guardar Contrato'}
                            </span>
                        </button>
                    )}
                </div>
            </div>

            {/* PESTAÑAS DE CONTRATOS DE LA COTIZACIÓN */}
            {existingContracts.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border/70 bg-muted/30 p-2">
                    {existingContracts.map((item, idx) => {
                        const isActiveTab = isEditing && activeContract?.id === item.id;
                        const count = (item.services ?? []).length;

                        return (
                            <Link
                                key={item.id}
                                href={quotesRoute.contracts.show({
                                    quote: quote.id,
                                    contract: item.id,
                                })}
                                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                                    isActiveTab
                                        ? 'bg-emerald-600 text-white shadow-2xs'
                                        : 'bg-card text-foreground border border-border hover:bg-muted'
                                }`}
                            >
                                <span>
                                    Contrato #{idx + 1} ({item.contract_number})
                                </span>
                                <span
                                    className={`text-[10px] font-mono ${
                                        isActiveTab ? 'text-white/85' : 'text-muted-foreground'
                                    }`}
                                >
                                    ({count} {count === 1 ? 'serv.' : 'servs.'})
                                </span>
                            </Link>
                        );
                    })}

                    {!isLocked && effectivePendingIds.length > 0 && createDesignationId && (
                        <Link
                            href={quotesRoute.designations.contracts.create({
                                quote: quote.id,
                                designation: createDesignationId,
                            })}
                            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                                !isEditing
                                    ? 'bg-emerald-600 text-white shadow-2xs'
                                    : 'border border-dashed border-emerald-600/50 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10'
                            }`}
                        >
                            <Plus className="size-3.5" />
                            <span>
                                Nuevo Contrato ({effectivePendingIds.length} pend.)
                            </span>
                        </Link>
                    )}
                </div>
            )}

            {flash?.success && (
                <div className="flex items-center gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                    <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                    <span>{flash.success}</span>
                </div>
            )}

            {flash?.error && (
                <div className="flex items-center gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300">
                    <AlertCircle className="size-4 shrink-0 text-red-600" />
                    <span>{flash.error}</span>
                </div>
            )}

            {errorMessages.length > 0 && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300 space-y-1">
                    <div className="flex items-center gap-2 font-bold">
                        <AlertCircle className="size-4 shrink-0 text-red-600" />
                        <span>Revisa los campos obligatorios del contrato:</span>
                    </div>
                    <ul className="list-disc pl-6 space-y-0.5">
                        {errorMessages.map((msg, i) => (
                            <li key={i}>{msg}</li>
                        ))}
                    </ul>
                </div>
            )}

            {/* CONTENIDO PRINCIPAL: HOJA OFICIAL (8 COLS) + PANEL LATERAL (4 COLS) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <ContractSheet
                    contractNumber={contractNumber}
                    issueDate={issueDate}
                    headerData={template.header_data}
                    clauses={template.clauses}
                    companyServices={companyServices}
                    eligibleServices={eligibleServices}
                    selectedServiceIds={selectedServiceIds}
                    formData={formData}
                    previewMode={previewMode}
                    isLocked={isLocked}
                    onChangeField={handleChangeField}
                    onToggleService={handleToggleService}
                    onToggleProjectFocus={handleToggleProjectFocus}
                />

                <ContractSidebar
                    eligibleServices={eligibleServices}
                    selectedServiceIds={selectedServiceIds}
                    issueDate={issueDate}
                    isLocked={isLocked}
                    onToggleService={handleToggleService}
                    onSelectAllServices={handleSelectAllServices}
                    onChangeIssueDate={setIssueDate}
                />
            </div>
        </form>
    );
}
