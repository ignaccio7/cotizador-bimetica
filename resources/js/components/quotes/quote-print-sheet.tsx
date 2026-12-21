import { Globe, MapPin, Phone } from 'lucide-react';
import type { QuoteFooterConfig } from '@/components/configurations/quote-footer-settings-card';
import { BimeticaPaymentQr } from '@/components/quotes/bimetica-payment-qr';
import { BimeticaSocialLinks } from '@/components/quotes/bimetica-social-links';
import type { ClientData } from '@/components/quotes/quote-client-card';
import { calculateQuoteBreakdown } from '@/components/quotes/quote-financial-panel';
import type { FloorGroupItem } from '@/components/quotes/quote-floor-table';
import {
    evaluateServiceInfoOptions,
    evaluateServiceScopeAndFormulas,
    type FormulaItem,
    type ParameterItem,
    type ServiceInfoColumnData,
    type ServiceItem,
    type VariableItem,
} from '@/lib/quote-services';

export type DesignParameters = Record<string, string>;

interface QuotePrintSheetProps {
    quoteCode: string;
    clientData: ClientData;
    floorGroups: FloorGroupItem[];
    activeServices: ServiceItem[];
    catalogServiceNames?: string[];
    serviceVariables?: Record<number, Record<string, string>>;
    designParameters?: DesignParameters;
    availableParameters?: ParameterItem[];
    advisorName?: string;
    advisorPhone?: string;
    quoteDate?: string;
    savedTotalAmount?: number;
    beforeFooterSlot?: React.ReactNode;
    totalFormula?: string;
    clientParameterGroup?: string;
    serviceInfoParameterGroup?: string;
    showTotalAmount?: boolean;
    quoteFooter?: QuoteFooterConfig;
}

type MetricColumn =
    | { kind: 'variable'; variable: VariableItem }
    | { kind: 'parameter'; group: string; label: string; items: ParameterItem[] }
    | { kind: 'formula'; formula: FormulaItem };

/**
 * Pestaña corporativa azul marino con remate diagonal dorado (identidad Bimetica).
 */
function SectionTabHeader({ title }: { title: string }) {
    return (
        <div className="flex items-stretch">
            <div className="bg-[#002845] text-white font-black uppercase text-[11px] tracking-wider px-4 py-1.5 rounded-br-md">
                {title}
            </div>
            <div
                className="w-3 bg-[#fbad03] -ml-1"
                style={{ clipPath: 'polygon(35% 0, 100% 100%, 0 100%)' }}
                aria-hidden="true"
            />
        </div>
    );
}

/**
 * Tarjeta independiente de tabla de plantas/niveles con pestaña corporativa azul/dorado.
 */
function FloorTablePrintCard({ group }: { group: FloorGroupItem }) {
    const activeFloors = group.floors.filter((f) => f.isActive);
    const totalArea =
        Math.round(
            activeFloors.reduce(
                (sum, f) => sum + (parseFloat(String(f.area)) || 0),
                0
            ) * 100
        ) / 100;

    const isLargeTable = activeFloors.length > 10;

    return (
        <div
            className={`rounded-xl border border-[#003e65]/45 bg-white shadow-2xs overflow-hidden ${
                isLargeTable ? 'print:overflow-visible' : 'break-inside-avoid'
            }`}
        >
            <div className="bg-white border-b border-slate-200 break-after-avoid">
                <SectionTabHeader title={group.table_name} />
            </div>

            <table className="w-full border-collapse text-[10.5px]">
                <thead className="print:table-header-group">
                    <tr className="bg-slate-100/90 text-[#002845] border-b border-slate-300">
                        <th className="px-3.5 py-1.5 font-black text-left uppercase tracking-wider w-36 border-r border-slate-200">
                            NIVEL / PLANTA
                        </th>
                        <th className="px-3.5 py-1.5 font-black text-left uppercase tracking-wider border-r border-slate-200">
                            DESCRIPCIÓN
                        </th>
                        <th className="px-3.5 py-1.5 font-black text-center uppercase tracking-wider w-20">
                            M2
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {activeFloors.length > 0 ? (
                        activeFloors.map((floor) => (
                            <tr
                                key={floor.id}
                                className="border-b border-slate-200 break-inside-avoid"
                            >
                                <td className="px-3.5 py-1.5 font-bold text-slate-800 whitespace-nowrap border-r border-slate-200">
                                    {floor.name}
                                </td>
                                <td className="px-3.5 py-1.5 text-slate-700 border-r border-slate-200">
                                    {floor.description || '—'}
                                </td>
                                <td className="px-3.5 py-1.5 text-center font-mono font-bold text-slate-900">
                                    {floor.area ? Number(floor.area).toLocaleString('es-BO') : '0'}
                                </td>
                            </tr>
                        ))
                    ) : (
                        <tr className="border-b border-slate-200">
                            <td
                                colSpan={3}
                                className="px-3.5 py-1.5 text-center text-slate-500 italic"
                            >
                                Sin niveles configurados
                            </td>
                        </tr>
                    )}
                    <tr className="bg-[#fdf6e2] break-inside-avoid">
                        <td
                            colSpan={2}
                            className="px-3.5 py-1.5 font-black uppercase tracking-wider text-[#002845] border-r border-slate-200"
                        >
                            TOTAL M2 ({group.table_name})
                        </td>
                        <td className="px-3.5 py-1.5 text-center font-mono font-black text-[#002845]">
                            {totalArea.toLocaleString('es-BO')}
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    );
}

/**
 * Tarjeta arquitectónica por servicio:
 * cabecera azul/dorado + barra de métricas/modalidad + descripción de entregables.
 */
function ServicePrintCard({
    service,
    serviceVariables,
    designParameters = {},
    availableParameters = [],
    serviceInfoParameterGroup = '',
}: {
    service: ServiceItem;
    serviceVariables: Record<number, Record<string, string>>;
    designParameters?: DesignParameters;
    availableParameters?: ParameterItem[];
    serviceInfoParameterGroup?: string;
}) {
    const varValues = serviceVariables[service.id] || {};
    const { values, referencedServiceParamGroups, formulaEvaluations } =
        evaluateServiceScopeAndFormulas(
            service,
            designParameters,
            availableParameters,
            varValues,
            serviceInfoParameterGroup
        );

    const metricColumns: MetricColumn[] = [];
    const seenVarNames = new Set<string>();
    const seenParamGroups = new Set<string>();

    service.formulas?.forEach((formula) => {
        formula.variables
            ?.filter((v) => v.type === 'dynamic')
            .forEach((v) => {
                if (!seenVarNames.has(v.name)) {
                    seenVarNames.add(v.name);
                    metricColumns.push({ kind: 'variable', variable: v });
                }
            });

        referencedServiceParamGroups.forEach((pg) => {
            const regex = new RegExp(`\\b${pg.group}\\b`, 'i');
            if (regex.test(formula.expression) && !seenParamGroups.has(pg.group)) {
                seenParamGroups.add(pg.group);
                metricColumns.push({
                    kind: 'parameter',
                    group: pg.group,
                    label: pg.label,
                    items: pg.items,
                });
            }
        });

        if (formula.is_visible !== false) {
            metricColumns.push({ kind: 'formula', formula });
        }
    });

    let infoColumn: ServiceInfoColumnData | null = null;
    if (metricColumns.length > 0 && serviceInfoParameterGroup) {
        const formulasList = service.formulas || [];
        const subtotalFormula =
            formulasList.find((f) => f.is_subtotal) ??
            [...formulasList].reverse().find((f) => f.is_visible !== false) ??
            (formulasList.length > 0 ? formulasList[formulasList.length - 1] : null);
        const subtotalEval = subtotalFormula
            ? formulaEvaluations[subtotalFormula.id ?? subtotalFormula.name]
            : undefined;
        const serviceSubtotal =
            subtotalEval?.success && subtotalEval.isNumeric
                ? Number(subtotalEval.result) || 0
                : 0;
        const subtotalReady = Boolean(subtotalEval?.success && subtotalEval.isNumeric);

        infoColumn = evaluateServiceInfoOptions(
            serviceInfoParameterGroup,
            availableParameters,
            values,
            serviceSubtotal,
            subtotalReady
        );
    }

    return (
        <div className="rounded-xl border border-[#003e65]/45 bg-white shadow-2xs overflow-hidden break-inside-avoid">
            {/* Cabecera del servicio */}
            <div className="bg-white border-b border-slate-200">
                <SectionTabHeader title={service.name} />
            </div>

            {/* Franja horizontal de métricas técnicas + Modalidad de Pago */}
            {(metricColumns.length > 0 || infoColumn) && (
                <div className="bg-slate-100/80 border-b border-slate-300 flex flex-wrap sm:flex-nowrap items-stretch divide-y sm:divide-y-0 sm:divide-x divide-slate-300 text-[10.5px]">
                    {metricColumns.map((col) => {
                        if (col.kind === 'variable') {
                            const v = col.variable;
                            const val =
                                varValues[v.name] ??
                                v.default_value ??
                                (v.value_type === 'string' ? '' : '0');

                            return (
                                <div
                                    key={`card-var-${v.name}`}
                                    className="px-3.5 py-2 flex-1 min-w-[76px] flex flex-col items-center justify-center text-center"
                                >
                                    <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-600">
                                        {v.name}:
                                    </span>
                                    <span className="font-mono font-black text-xs text-slate-900 mt-0.5">
                                        {val || (v.value_type === 'string' ? '—' : '0')}
                                    </span>
                                </div>
                            );
                        }

                        if (col.kind === 'parameter') {
                            const selectedVal =
                                varValues[col.group] !== undefined && varValues[col.group] !== ''
                                    ? String(varValues[col.group])
                                    : String(col.items[0]?.value ?? '0');
                            const selectedOpt =
                                col.items.find((item) => String(item.value) === String(selectedVal)) ??
                                col.items[0];

                            return (
                                <div
                                    key={`card-param-${col.group}`}
                                    className="px-3.5 py-2 flex-1 min-w-[100px] flex flex-col items-center justify-center text-center"
                                >
                                    <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-600">
                                        {col.label}:
                                    </span>
                                    <span className="font-bold text-[11px] text-slate-900 mt-0.5">
                                        {selectedOpt ? selectedOpt.name : '—'}
                                    </span>
                                    {selectedOpt?.description && (
                                        <span className="text-[8.5px] text-slate-600 leading-tight mt-0.5">
                                            {selectedOpt.description}
                                        </span>
                                    )}
                                </div>
                            );
                        }

                        const f = col.formula;
                        const evaluation = formulaEvaluations[f.id ?? f.name] ?? {
                            success: false,
                            isNumeric: false,
                            result: 0,
                            formattedResult: '0',
                            intermediateResults: {},
                        };
                        const displayResult = evaluation.success
                            ? evaluation.isNumeric !== false && typeof evaluation.result === 'number'
                                ? `Bs. ${evaluation.result.toLocaleString('en-US', {
                                      minimumFractionDigits: f.is_subtotal ? 2 : 0,
                                      maximumFractionDigits: 2,
                                  })}`
                                : String(evaluation.result)
                            : 'Bs. —';

                        return (
                            <div
                                key={`card-form-${f.name}`}
                                className="px-3.5 py-2 flex-1 min-w-[105px] flex flex-col items-center justify-center text-center"
                            >
                                <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-600">
                                    {f.name}:
                                </span>
                                <span
                                    className={`font-mono font-black mt-0.5 whitespace-nowrap ${
                                        f.is_subtotal
                                            ? 'text-[13px] text-[#002845]'
                                            : 'text-xs text-slate-900'
                                    }`}
                                >
                                    {displayResult}
                                </span>
                            </div>
                        );
                    })}

                    {infoColumn && (
                        <div className="px-3.5 py-2 flex-[2.4] min-w-[200px] flex flex-col justify-center">
                            <span className="text-[9.5px] font-bold uppercase tracking-wider text-[#002845]">
                                {infoColumn.label}:
                            </span>
                            <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[10px] leading-snug text-slate-800">
                                {infoColumn.options.map((opt, idx) => (
                                    <span key={opt.id} className="inline-flex items-baseline gap-1">
                                        {idx > 0 && (
                                            <span className="text-slate-400 font-normal mr-1">|</span>
                                        )}
                                        <span className="font-semibold text-slate-900">
                                            {opt.isText ? opt.name : `${opt.name}:`}
                                        </span>
                                        {!opt.isText && (
                                            <span className="font-mono font-black text-[#002845] whitespace-nowrap">
                                                {opt.amount !== null
                                                    ? `Bs. ${opt.amount.toLocaleString('en-US', {
                                                          minimumFractionDigits: 2,
                                                          maximumFractionDigits: 2,
                                                      })}`
                                                    : '—'}
                                            </span>
                                        )}
                                        {opt.description && (
                                            <span className="text-[9.5px] text-slate-600">
                                                ({opt.description.replace(/\n+/g, ', ')})
                                            </span>
                                        )}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Descripción de entregables */}
            <div className="px-4 py-2.5 bg-white text-[10px] leading-relaxed text-slate-800">
                <div className="font-black uppercase tracking-wide text-[#002845] mb-0.5 text-[9.5px]">
                    DESCRIPCIÓN DE ENTREGABLES:
                </div>
                <p className="whitespace-pre-line">{service.description || 'Sin descripción.'}</p>
            </div>
        </div>
    );
}

export function QuotePrintSheet({
    quoteCode,
    clientData,
    floorGroups,
    activeServices,
    catalogServiceNames,
    serviceVariables = {},
    designParameters = {},
    availableParameters = [],
    advisorName = 'Asesor Bimetica',
    advisorPhone = '71212168',
    quoteDate,
    savedTotalAmount,
    beforeFooterSlot,
    totalFormula = 'services_subtotal',
    clientParameterGroup = '',
    serviceInfoParameterGroup = '',
    showTotalAmount = true,
    quoteFooter,
}: QuotePrintSheetProps) {
    const bankHolder = quoteFooter?.bank_holder || 'BIMETICA S.R.L.';
    const bankAccounts = quoteFooter?.bank_accounts ?? [
        { bank: 'Banco Unión (Bs.):', number: '100000458921 (Cta. Cte.)' },
        { bank: 'Banco BCP (Bs.):', number: '201-5098234-3-12 (Cta. Ahorros)' },
    ];
    const qrTitle = quoteFooter?.qr_title || 'QR SIMPLE';
    const qrSubtitle = quoteFooter?.qr_subtitle ?? 'Bimetica S.R.L.';
    const qrImage = quoteFooter?.qr_image_base64 || null;
    const signatureTitle = quoteFooter?.signature_title || 'FIRMA ASESOR COMERCIAL';
    const effectivePhone = quoteFooter?.signature_phone || advisorPhone;
    const displayDate =
        quoteDate ||
        new Date().toLocaleDateString('es-BO', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
        });

    const clientHeaderParam = clientParameterGroup
        ? (availableParameters || []).find(
              (p) => p.scope === 'global' && p.group === clientParameterGroup
          )
        : undefined;
    const hasClientHeaderParam = Boolean(clientHeaderParam);
    const clientParamHeaderLabel = clientHeaderParam?.group_label?.toUpperCase() ?? '';

    const groupsMap = new Map<string, { group: string; group_label: string }>();
    (availableParameters || []).forEach((param) => {
        if (
            param.scope === 'global' &&
            param.group !== clientParameterGroup &&
            !groupsMap.has(param.group)
        ) {
            groupsMap.set(param.group, {
                group: param.group,
                group_label: param.group_label ?? param.group,
            });
        }
    });
    const printParamGroups = Array.from(groupsMap.values());

    const {
        servicesSubtotal,
        appliedTotalParameters,
        totalAmount: calculatedTotalAmount,
    } = calculateQuoteBreakdown(
        activeServices,
        serviceVariables,
        designParameters,
        availableParameters,
        totalFormula
    );
    const totalAmount = savedTotalAmount !== undefined ? savedTotalAmount : calculatedTotalAmount;

    // Secuencia relacional: primero cada tabla de plantas y debajo sus servicios asignados
    const printedServiceIds = new Set<number>();

    const groupBlocks = floorGroups.map((group) => {
        const associatedServices = activeServices.filter(
            (s) => (group.assigned_service_ids || []).includes(s.id) && !printedServiceIds.has(s.id)
        );
        associatedServices.forEach((s) => printedServiceIds.add(s.id));

        return {
            group,
            services: associatedServices,
        };
    });

    const groupsWithServices = groupBlocks.filter((b) => b.services.length > 0);
    const groupsWithoutServices = groupBlocks.filter((b) => b.services.length === 0);
    const unassignedServices = activeServices.filter((s) => !printedServiceIds.has(s.id));

    const extraClients = (clientData.additionalClients ?? []).filter(
        (extra) => extra.fullName.trim() !== ''
    );

    const designParamsSummary = printParamGroups
        .map((group) => {
            const val = designParameters[`${group.group}_label`] || designParameters[group.group] || '—';
            return `${group.group_label.toUpperCase()}: ${val.toUpperCase()}`;
        })
        .join('  |  ');

    const headerBanner = (
        <div className="bg-gradient-to-r from-[#071526] via-[#002845] to-[#003e65] text-white px-7 py-4 print:py-0 print:h-[96px] print:flex print:items-center border-b-4 border-[#fbad03]">
            <div className="w-full flex items-center justify-between gap-4">
                <div className="flex items-center">
                    <img
                        src="/bimetica_logo_blanco.png"
                        alt="Bimetica — Diseño y Construcción"
                        className="h-12 w-auto object-contain"
                    />
                </div>
                <div className="text-right leading-tight">
                    <h1 className="text-2xl font-black tracking-wider uppercase text-white">
                        COTIZACIÓN
                    </h1>
                    <div className="text-xs font-bold uppercase tracking-wider text-white/95 font-mono mt-0.5">
                        EXPEDIENTE Nº {quoteCode}
                    </div>
                    <div className="text-[10px] text-white/80 font-medium mt-0.5">
                        La Paz, Bolivia - Fecha: {displayDate} | Vigencia: 7 días calendario
                    </div>
                </div>
            </div>
        </div>
    );

    const footerBanner = (
        <div className="bg-[#071526] text-white/90 border-t-[3px] border-[#fbad03] px-6 py-2.5 print:py-0 print:h-[52px] print:flex print:flex-col print:justify-center text-[9.5px] text-center space-y-1">
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-0.5">
                <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3 text-[#fbad03]" />
                    <span>
                        Dirección: Av. 16 de Julio, Edif. San Pablo, Piso 5, Of. 506, La Paz, Bolivia
                    </span>
                </span>
                <a
                    href="https://bimetica.com.bo/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:underline"
                >
                    <Globe className="size-3 text-[#fbad03]" />
                    <span>bimetica.com.bo</span>
                </a>
                {effectivePhone && (
                    <span className="inline-flex items-center gap-1">
                        <Phone className="size-3 text-[#fbad03]" />
                        <span>
                            {effectivePhone.startsWith('+')
                                ? effectivePhone
                                : `+591 ${effectivePhone}`}
                        </span>
                    </span>
                )}
            </div>
            <BimeticaSocialLinks variant="footer" />
        </div>
    );

    return (
        <div className="quote-print-sheet w-full bg-white text-slate-900 font-sans text-xs leading-normal">
            {/* Membrete superior y pie de página fijos en TODAS las páginas al imprimir */}
            <div className="hidden print:block print:fixed print:top-0 print:left-0 print:right-0 print:z-20">
                {headerBanner}
            </div>
            <div className="hidden print:block print:fixed print:bottom-0 print:left-0 print:right-0 print:z-20">
                {footerBanner}
            </div>

            {/* Estructura de tabla: en pantalla muestra membrete/pie normales; en impresión reserva espacio exacto en cada página */}
            <table className="w-full border-collapse">
                <thead>
                    <tr>
                        <th className="p-0 font-normal text-left">
                            <div className="print:hidden">{headerBanner}</div>
                            <div className="hidden print:block h-[116px]" aria-hidden="true" />
                        </th>
                    </tr>
                </thead>

                {/* ── CUERPO PRINCIPAL DE LA COTIZACIÓN ── */}
                <tbody>
                    <tr>
                        <td className="px-7 py-5 print:py-1 align-top bg-gradient-to-b from-slate-50/70 via-white to-slate-50/50">
                            <div className="space-y-4">
                                {/* 1. TARJETA: DATOS DEL CLIENTE Y PROYECTO */}
                                <div className="rounded-xl border border-[#003e65]/45 bg-white shadow-2xs overflow-hidden break-inside-avoid">
                                    <div className="border-b border-slate-200">
                                        <SectionTabHeader title="DATOS DEL CLIENTE Y PROYECTO" />
                                    </div>

                                    <div className="divide-y divide-slate-200 text-[11px]">
                                        {/* Propietario principal */}
                                        <div className="grid grid-cols-12">
                                            <div className="col-span-7 px-3.5 py-1.5 flex items-baseline gap-2 border-r border-slate-200">
                                                <span className="font-bold text-slate-700 uppercase shrink-0">
                                                    {extraClients.length > 0
                                                        ? 'PROPIETARIO 1:'
                                                        : 'PROPIETARIO/S:'}
                                                </span>
                                                <span className="font-bold text-slate-950 uppercase">
                                                    {clientData.fullName || '—'}
                                                </span>
                                            </div>
                                            <div className="col-span-5 px-3.5 py-1.5 flex items-baseline gap-2">
                                                <span className="font-bold text-slate-700 uppercase shrink-0">
                                                    Nº CELULAR:
                                                </span>
                                                <span className="font-mono font-bold text-slate-950">
                                                    {clientData.phone || '—'}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Clientes adicionales al mismo nivel */}
                                        {extraClients.map((extra, idx) => (
                                            <div key={idx} className="grid grid-cols-12">
                                                <div className="col-span-7 px-3.5 py-1.5 flex items-baseline gap-2 border-r border-slate-200">
                                                    <span className="font-bold text-slate-700 uppercase shrink-0">
                                                        PROPIETARIO {idx + 2}:
                                                    </span>
                                                    <span className="font-bold text-slate-950 uppercase">
                                                        {extra.fullName}
                                                    </span>
                                                </div>
                                                <div className="col-span-5 px-3.5 py-1.5 flex items-baseline gap-2">
                                                    <span className="font-bold text-slate-700 uppercase shrink-0">
                                                        Nº CELULAR:
                                                    </span>
                                                    <span className="font-mono font-bold text-slate-950">
                                                        {extra.phone || '—'}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}

                                        {/* Dirección y Lugar del Proyecto */}
                                        <div className="grid grid-cols-12">
                                            <div
                                                className={`${
                                                    hasClientHeaderParam ? 'col-span-7 border-r border-slate-200' : 'col-span-12'
                                                } px-3.5 py-1.5 flex items-baseline gap-2`}
                                            >
                                                <span className="font-bold text-slate-700 uppercase shrink-0">
                                                    DIRECCIÓN:
                                                </span>
                                                <span className="font-bold text-slate-950 uppercase">
                                                    {clientData.address || '—'}
                                                </span>
                                            </div>
                                            {hasClientHeaderParam && (
                                                <div className="col-span-5 px-3.5 py-1.5 flex items-baseline gap-2">
                                                    <span className="font-bold text-slate-700 uppercase shrink-0">
                                                        {clientParamHeaderLabel}:
                                                    </span>
                                                    <span className="font-bold text-slate-950 uppercase">
                                                        {designParameters[`${clientParameterGroup}_label`] ||
                                                            designParameters[clientParameterGroup] ||
                                                            '—'}
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Parámetros de Diseño dinámicos */}
                                        {printParamGroups.length > 0 && (
                                            <div className="px-3.5 py-1.5 flex flex-wrap items-baseline gap-2">
                                                <span className="font-bold text-slate-700 uppercase shrink-0">
                                                    PARÁMETROS DE DISEÑO:
                                                </span>
                                                <span className="font-semibold text-slate-900 uppercase">
                                                    {designParamsSummary}
                                                </span>
                                            </div>
                                        )}
                                    </div>

                                    {/* Franja institucional dorada al pie de la tarjeta */}
                                    {(catalogServiceNames && catalogServiceNames.length > 0
                                        ? catalogServiceNames
                                        : activeServices.map((s) => s.name)
                                    ).length > 0 && (
                                        <div className="bg-[#fdf6e2] border-t-2 border-[#fbad03] px-4 py-1.5 text-center text-[10.5px] font-medium text-slate-800">
                                            La empresa <strong className="text-[#002845]">BIMETICA</strong>,
                                            ofrece sus servicios en:{' '}
                                            <span className="font-bold text-[#002845]">
                                                {(catalogServiceNames &&
                                                catalogServiceNames.length > 0
                                                    ? catalogServiceNames
                                                    : activeServices.map((s) => s.name)
                                                ).join(' - ')}
                                                .
                                            </span>
                                        </div>
                                    )}
                                </div>

                                {/* 2. SECUENCIA: PRIMERO TARJETA DE TABLA DE PLANTAS, LUEGO SUS TARJETAS DE SERVICIOS */}
                                <div className="space-y-4">
                                    {groupsWithServices.map(({ group, services }) => (
                                        <div key={group.id} className="space-y-3">
                                            <FloorTablePrintCard group={group} />

                                            {services.map((service) => (
                                                <ServicePrintCard
                                                    key={service.id}
                                                    service={service}
                                                    serviceVariables={serviceVariables}
                                                    designParameters={designParameters}
                                                    availableParameters={availableParameters}
                                                    serviceInfoParameterGroup={
                                                        serviceInfoParameterGroup
                                                    }
                                                />
                                            ))}
                                        </div>
                                    ))}

                                    {/* Tablas de plantas sin servicios asignados */}
                                    {groupsWithoutServices.map(({ group }) => (
                                        <FloorTablePrintCard key={group.id} group={group} />
                                    ))}

                                    {/* Servicios independientes (sin tabla de plantas asignada) */}
                                    {unassignedServices.map((service) => (
                                        <ServicePrintCard
                                            key={service.id}
                                            service={service}
                                            serviceVariables={serviceVariables}
                                            designParameters={designParameters}
                                            availableParameters={availableParameters}
                                            serviceInfoParameterGroup={serviceInfoParameterGroup}
                                        />
                                    ))}
                                </div>

                                {/* 3. MONTO TOTAL (PÍLDORA AZUL + DORADO) */}
                                {showTotalAmount && totalAmount > 0 && (
                                    <div className="flex flex-col items-end gap-1.5 break-inside-avoid pt-1">
                                        {(servicesSubtotal !== totalAmount ||
                                            appliedTotalParameters.length > 0) && (
                                            <div className="text-[10px] text-slate-600 flex flex-wrap items-center justify-end gap-x-3 gap-y-0.5">
                                                <span>
                                                    Subtotal Servicios:{' '}
                                                    <strong className="font-mono text-slate-800">
                                                        Bs.{' '}
                                                        {servicesSubtotal.toLocaleString('en-US', {
                                                            minimumFractionDigits: 2,
                                                            maximumFractionDigits: 2,
                                                        })}
                                                    </strong>
                                                </span>
                                                {appliedTotalParameters.map((param) => (
                                                    <span key={param.group}>
                                                        {param.label}:{' '}
                                                        <strong className="font-mono text-slate-800">
                                                            {param.name}
                                                        </strong>
                                                    </span>
                                                ))}
                                            </div>
                                        )}

                                        <div className="inline-flex items-stretch rounded-lg overflow-hidden shadow-xs border border-[#002845]">
                                            <div className="bg-[#002845] text-white font-black uppercase tracking-wider text-xs px-4 py-2 flex items-center">
                                                MONTO TOTAL:
                                            </div>
                                            <div className="bg-gradient-to-r from-[#fbad03] to-[#eca000] text-[#071526] font-mono font-black text-sm px-4 py-2 flex items-center">
                                                Bs.{' '}
                                                {totalAmount.toLocaleString('en-US', {
                                                    minimumFractionDigits: 2,
                                                    maximumFractionDigits: 2,
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Slot opcional para Desglose interactivo en pantalla (oculto al imprimir) */}
                                {beforeFooterSlot}

                                {/* 4. SECCIÓN DE CIERRE: CUENTAS, QR Y FIRMA */}
                                <div className="pt-2 border-t border-slate-200 break-inside-avoid">
                                    <div className="grid grid-cols-12 gap-4 items-end">
                                        {/* Cuentas Bancarias Habilitadas */}
                                        <div className="col-span-5 rounded-lg border border-slate-300 bg-white overflow-hidden shadow-2xs">
                                            <div className="bg-[#002845] text-white text-[9.5px] font-black uppercase tracking-wider px-3 py-1">
                                                CUENTAS BANCARIAS HABILITADAS
                                            </div>
                                            <div className="px-3 py-2 text-[9.5px] space-y-0.5 text-slate-700 leading-snug">
                                                {bankAccounts.map((acc, idx) => (
                                                    <div key={idx} className="flex justify-between gap-2">
                                                        <span className="font-bold text-slate-900">
                                                            {acc.bank}
                                                        </span>
                                                        <span className="font-mono text-right">
                                                            {acc.number}
                                                        </span>
                                                    </div>
                                                ))}
                                                <div className="flex justify-between gap-2 pt-0.5">
                                                    <span className="font-bold text-slate-900">
                                                        Titular:
                                                    </span>
                                                    <span className="font-bold text-[#002845]">
                                                        {bankHolder}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Pago QR / Transferencia */}
                                        <div className="col-span-4 rounded-lg border border-slate-300 bg-white overflow-hidden shadow-2xs">
                                            <div className="bg-[#002845] text-white text-[9.5px] font-black uppercase tracking-wider px-3 py-1">
                                                PAGO QR / TRANSFERENCIA
                                            </div>
                                            <div className="px-3 py-1.5 flex items-center gap-2.5">
                                                {qrImage ? (
                                                    <img
                                                        src={qrImage}
                                                        alt={qrTitle}
                                                        className="size-12 object-contain shrink-0 rounded bg-white"
                                                    />
                                                ) : (
                                                    <BimeticaPaymentQr size={44} />
                                                )}
                                                <div className="text-[9.5px] leading-tight">
                                                    <div className="font-black text-[#002845]">
                                                        {qrTitle}
                                                    </div>
                                                    {qrSubtitle && (
                                                        <div className="text-slate-600 font-medium">
                                                            {qrSubtitle}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Firma Asesor Comercial */}
                                        <div className="col-span-3 text-center px-2 pb-1">
                                            <div className="border-t border-slate-500 pt-1.5 text-[9.5px] leading-tight">
                                                <div className="font-black uppercase text-[#002845]">
                                                    {signatureTitle}
                                                </div>
                                                <div className="font-bold text-slate-900 mt-0.5">
                                                    {advisorName}
                                                </div>
                                                {effectivePhone && (
                                                    <div className="text-slate-600 font-mono">
                                                        Cel: {effectivePhone}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </td>
                    </tr>
                </tbody>

                <tfoot>
                    <tr>
                        <td className="p-0">
                            <div className="print:hidden">{footerBanner}</div>
                            <div className="hidden print:block h-[68px]" aria-hidden="true" />
                        </td>
                    </tr>
                </tfoot>
            </table>
        </div>
    );
}
