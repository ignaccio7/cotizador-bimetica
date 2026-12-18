import { Fragment } from 'react';
import { DesignationServiceBlock } from '@/components/designations/designation-service-block';
import type { DesignationBlockData } from '@/lib/designations';
import { getAllQuoteClients, type QuotePayload } from '@/lib/initial-forms';

interface DesignationSheetProps {
    quote: QuotePayload;
    clientLocationLabel: string;
    projectAddress: string;
    projectCondition: string;
    formDate: string;
    selectedBlocks: DesignationBlockData[];
    lockedServiceIds?: number[];
    projectTypeOptions?: string[];
    isLocked: boolean;
    onChangeFormDate: (value: string) => void;
    onChangeProjectType: (serviceId: number, value: string) => void;
}

/**
 * Hoja oficial del Formulario de Designación de Proyectista para llenado e impresión tamaño Carta.
 */
export function DesignationSheet({
    quote,
    clientLocationLabel,
    projectAddress,
    projectCondition,
    formDate,
    selectedBlocks,
    lockedServiceIds = [],
    projectTypeOptions = [],
    isLocked,
    onChangeFormDate,
    onChangeProjectType,
}: DesignationSheetProps) {
    const allClients = getAllQuoteClients(quote.client);
    const hasMultipleClients = allClients.length > 1;

    return (
        <div className="order-2 lg:order-1 lg:col-span-8 bg-white text-black rounded-xl border border-border shadow-sm p-5 sm:p-7 print:w-full print:border-none print:shadow-none print:p-0 print:rounded-none">
            <div className="mb-3">
                <h2 className="text-center font-black italic text-lg sm:text-xl tracking-wide uppercase text-black">
                    FORMULARIO DE DESIGNACION DE PROYECTISTA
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
                    ).map((clientItem, idx) => (
                        <Fragment key={`des-client-${idx}`}>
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
                                    className="px-3 py-1.5 font-mono text-center border border-black align-middle"
                                >
                                    {clientItem.ci || '—'}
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
                    ))}

                    {selectedBlocks.length === 0 ? (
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
                        selectedBlocks.map((block, idx) => (
                            <DesignationServiceBlock
                                key={block.qs.id}
                                block={block}
                                index={idx}
                                isLocked={isLocked}
                                isRowLocked={lockedServiceIds.includes(block.qs.service_id)}
                                projectTypeOptions={projectTypeOptions}
                                onChangeProjectType={onChangeProjectType}
                            />
                        ))
                    )}

                    <tr>
                        <td className="px-2.5 py-1.5 font-black uppercase border border-black bg-gray-50 align-middle">
                            UBICACIÓN
                        </td>
                        <td className="px-2.5 py-1.5 font-semibold italic uppercase text-center border border-black align-middle text-[11px]">
                            {projectAddress || '—'}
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
                            FECHA DE DESIGNACIÓN
                        </td>
                        <td colSpan={3} className="px-2.5 py-1 border border-black text-center align-middle">
                            <input
                                type="date"
                                value={formDate}
                                onChange={(e) => onChangeFormDate(e.target.value)}
                                disabled={isLocked}
                                className="font-mono font-semibold text-center text-[11px] text-black bg-amber-50/70 border border-dashed border-gray-400 rounded px-3 py-1 focus:outline-none focus:border-[#003e65] print:hidden"
                            />
                            <span className="hidden print:block font-mono font-semibold text-center text-[11px]">
                                {formDate
                                    ? formDate.split('-').reverse().join('/')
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
                        <td
                            colSpan={3}
                            className="px-3 py-1.5 font-semibold italic uppercase text-center border border-black align-middle text-[11px]"
                        >
                            {projectCondition.toUpperCase()}
                        </td>
                    </tr>

                    <tr>
                        <td colSpan={4} className="px-3 py-2 border border-black text-[10px] leading-relaxed">
                            <span className="font-black">NOTA 1:</span> Estimado Profesional designado, con el fin de comunicar de manera clara y precisa A LOS CLIENTES debemos tomar en cuenta que en caso de incrementar el metraje esto se verá reflejado en un reajuste de costo por lo que solicitamos que se emita al área de cobranza los m² finales diseñados para que desarrolle su trabajo con respecto al cobro.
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
                <div />
            </div>
        </div>
    );
}
