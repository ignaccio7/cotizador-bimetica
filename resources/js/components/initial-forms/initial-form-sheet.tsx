import { Fragment } from 'react';
import { InitialFormServiceBlock, SelectCell } from '@/components/initial-forms/initial-form-service-block';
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
 * Hoja oficial del Formulario Inicial para llenado en pantalla e impresión tamaño Carta.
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

    return (
        <div className="order-2 lg:order-1 lg:col-span-8 bg-white text-black rounded-xl border border-border shadow-sm p-5 sm:p-7 print:w-full print:border-none print:shadow-none print:p-0 print:rounded-none">
            <div className="mb-3">
                <h2 className="text-center font-black italic text-lg sm:text-xl tracking-wide uppercase text-black">
                    FORMULARIO INICIAL
                </h2>
            </div>

            <table className="w-full table-fixed border-collapse border-2 border-black text-[11.5px] leading-snug text-black">
                <colgroup>
                    <col style={{ width: '30%' }} />
                    <col style={{ width: '34%' }} />
                    <col style={{ width: '18%' }} />
                    <col style={{ width: '18%' }} />
                </colgroup>

                <tbody>
                    <tr>
                        <td
                            colSpan={4}
                            className="bg-[#003e65] text-white text-center font-black italic uppercase tracking-wider py-1.5 text-xs border border-black"
                        >
                            DATOS RELEVANTES
                        </td>
                    </tr>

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
                                    <td className="px-2.5 py-1.5 font-black uppercase border border-black bg-gray-50 align-middle">
                                        {hasMultipleClients
                                            ? `NOMBRE DEL CLIENTE ${idx + 1}`
                                            : 'NOMBRE DEL CLIENTE'}
                                    </td>
                                    <td
                                        colSpan={3}
                                        className="px-3 py-1.5 font-semibold italic text-center uppercase border border-black align-middle"
                                    >
                                        {clientItem.full_name || 'Sin nombre'}
                                    </td>
                                </tr>

                                <tr>
                                    <td className="px-2.5 py-1.5 font-black uppercase border border-black bg-gray-50 align-middle">
                                        CARNET DE IDENTIDAD
                                    </td>
                                    <td
                                        colSpan={3}
                                        className="px-2.5 py-1 font-mono text-center border border-black align-middle"
                                    >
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
                                            className="w-full text-center font-mono font-semibold text-[11px] text-black bg-amber-50/70 border border-dashed border-gray-400 rounded px-2 py-1 focus:outline-none focus:border-[#003e65] print:hidden"
                                        />
                                        <span className="hidden print:block font-mono text-center">
                                            {ciValue.trim() || '—'}
                                        </span>
                                    </td>
                                </tr>

                                <tr>
                                    <td className="px-2.5 py-1.5 font-black uppercase border border-black bg-gray-50 align-middle">
                                        NRO. DE CELULAR
                                    </td>
                                    <td
                                        colSpan={3}
                                        className="px-3 py-1.5 font-mono text-center border border-black align-middle"
                                    >
                                        {clientItem.phone || '—'}
                                    </td>
                                </tr>
                            </Fragment>
                        );
                    })}

                    {selectedServiceBlocks.length === 0 ? (
                        <tr>
                            <td className="px-2.5 py-2 font-black uppercase border border-black bg-gray-50">
                                TIPO DE SERVICIO TOMADO
                            </td>
                            <td
                                colSpan={3}
                                className="px-3 py-2 text-center text-red-600 font-semibold border border-black"
                            >
                                Selecciona al menos un servicio en el panel derecho
                            </td>
                        </tr>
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

                    <tr>
                        <td className="px-2.5 py-1.5 font-black uppercase border border-black bg-gray-50 align-middle">
                            UBICACIÓN
                        </td>
                        <td className="px-2 py-1 border border-black align-middle">
                            <input
                                type="text"
                                value={values.projectAddress}
                                onChange={(e) => onChangeField('projectAddress', e.target.value)}
                                disabled={isLocked}
                                placeholder="Ej. Huajchilla, Zona Sur..."
                                className="w-full text-center font-semibold italic uppercase text-[11px] text-black bg-amber-50/70 border border-dashed border-gray-400 rounded px-2 py-1 focus:outline-none focus:border-[#003e65] print:hidden"
                            />
                            <span className="hidden print:block text-center font-semibold italic uppercase text-[11px]">
                                {values.projectAddress || '—'}
                            </span>
                        </td>
                        <td className="px-2 py-1.5 font-black uppercase text-[10px] border border-black bg-gray-50 text-center align-middle">
                            LUGAR Y/O DPTO
                        </td>
                        <td className="px-2 py-1.5 font-semibold italic uppercase text-center border border-black align-middle text-[11px]">
                            {clientLocationLabel || '—'}
                        </td>
                    </tr>

                    <tr>
                        <td className="px-2.5 py-1.5 font-black uppercase border border-black bg-gray-50 align-middle">
                            PUBLICIDAD
                        </td>
                        <td colSpan={3} className="px-2.5 py-1 border border-black align-middle">
                            <SelectCell
                                value={values.advertisingChannel}
                                options={fieldOptions.advertisingChannels}
                                disabled={isLocked}
                                onChange={(val) => onChangeField('advertisingChannel', val)}
                            />
                        </td>
                    </tr>

                    <tr>
                        <td className="px-2.5 py-1.5 font-black uppercase border border-black bg-gray-50 align-middle">
                            TIPO DE ATENCIÓN
                        </td>
                        <td colSpan={3} className="px-2.5 py-1 border border-black align-middle">
                            <SelectCell
                                value={values.attentionType}
                                options={fieldOptions.attentionTypes}
                                disabled={isLocked}
                                onChange={(val) => onChangeField('attentionType', val)}
                            />
                        </td>
                    </tr>

                    <tr>
                        <td className="px-2.5 py-1.5 font-black uppercase border border-black bg-gray-50 align-middle">
                            FECHA DE FORMULARIO
                        </td>
                        <td colSpan={3} className="px-2.5 py-1 border border-black text-center align-middle">
                            <input
                                type="date"
                                value={values.formDate}
                                onChange={(e) => onChangeField('formDate', e.target.value)}
                                disabled={isLocked}
                                className="font-mono font-semibold text-center text-[11px] text-black bg-amber-50/70 border border-dashed border-gray-400 rounded px-3 py-1 focus:outline-none focus:border-[#003e65] print:hidden"
                            />
                            <span className="hidden print:block font-mono font-semibold text-center text-[11px]">
                                {values.formDate
                                    ? values.formDate.split('-').reverse().join('/')
                                    : '—'}
                            </span>
                        </td>
                    </tr>

                    <tr>
                        <td className="px-2.5 py-1.5 font-black uppercase border border-black bg-gray-50 align-middle">
                            COORDINADOR DE PROYECTO
                        </td>
                        <td
                            colSpan={3}
                            className="px-3 py-1.5 font-semibold italic uppercase text-center border border-black align-middle"
                        >
                            {quote.seller?.name || 'Asesor Bimetica'}
                        </td>
                    </tr>

                    <tr>
                        <td className="px-2.5 py-1.5 font-black uppercase border border-black bg-gray-50 align-middle">
                            CONDICIÓN DEL PROYECTO
                        </td>
                        <td colSpan={3} className="px-2.5 py-1 border border-black align-middle">
                            <SelectCell
                                value={values.projectCondition}
                                options={fieldOptions.projectConditions}
                                disabled={isLocked}
                                onChange={(val) => onChangeField('projectCondition', val)}
                            />
                        </td>
                    </tr>

                    <tr>
                        <td colSpan={4} className="px-3 py-2 border border-black text-[10px] leading-relaxed">
                            <span className="font-black">NOTA 1:</span> Estimado cliente, con el fin de comunicar de manera clara y precisa debemos tomar en cuenta que en caso de incrementar el metraje esto se verá reflejado en un reajuste de costo en el servicio solicitado. Así mismo las partes deben evitar la morosidad y penalidad, conforme a lo dispuesto en la cláusula 8.1 y 8.2 del contrato.
                        </td>
                    </tr>
                    <tr>
                        <td colSpan={4} className="px-3 py-2 border border-black text-[10px] leading-relaxed">
                            <span className="font-black">NOTA 2:</span> Las fechas podrán ser modificadas siempre y cuando se solicite con 24 horas de anticipación, en cumplimiento a la cláusula 7.2 del contrato suscrito.
                        </td>
                    </tr>
                </tbody>
            </table>

            <div className="grid grid-cols-2 gap-10 mt-14 pt-2 px-6 text-center text-[11px] break-inside-avoid">
                <div>
                    <div className="border-t border-black pt-1.5 font-black uppercase">
                        EJECUTIVO COMERCIAL
                    </div>
                    <div className="text-[10px] text-gray-600">{quote.seller?.name || ''}</div>
                </div>
                <div>
                    <div className="border-t border-black pt-1.5 font-black uppercase">CLIENTE</div>
                    <div className="text-[10px] text-gray-600">{quote.client?.full_name || ''}</div>
                </div>
            </div>
        </div>
    );
}
