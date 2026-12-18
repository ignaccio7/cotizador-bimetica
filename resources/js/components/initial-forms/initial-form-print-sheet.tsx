import { Globe, MapPin, Phone } from 'lucide-react';
import { Fragment } from 'react';
import {
    formatCurrency,
    formatIntegerCurrency,
    getAllQuoteClients,
    type QuotePayload,
    type ServiceBlockData,
} from '@/lib/initial-forms';

interface InitialFormPrintSheetProps {
    quote: QuotePayload;
    clientLocationLabel: string;
    selectedServiceBlocks: ServiceBlockData[];
    values: {
        clientCi: string;
        projectAddress: string;
        advertisingChannel: string;
        attentionType: string;
        formDate: string;
        projectCondition: string;
    };
    additionalClientCis?: string[];
    advisorPhone?: string;
}

/**
 * Hoja oficial de impresión del Formulario Inicial con membrete corporativo Bimetica
 * y ajuste multipágina automático (encabezado y pie de página fijos en todas las hojas).
 */
export function InitialFormPrintSheet({
    quote,
    clientLocationLabel,
    selectedServiceBlocks,
    values,
    additionalClientCis = [],
    advisorPhone = '71212168',
}: InitialFormPrintSheetProps) {
    const allClients = getAllQuoteClients(quote.client);
    const hasMultipleClients = allClients.length > 1;
    const formattedDate = values.formDate
        ? values.formDate.split('-').reverse().join('/')
        : '—';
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
                    <h1 className="text-xl font-black tracking-wider uppercase text-white">
                        FORMULARIO INICIAL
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
                                            ).map((clientItem, idx) => {
                                                const isPrimary = idx === 0;
                                                const ciDisplay = isPrimary
                                                    ? values.clientCi.trim()
                                                    : (
                                                          additionalClientCis[idx - 1] ??
                                                          clientItem.ci ??
                                                          ''
                                                      ).trim();

                                                return (
                                                    <Fragment key={`ifp-client-${idx}`}>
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
                                                                {ciDisplay || '—'}
                                                            </td>
                                                            <td className="bg-slate-50 px-3 py-1.5 font-bold uppercase text-slate-700 border-r border-slate-200">
                                                                NRO. CELULAR
                                                            </td>
                                                            <td className="px-3 py-1.5 font-mono font-semibold text-slate-900">
                                                                {clientItem.phone || '—'}
                                                            </td>
                                                        </tr>
                                                    </Fragment>
                                                );
                                            })}

                                            <tr>
                                                <td className="bg-slate-50 px-3.5 py-1.5 font-bold uppercase text-slate-700 border-r border-slate-200">
                                                    UBICACIÓN
                                                </td>
                                                <td className="px-3.5 py-1.5 font-semibold uppercase text-slate-900 border-r border-slate-200">
                                                    {values.projectAddress || '—'}
                                                </td>
                                                <td className="bg-slate-50 px-3 py-1.5 font-bold uppercase text-slate-700 border-r border-slate-200">
                                                    LUGAR Y/O DPTO
                                                </td>
                                                <td className="px-3 py-1.5 font-semibold uppercase text-slate-900">
                                                    {clientLocationLabel || '—'}
                                                </td>
                                            </tr>

                                            <tr>
                                                <td className="bg-slate-50 px-3.5 py-1.5 font-bold uppercase text-slate-700 border-r border-slate-200">
                                                    PUBLICIDAD
                                                </td>
                                                <td className="px-3.5 py-1.5 font-semibold uppercase text-slate-900 border-r border-slate-200">
                                                    {values.advertisingChannel || '—'}
                                                </td>
                                                <td className="bg-slate-50 px-3 py-1.5 font-bold uppercase text-slate-700 border-r border-slate-200">
                                                    ATENCIÓN
                                                </td>
                                                <td className="px-3 py-1.5 font-semibold uppercase text-slate-900">
                                                    {values.attentionType || '—'}
                                                </td>
                                            </tr>

                                            <tr>
                                                <td className="bg-slate-50 px-3.5 py-1.5 font-bold uppercase text-slate-700 border-r border-slate-200">
                                                    FECHA DE FORMULARIO
                                                </td>
                                                <td className="px-3.5 py-1.5 font-mono font-semibold text-slate-900 border-r border-slate-200">
                                                    {formattedDate}
                                                </td>
                                                <td className="bg-slate-50 px-3 py-1.5 font-bold uppercase text-slate-700 border-r border-slate-200">
                                                    CONDICIÓN
                                                </td>
                                                <td className="px-3 py-1.5 font-semibold uppercase text-slate-900">
                                                    {values.projectCondition || '—'}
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

                                {/* 2. TARJETAS DE SERVICIOS TOMADOS */}
                                {selectedServiceBlocks.map((block, idx) => {
                                    const {
                                        qs,
                                        metrics,
                                        linkedFloorGroup,
                                        serviceReal,
                                        serviceCode,
                                        serviceDiscount,
                                        serviceAgreed,
                                        paymentMethod,
                                        invoiceType,
                                    } = block;

                                    const variableMetrics = metrics.filter((m) => m.kind === 'variable');
                                    const formulaMetrics = metrics.filter((m) => m.kind === 'formula');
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
                                            {/* Cabecera de servicio azul marino con línea dorada */}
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

                                                    {linkedFloorGroup && (
                                                        <>
                                                            <tr className="break-inside-avoid">
                                                                <td className="bg-slate-50 px-3.5 py-1.5 font-bold uppercase text-slate-700 border-r border-slate-200">
                                                                    TIPO DE PROYECTO
                                                                </td>
                                                                <td
                                                                    colSpan={3}
                                                                    className="px-3.5 py-1.5 font-bold uppercase text-slate-900"
                                                                >
                                                                    {linkedFloorGroup.table_name}
                                                                </td>
                                                            </tr>

                                                            {floors.map((floor) => (
                                                                <tr
                                                                    key={`${qs.id}-ifp-fl-${floor.id}`}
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
                                                        </>
                                                    )}

                                                    {/* Modalidad, Emisión y Variables */}
                                                    <tr className="break-inside-avoid">
                                                        <td
                                                            colSpan={2}
                                                            className="px-3.5 py-1.5 border-r border-slate-200"
                                                        >
                                                            <span className="font-bold uppercase text-slate-600 text-[9.5px] mr-1.5">
                                                                MODALIDAD DE PAGO:
                                                            </span>
                                                            <span className="font-bold uppercase text-slate-900">
                                                                {paymentMethod || '—'}
                                                            </span>
                                                        </td>
                                                        <td className="px-3 py-1.5 text-center border-r border-slate-200">
                                                            <div className="text-[8.5px] font-bold uppercase text-slate-500">
                                                                EMISIÓN
                                                            </div>
                                                            <div className="font-bold uppercase text-slate-900">
                                                                {invoiceType}
                                                            </div>
                                                        </td>
                                                        <td className="px-3 py-1.5 text-center">
                                                            {variableMetrics.length === 0 ? (
                                                                <>
                                                                    <div className="text-[8.5px] font-bold uppercase text-slate-500">
                                                                        M2 INICIALES
                                                                    </div>
                                                                    <div className="font-mono font-bold text-slate-900">
                                                                        —
                                                                    </div>
                                                                </>
                                                            ) : (
                                                                variableMetrics.map((m) => (
                                                                    <div key={m.label}>
                                                                        <div className="text-[8.5px] font-bold uppercase text-slate-500">
                                                                            {m.label}
                                                                        </div>
                                                                        <div className="font-mono font-bold text-slate-900">
                                                                            {m.formattedValue || '—'}
                                                                        </div>
                                                                    </div>
                                                                ))
                                                            )}
                                                        </td>
                                                    </tr>

                                                    {/* Franja económica */}
                                                    <tr className="bg-slate-100/80 break-inside-avoid">
                                                        <td className="px-3 py-2 text-center border-r border-slate-200">
                                                            <div className="text-[8.5px] font-bold uppercase text-slate-600">
                                                                MONTO REAL (Bs)
                                                            </div>
                                                            <div className="font-mono font-bold text-slate-900 text-[11px]">
                                                                Bs. {formatCurrency(serviceReal)}
                                                            </div>
                                                        </td>
                                                        <td className="px-3 py-2 text-center border-r border-slate-200">
                                                            {formulaMetrics.length === 0 ? (
                                                                <>
                                                                    <div className="text-[8.5px] font-bold uppercase text-slate-600">
                                                                        ARANCEL
                                                                    </div>
                                                                    <div className="font-mono font-bold text-slate-900 text-[11px]">
                                                                        —
                                                                    </div>
                                                                </>
                                                            ) : (
                                                                <div className="flex flex-wrap items-center justify-center gap-x-3">
                                                                    {formulaMetrics.map((m) => (
                                                                        <div key={m.label}>
                                                                            <div className="text-[8.5px] font-bold uppercase text-slate-600">
                                                                                {m.label}
                                                                            </div>
                                                                            <div className="font-mono font-bold text-slate-900 text-[11px]">
                                                                                {m.formattedValue}
                                                                            </div>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            )}
                                                        </td>
                                                        <td className="px-3 py-2 text-center border-r border-slate-200">
                                                            <div className="text-[8.5px] font-bold uppercase text-slate-600">
                                                                DESCUENTO
                                                            </div>
                                                            <div className="font-mono font-bold text-slate-900 text-[11px]">
                                                                {serviceDiscount}%
                                                            </div>
                                                        </td>
                                                        <td className="px-3 py-2 text-center bg-[#fdf6e2]">
                                                            <div className="text-[8.5px] font-black uppercase text-[#002845]">
                                                                MONTO ACORDADO
                                                            </div>
                                                            <div className="font-mono font-black text-[#002845] text-xs">
                                                                Bs. {formatIntegerCurrency(serviceAgreed)}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </div>
                                    );
                                })}

                                {/* 3. CAJA DE NOTAS (ESTILO DORADO SUAVE) */}
                                <div className="rounded-lg border border-[#fbad03]/80 bg-[#fdf6e2] px-4 py-2.5 text-[9.5px] leading-relaxed text-slate-800 space-y-1.5 break-inside-avoid">
                                    <p>
                                        <strong className="text-[#002845]">NOTA 1:</strong> Estimado
                                        cliente, con el fin de comunicar de manera clara y precisa
                                        debemos tomar en cuenta que en caso de incrementar el
                                        metraje esto se verá reflejado en un reajuste de costo en el
                                        servicio solicitado. Así mismo las partes deben evitar la
                                        morosidad y penalidad, conforme a lo dispuesto en la
                                        cláusula 8.1 y 8.2 del contrato.
                                    </p>
                                    <p>
                                        <strong className="text-[#002845]">NOTA 2:</strong> Las
                                        fechas podrán ser modificadas siempre y cuando se solicite
                                        con 24 horas de anticipación, en cumplimiento a la cláusula
                                        7.2 del contrato suscrito.
                                    </p>
                                </div>

                                {/* 4. BLOQUE DE FIRMAS */}
                                <div className="grid grid-cols-2 gap-x-10 gap-y-12 pt-10 px-6 text-center text-[10.5px] break-inside-avoid">
                                    <div>
                                        <div className="border-t border-slate-500 pt-1.5 font-black uppercase text-[#002845]">
                                            EJECUTIVO COMERCIAL
                                        </div>
                                        <div className="text-[10px] text-slate-700 font-medium mt-0.5">
                                            {advisorName}
                                        </div>
                                    </div>
                                    {(allClients.length > 0
                                        ? allClients
                                        : [{ full_name: '', ci: null, phone: null }]
                                    ).map((clientItem, idx) => (
                                        <div key={`ifp-sign-${idx}`}>
                                            <div className="border-t border-slate-500 pt-1.5 font-black uppercase text-[#002845]">
                                                {hasMultipleClients
                                                    ? `CLIENTE ${idx + 1}`
                                                    : 'CLIENTE'}
                                            </div>
                                            <div className="text-[10px] text-slate-700 font-medium uppercase mt-0.5">
                                                {clientItem.full_name}
                                            </div>
                                        </div>
                                    ))}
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
