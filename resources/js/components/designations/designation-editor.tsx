import { Link, router, usePage } from '@inertiajs/react';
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
import { DesignationPrintSheet } from '@/components/designations/designation-print-sheet';
import { DesignationSheet } from '@/components/designations/designation-sheet';
import { DesignationSidebar } from '@/components/designations/designation-sidebar';
import { QuoteContractsMenu } from '@/components/quotes/quote-contracts-menu';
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
    buildDesignationBlocks,
    type DesignationPageProps,
} from '@/lib/designations';
import type { ServiceItem } from '@/lib/quote-services';
import quotesRoute from '@/routes/quotes';

interface DesignationEditorProps extends DesignationPageProps {
    mode: 'create' | 'edit';
}

function formatShortDate(isoDate?: string | null): string {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
    return isoDate.split('-').reverse().join('/');
}

/**
 * Editor compartido de Hoja de Designación de Proyectista.
 * Opera en modo creación (POST) o edición (PUT) estrictamente dentro de su Formulario Inicial padre.
 */
export function DesignationEditor({
    mode,
    quote,
    sourceInitialForm,
    activeDesignation = null,
    eligibleServiceIds = [],
    pendingServiceIds = [],
    clientParameterGroup = '',
    projectTypeOptions = [],
    defaultProjectType = '',
}: DesignationEditorProps) {
    const { props } = usePage<{
        flash?: { success?: string; error?: string };
        errors?: Record<string, string>;
    }>();
    const flash = props.flash;
    const errors = props.errors || {};

    const isEditing = mode === 'edit' && Boolean(activeDesignation);
    const isLocked = quote.status === 'cancelled';
    const canDeleteDesignation =
        isEditing && !isLocked && (activeDesignation?.contracts?.length ?? 0) === 0;
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const handleConfirmDelete = () => {
        if (!activeDesignation || !canDeleteDesignation || deleting) return;
        router.delete(
            quotesRoute.designations.destroy.url({
                quote: quote.id,
                designation: activeDesignation.id,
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

    const eligibleServicesCatalog: ServiceItem[] = (quote.quote_services || [])
        .filter((qs) => eligibleServiceIds.includes(qs.service_id))
        .map((qs) => qs.service)
        .filter((s): s is ServiceItem => Boolean(s));

    const lockedServiceIds = (activeDesignation?.services ?? [])
        .filter((row) => Boolean(row.contract_service))
        .map((row) => Number(row.service_id));

    const clientLocationLabel = clientParameterGroup
        ? String(
              quote.filled_parameters?.[`${clientParameterGroup}_label`] ??
                  quote.filled_parameters?.[clientParameterGroup] ??
                  ''
          )
        : '';

    const projectAddress = sourceInitialForm.project_address || quote.client?.address || '';
    const projectCondition = sourceInitialForm.extra_data?.project_condition || '—';

    const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>(() => {
        if (isEditing && activeDesignation?.services) {
            return activeDesignation.services
                .map((s) => Number(s.service_id))
                .filter((id) => eligibleServiceIds.includes(id));
        }
        return eligibleServiceIds;
    });

    const [projectTypesByService, setProjectTypesByService] = useState<Record<number, string>>(
        () => {
            const map: Record<number, string> = {};
            eligibleServiceIds.forEach((id) => {
                map[id] = defaultProjectType;
            });

            if (isEditing && activeDesignation?.services) {
                activeDesignation.services.forEach((s) => {
                    map[Number(s.service_id)] = s.project_type ?? '';
                });
            }

            return map;
        }
    );

    const [formDate, setFormDate] = useState<string>(() => {
        if (isEditing && activeDesignation?.form_date) {
            return activeDesignation.form_date;
        }
        return sourceInitialForm.form_date || new Date().toLocaleDateString('en-CA');
    });

    const [processing, setProcessing] = useState(false);

    const selectedBlocks = buildDesignationBlocks(
        quote,
        sourceInitialForm,
        selectedServiceIds,
        projectTypesByService
    );

    const handleToggleService = (serviceId: number) => {
        if (
            isLocked ||
            !eligibleServiceIds.includes(serviceId) ||
            lockedServiceIds.includes(serviceId)
        ) {
            return;
        }
        setSelectedServiceIds((prev) =>
            prev.includes(serviceId) ? prev.filter((id) => id !== serviceId) : [...prev, serviceId]
        );
    };

    const handleChangeProjectType = (serviceId: number, value: string) => {
        if (isLocked || lockedServiceIds.includes(serviceId)) return;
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
                    form_date: formDate,
                    services: servicesPayload,
                },
                options
            );
        } else {
            router.post(
                quotesRoute.designations.store.url({ quote: quote.id }),
                {
                    initial_form_id: sourceInitialForm.id,
                    form_date: formDate,
                    services: servicesPayload,
                },
                options
            );
        }
    };

    const existingDesignations = sourceInitialForm.designations ?? [];
    const effectivePendingIds = isEditing ? pendingServiceIds : eligibleServiceIds;
    const backHref = quotesRoute.initialForms.show({
        quote: quote.id,
        initialForm: sourceInitialForm.id,
    });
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
                            initialForms={[sourceInitialForm]}
                            quoteServices={quote.quote_services}
                            currentDesignationId={activeDesignation.id}
                            variant="button"
                        />
                    )}

                    {canDeleteDesignation && (
                        <button
                            type="button"
                            onClick={() => setDeleteOpen(true)}
                            disabled={deleting}
                            className="border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70 font-bold h-9 px-3.5 text-xs rounded-lg shadow-2xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                            title="Eliminar esta Hoja de Designación"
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
                        const dateLabel = formatShortDate(des.form_date);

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
                                {dateLabel && (
                                    <span
                                        className={`font-mono text-[10px] ${
                                            isActiveTab ? 'text-white/85' : 'text-muted-foreground'
                                        }`}
                                    >
                                        · {dateLabel}
                                    </span>
                                )}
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

                    {effectivePendingIds.length > 0 && !isLocked && (
                        <Link
                            href={quotesRoute.initialForms.designations.create({
                                quote: quote.id,
                                initialForm: sourceInitialForm.id,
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

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start w-full print:hidden">
                <DesignationSheet
                    quote={quote}
                    clientLocationLabel={clientLocationLabel}
                    projectAddress={projectAddress}
                    projectCondition={projectCondition}
                    formDate={formDate}
                    selectedBlocks={selectedBlocks}
                    lockedServiceIds={lockedServiceIds}
                    projectTypeOptions={projectTypeOptions}
                    isLocked={isLocked}
                    onChangeFormDate={setFormDate}
                    onChangeProjectType={handleChangeProjectType}
                />

                <DesignationSidebar
                    eligibleServicesCatalog={eligibleServicesCatalog}
                    selectedServiceIds={selectedServiceIds}
                    lockedServiceIds={lockedServiceIds}
                    isLocked={isLocked}
                    errorMessage={errors.services}
                    onToggleService={handleToggleService}
                    onSelectAllServices={() => setSelectedServiceIds(eligibleServiceIds)}
                />
            </div>

            {/* Hoja corporativa dedicada a impresión / PDF con membrete y ajuste multipágina */}
            <div className="hidden print:block">
                <DesignationPrintSheet
                    quote={quote}
                    clientLocationLabel={clientLocationLabel}
                    projectAddress={projectAddress}
                    projectCondition={projectCondition}
                    formDate={formDate}
                    selectedBlocks={selectedBlocks}
                />
            </div>

            {canDeleteDesignation && (
                <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle>Eliminar Hoja de Designación</DialogTitle>
                            <DialogDescription>
                                ¿Estás seguro de que deseas eliminar esta Hoja de Designación de la
                                cotización <strong>{quote.code}</strong>? Los servicios incluidos
                                volverán a quedar disponibles para designar y esta acción no se
                                puede deshacer.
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
                                {deleting ? 'Eliminando...' : 'Eliminar Designación'}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </form>
    );
}
