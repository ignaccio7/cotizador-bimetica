import { Globe, MapPin, Phone } from 'lucide-react';
import { Fragment } from 'react';
import type { DesignationBlockData } from '@/lib/designations';
import { getAllQuoteClients, type QuotePayload } from '@/lib/initial-forms';

interface DesignationPrintSheetProps {
    quote: QuotePayload;
    clientLocationLabel: string;
    projectAddress: string;
    projectCondition: string;
    formDate: string;
    selectedBlocks: DesignationBlockData[];
    advisorPhone?: string;
}

/**
 * Hoja oficial de impresión del Formulario de Designación de Proyectista
 * con membrete corporativo Bimetica y ajuste multipágina automático.
 * (No incluye montos, descuentos ni aranceles — estrictamente operativo/técnico).
 */
export function DesignationPrintSheet({
    quote,
    clientLocationLabel,
    projectAddress,
    projectCondition,
    formDate,
    selectedBlocks,
    advisorPhone = '71212168',
}: DesignationPrintSheetProps) {
    const allClients = getAllQuoteClients(quote.client);
    const hasMultipleClients = allClients.length > 1;
    const formattedDate = formDate ? formDate.split('-').reverse().join('/') : '—';
    const advisorName = quote.seller?.name || 'Asesor Bimetica';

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
                    <h1 className="text-lg sm:text-xl font-black tracking-wide uppercase text-white">
                        FORMULARIO DE DESIGNACIÓN DE PROYECTISTA
                    </h1>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-white/95 font-mono mt-0.5">
                        FECHA DE EMISIÓN: {formattedDate}
                    </div>
                    <div className="text-[10px] text-white/80 font-medium mt-0.5 font-mono">
                        COTIZACIÓN: {quote.code}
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
                <span className="inline-flex items-center gap-1">
                    <Globe className="size-3 text-[#fbad03]" />
                    <span>bimetica.com.bo</span>
                </span>
                <span className="inline-flex items-center gap-1">
                    <Phone className="size-3 text-[#fbad03]" />
                    <span>+591 {advisorPhone}</span>
                </span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-0.5 text-white/75 text-[9px]">
                <span>TikTok: @bimetica.srl</span>
                <span>·</span>
                <span>Facebook: Bimetica S.R.L.</span>
                <span>·</span>
                <span>Instagram: @bimetica_bol</span>
            </div>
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

            <table className="w-full border-collapse">
                <thead>
                    <tr>
                        <th className="p-0 font-normal text-left">
                            <div className="print:hidden">{headerBanner}</div>
                            <div className="hidden print:block h-[116px]" aria-hidden="true" />
                        </th>
                    </tr>
                </thead>

                <tbody>
                    <tr>
                        <td className="px-7 py-5 print:py-1 align-top bg-white">
                            <div className="space-y-4">
                                {/* 1. TARJETA: DATOS RELEVANTES */}
                                <div className="rounded-xl border border-[#003e65]/50 bg-white overflow-hidden break-inside-avoid">
                                    <div className="bg-[#002845] text-white font-black uppercase text-[11px] tracking-wider px-4 py-1.5 border-b-2 border-[#fbad03]">
                                        DATOS RELEVANTES
                                    </div>

                                    <table className="w-full table-fixed border-collapse text-[10.5px]">
                                        <colgroup>
                                            <col style={{ width: '30%' }} />
                                            <col style={{ width: '36%' }} />
                                            <col style={{ width: '16%' }} />
                                            <col style={{ width: '18%' }} />
                                        </colgroup>
                                        <tbody className="divide-y divide-slate-200">
                                            {(allClients.length > 0
                                                ? allClients
                                                : [{ full_name: 'Sin nombre', ci: null, phone: null }]
                                            ).map((clientItem, idx) => (
                                                <Fragment key={`desp-client-${idx}`}>
                                                    <tr>
                                                        <td className="bg-slate-50 px-3.5 py-1.5 font-bold uppercase text-slate-700 border-r border-slate-200">
                                                            {hasMultipleClients
                                                                ? `NOMBRE DEL CLIENTE ${idx + 1}`
                                                                : 'NOMBRE DEL CLIENTE'}
                                                        </td>
                                                        <td
                                                            colSpan={3}
                                                            className="px-3.5 py-1.5 font-bold uppercase text-slate-950"
                                                        >
                                                            {clientItem.full_name || 'Sin nombre'}
                                                        </td>
                                                    </tr>
                                                    <tr>
                                                        <td className="bg-slate-50 px-3.5 py-1.5 font-bold uppercase text-slate-700 border-r border-slate-200">
                                                            CARNET DE IDENTIDAD
                                                        </td>
                                                        <td className="px-3.5 py-1.5 font-mono font-semibold text-slate-900 border-r border-slate-200">
                                                            {clientItem.ci || '—'}
                                                        </td>
                                                        <td className="bg-slate-50 px-3.5 py-1.5 font-bold uppercase text-slate-700 border-r border-slate-200">
                                                            NRO. CELULAR
                                                        </td>
                                                        <td className="px-3 py-1.5 font-mono font-semibold text-slate-900">
                                                            {clientItem.phone || '—'}
                                                        </td>
                                                    </tr>
                                                </Fragment>
                                            ))}

                                            <tr>
                                                <td className="bg-slate-50 px-3.5 py-1.5 font-bold uppercase text-slate-700 border-r border-slate-200">
                                                    UBICACIÓN
                                                </td>
                                                <td className="px-3.5 py-1.5 font-semibold uppercase text-slate-900 border-r border-slate-200">
                                                    {projectAddress || '—'}
                                                </td>
                                                <td className="bg-slate-50 px-3.5 py-1.5 font-bold uppercase text-slate-700 border-r border-slate-200">
                                                    LUGAR Y/O DPTO
                                                </td>
                                                <td className="px-3 py-1.5 font-semibold uppercase text-slate-900">
                                                    {clientLocationLabel || '—'}
                                                </td>
                                            </tr>

                                            <tr>
                                                <td className="bg-slate-50 px-3.5 py-1.5 font-bold uppercase text-slate-700 border-r border-slate-200">
                                                    FECHA DE DESIGNACIÓN
                                                </td>
                                                <td className="px-3.5 py-1.5 font-mono font-semibold text-slate-900 border-r border-slate-200">
                                                    {formattedDate}
                                                </td>
                                                <td className="bg-slate-50 px-3.5 py-1.5 font-bold uppercase text-slate-700 border-r border-slate-200">
                                                    CONDICIÓN
                                                </td>
                                                <td className="px-3 py-1.5 font-semibold uppercase text-slate-900">
                                                    {projectCondition.toUpperCase()}
                                                </td>
                                            </tr>

                                            <tr>
                                                <td className="bg-slate-50 px-3.5 py-1.5 font-bold uppercase text-slate-700 border-r border-slate-200">
                                                    COORDINADOR DE PROYECTO
                                                </td>
                                                <td
                                                    colSpan={3}
                                                    className="px-3.5 py-1.5 font-semibold uppercase text-slate-900"
                                                >
                                                    {advisorName}
                                                </td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>

                                {/* 2. TARJETAS DE SERVICIOS DESIGNADOS */}
                                {selectedBlocks.map((block, idx) => {
                                    const {
                                        qs,
                                        serviceCode,
                                        invoiceType,
                                        projectType,
                                        linkedFloorGroup,
                                        variableMetrics,
                                    } = block;

                                    const floors = linkedFloorGroup?.floors ?? [];
                                    const isLargeFloorList = floors.length > 10;

                                    return (
                                        <div
                                            key={qs.id}
                                            className={`rounded-xl border border-[#003e65]/50 bg-white overflow-hidden ${
                                                isLargeFloorList
                                                    ? 'print:overflow-visible'
                                                    : 'break-inside-avoid'
                                            }`}
                                        >
                                            {/* Cabecera azul marino con línea dorada */}
                                            <div className="bg-[#002845] text-white px-4 py-1.5 border-b-2 border-[#fbad03] flex items-center justify-between break-after-avoid">
                                                <span className="font-black uppercase text-[11px] tracking-wider">
                                                    SERVICIO {idx + 1}
                                                </span>
                                                <span className="font-mono italic font-bold text-[11px] text-white/95">
                                                    COD: {serviceCode || '—'}
                                                </span>
                                            </div>

                                            <table className="w-full table-fixed border-collapse text-[10.5px]">
                                                <colgroup>
                                                    <col style={{ width: '30%' }} />
                                                    <col style={{ width: '36%' }} />
                                                    <col style={{ width: '16%' }} />
                                                    <col style={{ width: '18%' }} />
                                                </colgroup>
                                                <tbody className="divide-y divide-slate-200">
                                                    <tr className="break-inside-avoid">
                                                        <td className="bg-slate-50 px-3.5 py-1.5 font-bold uppercase text-slate-700 border-r border-slate-200">
                                                            TIPO DE SERVICIO TOMADO
                                                        </td>
                                                        <td
                                                            colSpan={3}
                                                            className="px-3.5 py-1.5 font-black uppercase text-[#002845]"
                                                        >
                                                            {qs.service?.name || `Servicio #${qs.service_id}`}
                                                        </td>
                                                    </tr>

                                                    <tr className="break-inside-avoid">
                                                        <td colSpan={4} className="px-3.5 py-2 bg-white">
                                                            <div className="text-[9.5px] font-black uppercase text-[#002845] mb-0.5">
                                                                DESCRIPCIÓN DE ENTREGABLE
                                                            </div>
                                                            <div className="text-[10px] leading-relaxed text-slate-800 whitespace-pre-line">
                                                                {qs.service?.description ||
                                                                    'Sin descripción de entregables.'}
                                                            </div>
                                                        </td>
                                                    </tr>

                                                    <tr className="break-inside-avoid">
                                                        <td className="bg-slate-50 px-3.5 py-1.5 font-bold uppercase text-slate-700 border-r border-slate-200">
                                                            TIPO DE PROYECTO
                                                        </td>
                                                        <td
                                                            colSpan={3}
                                                            className="px-3.5 py-1.5 font-bold uppercase text-slate-900"
                                                        >
                                                            {projectType
                                                                ? projectType.toUpperCase()
                                                                : '—'}
                                                        </td>
                                                    </tr>

                                                    {floors.map((floor) => (
                                                        <tr
                                                            key={`${qs.id}-desp-fl-${floor.id}`}
                                                            className="break-inside-avoid"
                                                        >
                                                            <td className="bg-slate-50 px-3.5 py-1 font-bold uppercase text-slate-700 border-r border-slate-200">
                                                                {floor.name}
                                                            </td>
                                                            <td
                                                                colSpan={2}
                                                                className="px-3.5 py-1 text-[10px] uppercase text-slate-800 border-r border-slate-200"
                                                            >
                                                                {floor.description || '—'}
                                                            </td>
                                                            <td className="px-3 py-1 font-mono font-bold text-center text-slate-900">
                                                                {(Number(floor.area) || 0) > 0
                                                                    ? `${Number(floor.area).toFixed(2)} m²`
                                                                    : '—'}
                                                            </td>
                                                        </tr>
                                                    ))}

                                                    <tr className="bg-slate-100/70 break-inside-avoid">
                                                        <td className="bg-slate-50 px-3.5 py-1.5 font-bold uppercase text-slate-700 border-r border-slate-200">
                                                            {variableMetrics.length === 1
                                                                ? variableMetrics[0].label
                                                                : 'M2 INICIALES'}
                                                        </td>
                                                        <td className="px-3.5 py-1.5 font-mono font-bold text-slate-900 border-r border-slate-200">
                                                            {variableMetrics.length === 0 ? (
                                                                '—'
                                                            ) : variableMetrics.length === 1 ? (
                                                                variableMetrics[0].formattedValue || '—'
                                                            ) : (
                                                                <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px]">
                                                                    {variableMetrics.map((m) => (
                                                                        <span key={m.label}>
                                                                            <span className="font-sans font-bold text-slate-600">
                                                                                {m.label}:
                                                                            </span>{' '}
                                                                            {m.formattedValue || '—'}
                                                                        </span>
                                                                    ))}
                                                                </div>
                                                            )}
                                                        </td>
                                                        <td className="bg-slate-50 px-3 py-1.5 font-bold uppercase text-slate-700 text-center border-r border-slate-200">
                                                            EMISIÓN
                                                        </td>
                                                        <td className="px-3 py-1.5 font-bold uppercase text-center text-slate-900">
                                                            {invoiceType.toUpperCase()}
                                                        </td>
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </div>
                                    );
                                })}

                                {/* 3. CAJA DE NOTA (DORADO SUAVE) */}
                                <div className="rounded-lg border border-[#fbad03]/80 bg-[#fdf6e2] px-4 py-2.5 text-[9.5px] leading-relaxed text-slate-800 break-inside-avoid">
                                    <strong className="text-[#002845]">NOTA 1:</strong> Estimado
                                    Profesional designado, con el fin de comunicar de manera clara y
                                    precisa A LOS CLIENTES debemos tomar en cuenta que en caso de
                                    incrementar el metraje esto se verá reflejado en un reajuste de
                                    costo por lo que solicitamos que se emita al área de cobranza
                                    los m² finales diseñados para que desarrolle su trabajo con
                                    respecto al cobro.
                                </div>

                                {/* 4. BLOQUE DE FIRMAS */}
                                <div className="grid grid-cols-2 gap-10 pt-12 px-6 text-center text-[10.5px] break-inside-avoid">
                                    <div>
                                        <div className="border-t border-slate-500 pt-1.5 font-black uppercase text-[#002845]">
                                            EJECUTIVO COMERCIAL
                                        </div>
                                        <div className="text-[10px] text-slate-700 font-medium mt-0.5">
                                            {advisorName}
                                        </div>
                                    </div>
                                    <div>
                                        <div className="border-t border-slate-500 pt-1.5 font-black uppercase text-[#002845]">
                                            PROFESIONAL DESIGNADO
                                        </div>
                                        <div className="text-[10px] text-slate-500 mt-0.5">&nbsp;</div>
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
