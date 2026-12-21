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
    Printer,
    Save,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { ContractSheet } from '@/components/contracts/contract-sheet';
import { ContractSidebar } from '@/components/contracts/contract-sidebar';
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
    computeContractMetrics,
    formatLegalContractDate,
    type CompanyServiceItem,
    type ContractClientEntry,
    type ContractFormData,
    type ContractPageProps,
} from '@/lib/contracts';
import { getAllQuoteClients } from '@/lib/initial-forms';
import quotesRoute from '@/routes/quotes';
import type { Auth } from '@/types/auth';

interface ContractEditorProps extends ContractPageProps {
    mode: 'create' | 'edit';
}

function formatShortDate(isoDate?: string | null): string {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
    return isoDate.split('-').reverse().join('/');
}

/**
 * Editor compartido de Contratos Privados de Prestación de Servicios.
 * Opera en modo creación (POST) o edición (PUT) estrictamente dentro de su Hoja de Designación padre.
 */
export function ContractEditor({
    mode,
    quote,
    sourceInitialForm,
    sourceDesignation,
    activeContract = null,
    template,
    companyServices,
    parameters,
    eligibleServiceIds = [],
    pendingServiceIds = [],
    nextContractNumber = '',
}: ContractEditorProps) {
    const { props } = usePage<{
        auth?: Auth;
        flash?: { success?: string; error?: string };
        errors?: Record<string, string>;
    }>();
    const flash = props.flash;
    const errorMessages = Object.values(props.errors || {});

    const isEditing = mode === 'edit' && Boolean(activeContract);
    const isLocked = quote.status === 'cancelled';
    const isAdmin = props.auth?.user?.role === 'admin';
    const canDeleteContract = isAdmin && isEditing && !isLocked;
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const handleConfirmDelete = () => {
        if (!activeContract || !canDeleteContract || deleting) return;
        router.delete(
            quotesRoute.contracts.destroy.url({
                quote: quote.id,
                contract: activeContract.id,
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
    const [contractNumber, setContractNumber] = useState<string>(() =>
        isEditing ? activeContract!.contract_number : nextContractNumber
    );
    const allClients = getAllQuoteClients(quote.client);

    const eligibleServices: CompanyServiceItem[] = companyServices.filter((srv) =>
        eligibleServiceIds.includes(srv.id)
    );

    const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>(() => {
        if (isEditing && activeContract?.services) {
            return activeContract.services
                .map((s) => Number(s.service_id))
                .filter((id) => eligibleServiceIds.includes(id));
        }
        return eligibleServiceIds;
    });

    const [formDate, setFormDate] = useState<string>(() => {
        if (isEditing && activeContract?.form_date) {
            return activeContract.form_date;
        }
        return (
            sourceDesignation.form_date ||
            sourceInitialForm.form_date ||
            new Date().toLocaleDateString('en-CA')
        );
    });

    const [formData, setFormData] = useState<ContractFormData>(() => {
        if (isEditing && activeContract?.contract_data) {
            const saved = activeContract.contract_data;
            return {
                client_name: saved.client_name ?? '',
                client_ci: saved.client_ci ?? '',
                client_address: saved.client_address ?? '',
                additional_clients: Array.isArray(saved.additional_clients)
                    ? saved.additional_clients.map((item) => ({
                        name: item?.name ?? '',
                        ci: item?.ci ?? '',
                        address: item?.address ?? '',
                    }))
                    : [],
                client_email: saved.client_email ?? '',
                client_whatsapp: saved.client_whatsapp ?? '',
                project_focus: Array.isArray(saved.project_focus) ? saved.project_focus : [],
                price_text: saved.price_text ?? '',
                area_text: saved.area_text ?? '',
                tariff_text: saved.tariff_text ?? '',
            };
        }

        const initialMetrics = computeContractMetrics(
            quote,
            sourceInitialForm,
            eligibleServiceIds,
            parameters
        );

        const primaryClient = allClients[0];
        const extraClients: ContractClientEntry[] = allClients.slice(1).map((c) => ({
            name: c.full_name.trim(),
            ci: c.ci ? `No ${c.ci.trim()}` : '',
            address: c.address?.trim() || '',
        }));
        const phones = allClients.map((c) => (c.phone ? c.phone.trim() : '')).filter(Boolean);

        return {
            client_name: primaryClient?.full_name.trim() || '',
            client_ci: primaryClient?.ci ? `No ${primaryClient.ci.trim()}` : '',
            client_address: primaryClient?.address?.trim() || '',
            additional_clients: extraClients,
            client_email: '',
            client_whatsapp: phones.join(' - '),
            project_focus: [],
            price_text: initialMetrics.priceText,
            area_text: initialMetrics.areaText,
            tariff_text: initialMetrics.tariffText,
        };
    });

    const [previewMode, setPreviewMode] = useState<boolean>(false);
    const [processing, setProcessing] = useState<boolean>(false);

    const recalculatePriceFields = (serviceIds: number[]) => {
        const metrics = computeContractMetrics(quote, sourceInitialForm, serviceIds, parameters);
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

    const handleChangeAdditionalClient = (
        index: number,
        field: keyof ContractClientEntry,
        value: string
    ) => {
        setFormData((prev) => ({
            ...prev,
            additional_clients: (prev.additional_clients ?? []).map((item, idx) =>
                idx === index ? { ...item, [field]: value } : item
            ),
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

        const contractDataPayload = {
            ...formData,
            legal_date: formatLegalContractDate(formDate),
        };

        if (isEditing && activeContract) {
            router.put(
                quotesRoute.contracts.update.url({
                    quote: quote.id,
                    contract: activeContract.id,
                }),
                {
                    contract_number: contractNumber.trim(),
                    form_date: formDate,
                    service_ids: selectedServiceIds,
                    contract_data: contractDataPayload,
                },
                options
            );
        } else {
            router.post(
                quotesRoute.contracts.store.url({ quote: quote.id }),
                {
                    designation_id: sourceDesignation.id,
                    contract_number: contractNumber.trim(),
                    form_date: formDate,
                    service_ids: selectedServiceIds,
                    contract_data: contractDataPayload,
                },
                options
            );
        }
    };

    const existingContracts = sourceDesignation.contracts ?? [];
    const effectivePendingIds = isEditing ? pendingServiceIds : eligibleServiceIds;
    const backHref = quotesRoute.designations.show({
        quote: quote.id,
        designation: sourceDesignation.id,
    });

    return (
        <form
            onSubmit={handleSubmit}
            className="flex flex-1 flex-col gap-5 p-4 md:p-6 max-w-[1440px] mx-auto w-full print:p-0 print:gap-0 print:max-w-none"
        >
            {/* BARRA SUPERIOR */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4 print:hidden">
                <div className="flex items-center gap-3">
                    <Link
                        href={backHref}
                        className="inline-flex items-center justify-center size-9 rounded-lg border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-colors shrink-0"
                        title="Volver a la Hoja de Designación"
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
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${isLocked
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

                    {isEditing && activeContract ? (
                        <a
                            href={quotesRoute.contracts.pdf.url({
                                quote: quote.id,
                                contract: activeContract.id,
                            })}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bg-[#00253d] hover:bg-[#003e65] text-white font-bold h-9 px-3.5 text-xs rounded-lg shadow-sm inline-flex items-center justify-center gap-1.5 transition-colors"
                            title="Abrir PDF oficial del contrato en una nueva pestaña para imprimir"
                        >
                            <Printer className="size-4 text-secondary" />
                            <span>Imprimir / PDF</span>
                        </a>
                    ) : (
                        <button
                            type="button"
                            disabled
                            className="bg-[#00253d]/50 text-white/80 font-bold h-9 px-3.5 text-xs rounded-lg inline-flex items-center justify-center gap-1.5 cursor-not-allowed"
                            title="Guarda el contrato primero para generar e imprimir el PDF oficial"
                        >
                            <Printer className="size-4 text-secondary/70" />
                            <span>Imprimir / PDF</span>
                        </button>
                    )}

                    {canDeleteContract && (
                        <button
                            type="button"
                            onClick={() => setDeleteOpen(true)}
                            disabled={deleting}
                            className="border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70 font-bold h-9 px-3.5 text-xs rounded-lg shadow-2xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                            title="Eliminar este Contrato (solo Administrador)"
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
                                        ? 'Actualizar Contrato'
                                        : 'Guardar Contrato'}
                            </span>
                        </button>
                    )}
                </div>
            </div>

            {/* PESTAÑAS DE CONTRATOS DE ESTA DESIGNACIÓN */}
            {existingContracts.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border/70 bg-muted/30 p-2 print:hidden">
                    {existingContracts.map((item, idx) => {
                        const isActiveTab = isEditing && activeContract?.id === item.id;
                        const count = (item.services ?? []).length;
                        const dateLabel = formatShortDate(item.form_date);

                        return (
                            <Link
                                key={item.id}
                                href={quotesRoute.contracts.show({
                                    quote: quote.id,
                                    contract: item.id,
                                })}
                                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${isActiveTab
                                        ? 'bg-emerald-600 text-white shadow-2xs'
                                        : 'bg-card text-foreground border border-border hover:bg-muted'
                                    }`}
                            >
                                <span>
                                    Contrato #{idx + 1} ({item.contract_number})
                                </span>
                                {dateLabel && (
                                    <span
                                        className={`text-[10px] font-mono ${isActiveTab ? 'text-white/85' : 'text-muted-foreground'
                                            }`}
                                    >
                                        · {dateLabel}
                                    </span>
                                )}
                                <span
                                    className={`text-[10px] font-mono ${isActiveTab ? 'text-white/85' : 'text-muted-foreground'
                                        }`}
                                >
                                    ({count} {count === 1 ? 'serv.' : 'servs.'})
                                </span>
                            </Link>
                        );
                    })}

                    {!isLocked && effectivePendingIds.length > 0 && (
                        <Link
                            href={quotesRoute.designations.contracts.create({
                                quote: quote.id,
                                designation: sourceDesignation.id,
                            })}
                            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${!isEditing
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
                <div className="flex items-center gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300 print:hidden">
                    <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                    <span>{flash.success}</span>
                </div>
            )}

            {flash?.error && (
                <div className="flex items-center gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300 print:hidden">
                    <AlertCircle className="size-4 shrink-0 text-red-600" />
                    <span>{flash.error}</span>
                </div>
            )}

            {errorMessages.length > 0 && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300 space-y-1 print:hidden">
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
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start print:block">
                <ContractSheet
                    contractNumber={contractNumber}
                    formDate={formDate}
                    clientCount={1 + (formData.additional_clients?.length ?? 0)}
                    headerData={template.header_data}
                    clauses={template.clauses}
                    companyServices={companyServices}
                    selectedServiceIds={selectedServiceIds}
                    formData={formData}
                    previewMode={previewMode}
                    isLocked={isLocked}
                    onChangeContractNumber={setContractNumber}
                    onChangeField={handleChangeField}
                    onChangeAdditionalClient={handleChangeAdditionalClient}
                    onToggleProjectFocus={handleToggleProjectFocus}
                />

                <ContractSidebar
                    eligibleServices={eligibleServices}
                    selectedServiceIds={selectedServiceIds}
                    formDate={formDate}
                    isLocked={isLocked}
                    onToggleService={handleToggleService}
                    onSelectAllServices={handleSelectAllServices}
                    onChangeFormDate={setFormDate}
                    quoteId={quote.id}
                    contractId={activeContract?.id}
                    contractServices={activeContract?.services ?? []}
                    companyServices={companyServices}
                />
            </div>

            {canDeleteContract && (
                <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle>Eliminar Contrato</DialogTitle>
                            <DialogDescription>
                                ¿Estás seguro de que deseas eliminar el Contrato{' '}
                                <strong>N° {contractNumber}</strong> de la cotización{' '}
                                <strong>{quote.code}</strong>? Los servicios asociados se
                                desbloquearán en su Hoja de Designación y esta acción no se puede
                                deshacer.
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
                                {deleting ? 'Eliminando...' : 'Eliminar Contrato'}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </form>
    );
}
