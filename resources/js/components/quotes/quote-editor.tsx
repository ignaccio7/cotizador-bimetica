import { Head, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    Eye,
    EyeOff,
    Layers,
    Plus,
    Printer,
} from 'lucide-react';
import { type ReactNode, useCallback, useEffect, useState } from 'react';
import type { QuoteFooterConfig } from '@/components/configurations/quote-footer-settings-card';
import { QuoteClientCard } from '@/components/quotes/quote-client-card';
import { QuoteDesignParameters } from '@/components/quotes/quote-design-parameters';
import {
    QuoteFinancialPanel,
    calculateQuoteBreakdown,
} from '@/components/quotes/quote-financial-panel';
import { QuoteFloorTable } from '@/components/quotes/quote-floor-table';
import { QuoteHeader } from '@/components/quotes/quote-header';
import { QuotePrintSheet } from '@/components/quotes/quote-print-sheet';
import { QuoteSaveButton } from '@/components/quotes/quote-save-button';
import { QuoteServiceSheetBlock } from '@/components/quotes/quote-service-sheet-block';
import { QuoteServicesSelector } from '@/components/quotes/quote-services-selector';
import { QuoteSheetFooter } from '@/components/quotes/quote-sheet-footer';
import {
    validateQuoteWithZod,
    type QuotePayload,
    type RequiredClientParameter,
} from '@/lib/quote-schema';
import type { ParameterItem, ServiceItem } from '@/lib/quote-services';
import { useQuoteStore } from '@/stores/use-quote-store';

export interface QuoteEditorProps {
    mode: 'create' | 'edit';
    editingQuoteId?: number;
    quoteCode: string;
    services: ServiceItem[];
    parameters: ParameterItem[];
    totalFormula?: string;
    clientParameterGroup?: string;
    serviceInfoParameterGroup?: string;
    advisorName?: string;
    advisorPhone?: string | null;
    quoteFooter?: QuoteFooterConfig;
    topBanner?: ReactNode;
}

export function QuoteEditor({
    mode,
    editingQuoteId,
    quoteCode,
    services,
    parameters,
    totalFormula = 'services_subtotal',
    clientParameterGroup = '',
    serviceInfoParameterGroup = '',
    advisorName: advisorNameProp,
    advisorPhone: advisorPhoneProp,
    quoteFooter,
    topBanner,
}: QuoteEditorProps) {
    const { flash, auth } = usePage<{
        flash?: { success?: string; error?: string };
        auth?: { user?: { name?: string; phone?: string | null } };
    }>().props;
    const advisorName = advisorNameProp || auth?.user?.name || 'Asesor Bimetica';
    const advisorPhone =
        advisorPhoneProp !== undefined ? advisorPhoneProp : (auth?.user?.phone ?? null);
    const isEditing = mode === 'edit';
    const availableServices = services;
    const availableParameters = parameters;

    // ── Estado y Acciones desde Zustand (la página padre decide si resetea o hidrata) ──
    const clientData = useQuoteStore((state) => state.clientData);
    const updateClientField = useQuoteStore((state) => state.updateClientField);
    const selectExistingPrimaryClient = useQuoteStore((state) => state.selectExistingPrimaryClient);
    const addAdditionalClient = useQuoteStore((state) => state.addAdditionalClient);
    const updateAdditionalClient = useQuoteStore((state) => state.updateAdditionalClient);
    const selectExistingAdditionalClient = useQuoteStore(
        (state) => state.selectExistingAdditionalClient
    );
    const removeAdditionalClient = useQuoteStore((state) => state.removeAdditionalClient);

    const designParameters = useQuoteStore((state) => state.designParameters);
    const updateDesignParameter = useQuoteStore((state) => state.updateDesignParameter);

    const floorGroups = useQuoteStore((state) => state.floorGroups);
    const activeGroupId = useQuoteStore((state) => state.activeGroupId);
    const setActiveGroupId = useQuoteStore((state) => state.setActiveGroupId);
    const updateTableName = useQuoteStore((state) => state.updateTableName);
    const addFloorGroup = useQuoteStore((state) => state.addFloorGroup);
    const deleteFloorGroup = useQuoteStore((state) => state.deleteFloorGroup);

    const addFloorType = useQuoteStore((state) => state.addFloorType);
    const toggleFloor = useQuoteStore((state) => state.toggleFloor);
    const updateFloor = useQuoteStore((state) => state.updateFloor);
    const removeFloor = useQuoteStore((state) => state.removeFloor);
    const toggleServiceAssignment = useQuoteStore((state) => state.toggleServiceAssignment);

    const selectedServiceIds = useQuoteStore((state) => state.selectedServiceIds);
    const toggleService = useQuoteStore((state) => state.toggleService);
    const serviceVariables = useQuoteStore((state) => state.serviceVariables);
    const setServiceVariable = useQuoteStore((state) => state.setServiceVariable);

    const [showBreakdown, setShowBreakdown] = useState<boolean>(false);
    const [showPrintTotal, setShowPrintTotal] = useState<boolean>(false);

    // Servicios activos seleccionados para la cotización
    const activeServices = availableServices.filter((s) => selectedServiceIds.includes(s.id));

    // Parámetros clasificados según su ámbito:
    // 1. Parámetro asignado dinámicamente a la Ficha del Cliente (ej. Lugar del Proyecto)
    const clientHeaderParameters = availableParameters.filter(
        (p) => p.scope === 'global' && p.group === clientParameterGroup
    );
    const hasClientHeaderParam = clientHeaderParameters.length > 0;
    const clientHeaderLabel =
        clientHeaderParameters[0]?.group_label || clientParameterGroup;
    const requiredClientParam: RequiredClientParameter | null = hasClientHeaderParam
        ? { group: clientParameterGroup, label: clientHeaderLabel }
        : null;
    // 2. Parámetros restantes para el aside (excluyendo los de servicio y el asignado a Ficha del Cliente)
    const asideParameters = availableParameters.filter(
        (p) => p.scope !== 'service' && p.group !== clientParameterGroup
    );

    // Tabla activa seleccionada
    const activeGroup =
        floorGroups.find((g) => g.id === activeGroupId) ??
        floorGroups[0] ?? {
            id: 'group-1',
            table_name: 'Tabla 1',
            assigned_service_ids: [],
            floors: [],
        };

    // ── Estado de Validación en Cliente con Zod (Modo: Submit primero, luego reactivo en vivo) ──
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState<boolean>(false);

    // Función para armar el payload canónico para validar con Zod y enviar al backend
    const buildPayload = useCallback((): QuotePayload => {
        const {
            serviceBreakdown,
            servicesSubtotal,
            totalAmount,
        } = calculateQuoteBreakdown(
            activeServices,
            serviceVariables,
            designParameters,
            availableParameters,
            totalFormula
        );

        return {
            client_id: !isEditing ? (clientData.clientId ?? null) : null,
            client: {
                full_name: clientData.fullName.trim(),
                phone: clientData.phone?.trim() || null,
                address: clientData.address?.trim() || null,
                ci: clientData.ci?.trim() || null,
                additional_clients: (clientData.additionalClients ?? []).map((extra) => ({
                    id: !isEditing ? (extra.id ?? null) : null,
                    full_name: extra.fullName.trim(),
                    phone: extra.phone?.trim() || null,
                    ci: extra.ci?.trim() || null,
                })),
            },
            total_amount: totalAmount,
            filled_parameters: {
                ...designParameters,
                services_subtotal: String(servicesSubtotal),
            },
            filled_settings: {
                total_formula: totalFormula,
                client_parameter_group: clientParameterGroup,
                service_info_parameter_group: serviceInfoParameterGroup,
            },
            floor_groups: floorGroups.map((group) => {
                const totalArea =
                    Math.round(
                        group.floors.reduce(
                            (sum, floor) => sum + (Number(floor.area) || 0),
                            0
                        ) * 100
                    ) / 100;
                return {
                    id: group.id,
                    table_name: group.table_name.trim(),
                    total_area: totalArea,
                    floors: group.floors.map((floor) => ({
                        name: floor.name.trim(),
                        area: Number(floor.area) || 0,
                        description: floor.description?.trim() || null,
                    })),
                };
            }),
            services: activeServices.map((service) => {
                const assignedGroup = floorGroups.find((g) =>
                    g.assigned_service_ids?.includes(service.id)
                );
                const subtotal =
                    serviceBreakdown.find((b) => b.service.id === service.id)?.subtotal ?? 0;

                return {
                    service_id: service.id,
                    quote_floor_group_id: assignedGroup ? assignedGroup.id : null,
                    subtotal: subtotal,
                    filled_variables: serviceVariables[service.id] || {},
                };
            }),
            status: 'draft',
        };
    }, [
        isEditing,
        clientData,
        activeServices,
        serviceVariables,
        designParameters,
        floorGroups,
        availableParameters,
        totalFormula,
        clientParameterGroup,
        serviceInfoParameterGroup,
    ]);

    // Validación reactiva con Zod una vez que el usuario intentó guardar por primera vez
    useEffect(() => {
        if (hasAttemptedSubmit) {
            const payload = buildPayload();
            const paramToValidate = hasClientHeaderParam
                ? { group: clientParameterGroup, label: clientHeaderLabel }
                : null;
            const validation = validateQuoteWithZod(payload, paramToValidate);
            setErrors(validation.errors);
        }
    }, [
        hasAttemptedSubmit,
        buildPayload,
        hasClientHeaderParam,
        clientParameterGroup,
        clientHeaderLabel,
    ]);

    return (
        <>
            <Head
                title={`${isEditing ? 'Editar Cotización' : 'Nueva Cotización'} - ${quoteCode} | BIMETICA`}
            />

            {/* CONTENIDO PRINCIPAL: 2 COLUMNAS (HOJA DE COTIZACIÓN IZQUIERDA + SIDEBAR DERECHO) — OCULTO AL IMPRIMIR */}
            <main className="w-full flex-1 p-4 md:p-6 print:hidden">
                {/* MENSAJES FLASH DE RETORNO */}
                {flash?.success && (
                    <div className="mb-6 flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 shadow-xs">
                        <div className="flex items-center gap-2">
                            <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            <span>{flash.success}</span>
                        </div>
                    </div>
                )}
                {flash?.error && (
                    <div className="mb-6 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-xs font-semibold text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300 shadow-xs">
                        <div className="flex items-center gap-2">
                            <AlertCircle className="size-4 shrink-0 text-red-600 dark:text-red-400" />
                            <span>{flash.error}</span>
                        </div>
                    </div>
                )}

                {/* BANNER OPCIONAL PROVEÍDO POR LA PÁGINA PADRE (ej. aviso de parámetros inactivos en edición) */}
                {topBanner}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start w-full">
                    {/* COLUMNA IZQUIERDA: HOJA DE COTIZACIÓN ARQUITECTÓNICA (8 COLUMNAS) */}
                    <div className="order-2 lg:order-1 lg:col-span-8 bg-white text-slate-900 rounded-xl shadow-sm border border-border overflow-hidden">
                        {/* Cabecera de la Hoja a ras del borde superior redondeado */}
                        <QuoteHeader quoteCode={quoteCode} />

                        <div className="px-5 sm:px-6 py-5 bg-gradient-to-b from-slate-50/70 via-white to-slate-50/50 space-y-5">
                            {/* Ficha del Cliente */}
                            <QuoteClientCard
                                clientData={clientData}
                                onChange={updateClientField}
                                onSelectPrimaryClient={selectExistingPrimaryClient}
                                onAddAdditionalClient={addAdditionalClient}
                                onUpdateAdditionalClient={updateAdditionalClient}
                                onSelectAdditionalClient={selectExistingAdditionalClient}
                                onRemoveAdditionalClient={removeAdditionalClient}
                                enableClientSearch={!isEditing}
                                clientParameterGroup={clientParameterGroup}
                                clientParameters={clientHeaderParameters}
                                selectedClientParameterId={
                                    clientParameterGroup
                                        ? designParameters[`${clientParameterGroup}_id`]
                                        : ''
                                }
                                onClientParameterChange={(id, val, label) => {
                                    if (!clientParameterGroup) return;
                                    updateDesignParameter(`${clientParameterGroup}_id`, id);
                                    updateDesignParameter(clientParameterGroup, val);
                                    updateDesignParameter(`${clientParameterGroup}_label`, label);
                                }}
                                errors={errors}
                            />

                            {/* SECCIÓN TABLAS Y SUPERFICIES */}
                            <QuoteFloorTable
                                groups={floorGroups}
                                activeGroupId={activeGroupId}
                                activeServices={activeServices}
                                onSelectGroup={setActiveGroupId}
                                onUpdateTableName={updateTableName}
                                onDeleteGroup={deleteFloorGroup}
                                onToggleFloor={(floorId) => toggleFloor(activeGroup.id, floorId)}
                                onUpdateFloor={(floorId, field, value) =>
                                    updateFloor(activeGroup.id, floorId, field, value)
                                }
                                onRemoveFloor={(floorId) => removeFloor(activeGroup.id, floorId)}
                                onToggleServiceAssignment={(serviceId) =>
                                    toggleServiceAssignment(activeGroup.id, serviceId)
                                }
                                errors={errors}
                            />

                            {/* SEPARADOR INSTITUCIONAL */}
                            <div className="rounded-lg bg-[#fdf6e2] border border-[#fbad03]/80 px-4 py-1.5 text-center text-[10.5px] font-medium text-slate-800">
                                La empresa <strong className="text-[#002845]">BIMETICA</strong>,
                                ofrece sus servicios en:{' '}
                                <span className="font-bold text-[#002845]">
                                    {availableServices.map((s) => s.name).join(' - ')}.
                                </span>
                            </div>

                            {/* BLOQUES DE SERVICIOS EN HOJA CENTRAL */}
                            <div className="space-y-4">
                                {activeServices.map((service) => (
                                    <QuoteServiceSheetBlock
                                        key={service.id}
                                        service={service}
                                        designParameters={designParameters}
                                        availableParameters={availableParameters}
                                        serviceInfoParameterGroup={serviceInfoParameterGroup}
                                        variablesValues={serviceVariables[service.id] || {}}
                                        onChangeVariable={setServiceVariable}
                                        onRemoveService={toggleService}
                                    />
                                ))}
                            </div>

                            {/* DESGLOSE DE LA PROPUESTA */}
                            {showBreakdown && (
                                <QuoteFinancialPanel
                                    activeServices={activeServices}
                                    serviceVariables={serviceVariables}
                                    designParameters={designParameters}
                                    availableParameters={availableParameters}
                                    totalFormula={totalFormula}
                                    onClose={() => setShowBreakdown(false)}
                                />
                            )}

                        </div>

                        {/* PIE DE COTIZACIÓN INSTITUCIONAL a ras del borde inferior redondeado */}
                        <QuoteSheetFooter
                            advisorName={advisorName}
                            advisorPhone={advisorPhone}
                            quoteFooter={quoteFooter}
                        />
                    </div>

                    {/* COLUMNA DERECHA: MOTOR DE CÁLCULO (4 COLUMNAS) */}
                    <aside
                        aria-label="Motor de Cálculo"
                        className="order-1 lg:order-2 lg:col-span-4 md:sticky top-6 print:hidden space-y-4"
                    >
                        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
                            {/* Cabecera del Widget */}
                            <div className="flex items-center gap-2.5">
                                <div className="flex size-7 items-center justify-center rounded-lg bg-secondary text-secondary-foreground font-black text-sm shadow-2xs">
                                    ∑
                                </div>
                                <h2 className="font-bold text-foreground text-sm tracking-tight">
                                    Motor de Cálculo
                                </h2>
                            </div>

                            {/* SELECTOR MULTISELECT DE SERVICIOS */}
                            <div className="border-t border-border pt-4">
                                <QuoteServicesSelector
                                    servicesCatalog={availableServices}
                                    selectedServiceIds={selectedServiceIds}
                                    onToggleService={toggleService}
                                    errorMessage={errors['services']}
                                />
                            </div>

                            {/* CONTROLES DE TABLAS DE PLANTAS */}
                            <div className="border-t border-border pt-4 space-y-3">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                                        <Layers className="size-3.5 text-secondary" />
                                        <span>TABLAS DE PLANTAS:</span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={addFloorGroup}
                                        className="text-[10px] bg-primary-950 hover:bg-primary-900 text-white px-2 py-1 rounded font-bold flex items-center gap-1 transition-colors cursor-pointer shadow-2xs"
                                        title="Crear una nueva tabla de superficies independiente"
                                    >
                                        <Plus className="size-2.5 text-secondary" />
                                        <span>Nueva tabla</span>
                                    </button>
                                </div>

                                {/* Listado de todas las tablas registradas con sus m² */}
                                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-0.5">
                                    {floorGroups.map((group) => {
                                        const isCurrentActive = group.id === activeGroup.id;
                                        const groupArea =
                                            Math.round(
                                                group.floors.reduce((sum, f) => {
                                                    if (!f.isActive) return sum;
                                                    return sum + (parseFloat(String(f.area)) || 0);
                                                }, 0) * 100
                                            ) / 100;

                                        return (
                                            <button
                                                key={group.id}
                                                type="button"
                                                onClick={() => setActiveGroupId(group.id)}
                                                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-[11px] transition-colors cursor-pointer text-left border ${isCurrentActive
                                                        ? 'bg-primary-950 text-white border-primary-950 shadow-2xs font-bold'
                                                        : 'bg-muted/40 hover:bg-muted text-foreground border-border/60'
                                                    }`}
                                                title={`Seleccionar ${group.table_name} como tabla activa`}
                                            >
                                                <div className="flex items-center gap-1.5 truncate">
                                                    <span
                                                        className={`size-1.5 rounded-full ${isCurrentActive
                                                                ? 'bg-secondary'
                                                                : 'bg-muted-foreground/50'
                                                            }`}
                                                    />
                                                    <span className="truncate">
                                                        {group.table_name}
                                                    </span>
                                                    {isCurrentActive && (
                                                        <span className="text-[9px] text-secondary font-black uppercase tracking-wider ml-1">
                                                            (Activa)
                                                        </span>
                                                    )}
                                                </div>
                                                <span
                                                    className={`font-mono font-bold shrink-0 ml-2 ${isCurrentActive
                                                            ? 'text-secondary'
                                                            : 'text-muted-foreground'
                                                        }`}
                                                >
                                                    {groupArea} m²
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>

                                {/* Botones de acción para insertar niveles en la tabla activa */}
                                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                                    <button
                                        type="button"
                                        onClick={() => addFloorType(activeGroup.id, 'planta')}
                                        className="flex-1 min-w-0 text-[11px] bg-secondary text-secondary-foreground hover:bg-amber-400 px-2.5 py-1.5 rounded-md font-bold flex items-center justify-center gap-1 shadow-2xs transition-colors cursor-pointer"
                                        title="Agregar planta a la tabla activa (ej. 01° PLANTA, 02° PLANTA...)"
                                    >
                                        <Plus className="size-3 shrink-0" />
                                        <span>Planta</span>
                                        <ChevronUp className="size-3 shrink-0" />
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => addFloorType(activeGroup.id, 'subsuelo')}
                                        className="flex-1 min-w-0 text-[11px] bg-slate-700 text-white hover:bg-slate-600 px-2.5 py-1.5 rounded-md font-bold flex items-center justify-center gap-1 shadow-2xs transition-colors cursor-pointer"
                                        title="Agregar subsuelo a la tabla activa (ej. 01° SUBSUELO...)"
                                    >
                                        <Plus className="size-3 shrink-0" />
                                        <span>Subsuelo</span>
                                        <ChevronDown className="size-3 shrink-0" />
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => addFloorType(activeGroup.id, 'terraza')}
                                        className="w-full text-[11px] bg-[#2684a8] text-white hover:bg-[#1f6b8a] px-2.5 py-1.5 rounded-md font-bold flex items-center justify-center gap-1 shadow-2xs transition-colors cursor-pointer"
                                        title="Agregar terraza a la tabla activa (ej. 01° TERRAZA...)"
                                    >
                                        <Plus className="size-3 shrink-0" />
                                        <span>Terraza</span>
                                    </button>
                                </div>
                            </div>

                            {/* PARÁMETROS RESTANTES EN EL MOTOR */}
                            {asideParameters.length > 0 && (
                                <div className="border-t border-border pt-4">
                                    <QuoteDesignParameters
                                        values={designParameters}
                                        availableParameters={asideParameters}
                                        onChange={updateDesignParameter}
                                    />
                                </div>
                            )}

                            {/* ACCIONES: GUARDAR/ACTUALIZAR, IMPRIMIR Y WHATSAPP */}
                            <div className="border-t border-border pt-4 space-y-2">
                                <QuoteSaveButton
                                    buildPayload={buildPayload}
                                    errors={errors}
                                    setErrors={setErrors}
                                    hasAttemptedSubmit={hasAttemptedSubmit}
                                    setHasAttemptedSubmit={setHasAttemptedSubmit}
                                    requiredClientParam={requiredClientParam}
                                    editingQuoteId={editingQuoteId}
                                />

                                <button
                                    type="button"
                                    onClick={() => window.print()}
                                    className="w-full bg-[#00253d] hover:bg-[#003e65] text-white font-bold h-9.5 text-xs rounded-lg shadow-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                                    title="Imprimir cotización o guardar como PDF"
                                >
                                    <Printer className="size-4 text-secondary" />
                                    <span>Imprimir / Guardar como PDF</span>
                                </button>

                                {/* ENLACES SUTILES: DESGLOSAR PROPUESTA Y MOSTRAR MONTO TOTAL */}
                                <div className="flex items-center justify-between gap-2 pt-0.5">
                                    <button
                                        type="button"
                                        onClick={() => setShowBreakdown((prev) => !prev)}
                                        className="text-[11px] text-muted-foreground/60 hover:text-foreground/60 inline-flex items-center gap-1.5 transition-colors cursor-pointer font-medium py-0.5"
                                        title={
                                            showBreakdown
                                                ? 'Ocultar desglose de la propuesta'
                                                : 'Desglosar propuesta'
                                        }
                                    >
                                        {showBreakdown ? (
                                            <>
                                                <EyeOff className="size-3.5" />
                                                <span>Ocultar desglose</span>
                                            </>
                                        ) : (
                                            <>
                                                <Eye className="size-3.5" />
                                                <span>Desglosar propuesta</span>
                                            </>
                                        )}
                                    </button>

                                    <label
                                        className="text-[11px] text-muted-foreground/60 hover:text-foreground/60 inline-flex items-center gap-1.5 transition-colors cursor-pointer font-medium py-0.5 border-b border-dotted border-muted-foreground/40 select-none"
                                        title="Mostrar u ocultar el recuadro de Monto Total al imprimir o exportar PDF"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={showPrintTotal}
                                            onChange={(e) => setShowPrintTotal(e.target.checked)}
                                            className="size-3 rounded-md accent-primary/50 cursor-pointer"
                                        />
                                        <span>Monto Total</span>
                                    </label>
                                </div>
                            </div>
                        </div>
                    </aside>
                </div>
            </main>

            {/* HOJA DE IMPRESIÓN ESTRICTA: SOLO VISIBLE AL IMPRIMIR */}
            <div className="hidden print:block w-full">
                <QuotePrintSheet
                    quoteCode={quoteCode}
                    clientData={clientData}
                    designParameters={designParameters}
                    availableParameters={availableParameters}
                    floorGroups={floorGroups}
                    activeServices={activeServices}
                    catalogServiceNames={availableServices.map((s) => s.name)}
                    serviceVariables={serviceVariables}
                    advisorName={advisorName}
                    advisorPhone={advisorPhone}
                    totalFormula={totalFormula}
                    clientParameterGroup={clientParameterGroup}
                    serviceInfoParameterGroup={serviceInfoParameterGroup}
                    showTotalAmount={showPrintTotal}
                    quoteFooter={quoteFooter}
                />
            </div>
        </>
    );
}
