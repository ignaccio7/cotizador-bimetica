import { Globe, MapPin, Phone } from 'lucide-react';
import { Fragment } from 'react';
import { InitialFormServiceBlock, SelectCell } from '@/components/initial-forms/initial-form-service-block';
import { BimeticaSocialLinks } from '@/components/quotes/bimetica-social-links';
import {
    getAllQuoteClients,
    type InitialFormFieldOptions,
    type QuotePayload,
    type ServiceBlockData,
    type ServiceFormEntry,
} from '@/lib/initial-forms';

interface InitialFormSheetProps {
    quote: QuotePayload;
    clientLocationLabel: string;
    selectedServiceBlocks: ServiceBlockData[];
    contractedServiceIds?: number[];
    isLocked: boolean;
    fieldOptions: InitialFormFieldOptions;
    serviceInfoNames: string[];
    values: {
        clientCi: string;
        projectAddress: string;
        advertisingChannel: string;
        attentionType: string;
        formDate: string;
        projectCondition: string;
    };
    additionalClientCis?: string[];
    onChangeField: (field: keyof InitialFormSheetProps['values'], value: string) => void;
    onChangeAdditionalClientCi?: (index: number, value: string) => void;
    onChangeServiceEntry: (
        serviceId: number,
        field: keyof ServiceFormEntry,
        value: string
    ) => void;
}

/**
 * Hoja oficial del Formulario Inicial para llenado en pantalla con diseño corporativo Bimetica.
 */
export function InitialFormSheet({
    quote,
    clientLocationLabel,
    selectedServiceBlocks,
    contractedServiceIds = [],
    isLocked,
    fieldOptions,
    serviceInfoNames,
    values,
    additionalClientCis = [],
    onChangeField,
    onChangeAdditionalClientCi,
    onChangeServiceEntry,
}: InitialFormSheetProps) {
    const allClients = getAllQuoteClients(quote.client);
    const hasMultipleClients = allClients.length > 1;
    const formattedDate = values.formDate
        ? values.formDate.split('-').reverse().join('/')
        : '—';
    const advisorName = quote.seller?.name || 'Asesor Bimetica';

    return (
        <div className="order-2 lg:order-1 lg:col-span-8 bg-white text-slate-900 rounded-xl border border-border shadow-sm overflow-hidden">
            {/* Membrete corporativo superior */}
            <header className="bg-gradient-to-r from-[#071526] via-[#002845] to-[#003e65] text-white px-5 sm:px-7 py-4 border-b-4 border-[#fbad03]">
                <div className="w-full flex items-center justify-between gap-4">
                    <div className="flex items-center">
                        <img
                            src="/bimetica_logo_blanco.png"
                            alt="Bimetica — Diseño y Construcción"
                            className="h-10 sm:h-12 w-auto object-contain"
                        />
                    </div>
                    <div className="text-right leading-tight">
                        <h2 className="text-lg sm:text-xl font-black tracking-wider uppercase text-white">
                            FORMULARIO INICIAL
                        </h2>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-white/95 font-mono mt-0.5">
                            FECHA DE EMISIÓN: {formattedDate}
                        </div>
                        <div className="text-[10px] text-white/80 font-medium mt-0.5 font-mono">
                            COTIZACIÓN: {quote.code}
                        </div>
                    </div>
                </div>
            </header>

            {/* Cuerpo principal */}
            <div className="px-5 sm:px-6 py-5 bg-gradient-to-b from-slate-50/70 via-white to-slate-50/50 space-y-4">
                {/* 1. TARJETA: DATOS RELEVANTES (editable) */}
                <div className="rounded-xl border border-[#003e65]/50 bg-white overflow-hidden shadow-2xs">
                    <div className="bg-[#002845] text-white font-black uppercase text-[11px] tracking-wider px-4 py-1.5 border-b-2 border-[#fbad03]">
                        DATOS RELEVANTES
                    </div>

                    <table className="w-full table-fixed border-collapse text-[11px]">
                        <colgroup>
                            <col style={{ width: '28%' }} />
                            <col style={{ width: '36%' }} />
                            <col style={{ width: '16%' }} />
                            <col style={{ width: '20%' }} />
                        </colgroup>
                        <tbody className="divide-y divide-slate-200">
                            {(allClients.length > 0
                                ? allClients
                                : [{ full_name: 'Sin nombre', ci: null, phone: null }]
                            ).map((clientItem, idx) => {
                                const isPrimary = idx === 0;
                                const ciValue = isPrimary
                                    ? values.clientCi
                                    : (additionalClientCis[idx - 1] ?? clientItem.ci ?? '');

                                return (
                                    <Fragment key={`if-client-${idx}`}>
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
                                            <td className="px-2.5 py-1 border-r border-slate-200">
                                                <input
                                                    type="text"
                                                    maxLength={20}
                                                    value={ciValue}
                                                    onChange={(e) =>
                                                        isPrimary
                                                            ? onChangeField('clientCi', e.target.value)
                                                            : onChangeAdditionalClientCi?.(
                                                                  idx - 1,
                                                                  e.target.value
                                                              )
                                                    }
                                                    disabled={isLocked}
                                                    placeholder="Ej. 3410097 LP"
                                                    className="w-full font-mono font-semibold text-[11px] text-slate-950 bg-amber-50/70 border border-dashed border-slate-400 rounded px-2 py-1 focus:outline-none focus:border-[#003e65] disabled:bg-slate-100 disabled:border-slate-200"
                                                />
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
                                <td className="px-2.5 py-1 border-r border-slate-200">
                                    <input
                                        type="text"
                                        value={values.projectAddress}
                                        onChange={(e) =>
                                            onChangeField('projectAddress', e.target.value)
                                        }
                                        disabled={isLocked}
                                        placeholder="Ej. Huajchilla, Zona Sur..."
                                        className="w-full font-semibold uppercase text-[11px] text-slate-950 bg-amber-50/70 border border-dashed border-slate-400 rounded px-2 py-1 focus:outline-none focus:border-[#003e65] disabled:bg-slate-100 disabled:border-slate-200"
                                    />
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
                                <td className="px-2.5 py-1 border-r border-slate-200">
                                    <SelectCell
                                        value={values.advertisingChannel}
                                        options={fieldOptions.advertisingChannels}
                                        disabled={isLocked}
                                        onChange={(val) =>
                                            onChangeField('advertisingChannel', val)
                                        }
                                    />
                                </td>
                                <td className="bg-slate-50 px-3 py-1.5 font-bold uppercase text-slate-700 border-r border-slate-200">
                                    ATENCIÓN
                                </td>
                                <td className="px-2.5 py-1">
                                    <SelectCell
                                        value={values.attentionType}
                                        options={fieldOptions.attentionTypes}
                                        disabled={isLocked}
                                        onChange={(val) => onChangeField('attentionType', val)}
                                    />
                                </td>
                            </tr>

                            <tr>
                                <td className="bg-slate-50 px-3.5 py-1.5 font-bold uppercase text-slate-700 border-r border-slate-200">
                                    FECHA DE FORMULARIO
                                </td>
                                <td className="px-2.5 py-1 border-r border-slate-200">
                                    <input
                                        type="date"
                                        value={values.formDate}
                                        onChange={(e) => onChangeField('formDate', e.target.value)}
                                        disabled={isLocked}
                                        className="w-full font-mono font-semibold text-[11px] text-slate-950 bg-amber-50/70 border border-dashed border-slate-400 rounded px-2 py-1 focus:outline-none focus:border-[#003e65] disabled:bg-slate-100 disabled:border-slate-200"
                                    />
                                </td>
                                <td className="bg-slate-50 px-3 py-1.5 font-bold uppercase text-slate-700 border-r border-slate-200">
                                    CONDICIÓN
                                </td>
                                <td className="px-2.5 py-1">
                                    <SelectCell
                                        value={values.projectCondition}
                                        options={fieldOptions.projectConditions}
                                        disabled={isLocked}
                                        onChange={(val) => onChangeField('projectCondition', val)}
                                    />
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
                {selectedServiceBlocks.length === 0 ? (
                    <div className="rounded-xl border border-red-300 bg-red-50/70 px-4 py-3 text-center text-xs font-semibold text-red-700">
                        Selecciona al menos un servicio en el panel derecho
                    </div>
                ) : (
                    selectedServiceBlocks.map((block, idx) => (
                        <InitialFormServiceBlock
                            key={block.qs.id}
                            block={block}
                            index={idx}
                            isLocked={isLocked}
                            isRowLocked={contractedServiceIds.includes(block.qs.service_id)}
                            paymentOptions={serviceInfoNames}
                            invoiceOptions={fieldOptions.invoiceTypes}
                            onChangeServiceEntry={onChangeServiceEntry}
                        />
                    ))
                )}

                {/* 3. CAJA DE NOTAS (ESTILO DORADO SUAVE) */}
                <div className="rounded-lg border border-[#fbad03]/80 bg-[#fdf6e2] px-4 py-2.5 text-[10px] leading-relaxed text-slate-800 space-y-1.5">
                    <p>
                        <strong className="text-[#002845]">NOTA 1:</strong> Estimado cliente, con el
                        fin de comunicar de manera clara y precisa debemos tomar en cuenta que en
                        caso de incrementar el metraje esto se verá reflejado en un reajuste de
                        costo en el servicio solicitado. Así mismo las partes deben evitar la
                        morosidad y penalidad, conforme a lo dispuesto en la cláusula 8.1 y 8.2 del
                        contrato.
                    </p>
                    <p>
                        <strong className="text-[#002845]">NOTA 2:</strong> Las fechas podrán ser
                        modificadas siempre y cuando se solicite con 24 horas de anticipación, en
                        cumplimiento a la cláusula 7.2 del contrato suscrito.
                    </p>
                </div>

                {/* 4. BLOQUE DE FIRMAS */}
                <div className="grid grid-cols-2 gap-x-10 gap-y-10 pt-10 px-6 text-center text-[10.5px]">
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
                        <div key={`if-sign-${idx}`}>
                            <div className="border-t border-slate-500 pt-1.5 font-black uppercase text-[#002845]">
                                {hasMultipleClients ? `CLIENTE ${idx + 1}` : 'CLIENTE'}
                            </div>
                            <div className="text-[10px] text-slate-700 font-medium uppercase mt-0.5">
                                {clientItem.full_name}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Franja inferior corporativa oscura */}
            <footer className="bg-[#071526] text-white/90 border-t-[3px] border-[#fbad03] px-5 py-2.5 text-[9.5px] text-center space-y-1">
                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-0.5">
                    <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3 text-[#fbad03]" />
                        <span>
                            Dirección: Av. 16 de Julio, Edif. San Pablo, Piso 5, Of. 506, La Paz,
                            Bolivia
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
                    <span className="inline-flex items-center gap-1">
                        <Phone className="size-3 text-[#fbad03]" />
                        <span>+591 71212168</span>
                    </span>
                </div>
                <BimeticaSocialLinks variant="footer" />
            </footer>
        </div>
    );
}
