import { Fragment } from 'react';
import { formatCurrency, type ServiceBlockData } from '@/lib/initial-forms';

interface InitialFormServiceBlockProps {
    block: ServiceBlockData;
    index: number;
    totalBlocks: number;
    isLocked: boolean;
    onChangeAgreed: (serviceId: number, value: string) => void;
}

/**
 * Bloque repetible por cada servicio seleccionado en el Formulario Inicial:
 * servicio tomado, entregables, tabla de pisos llenados, métricas técnicas y montos.
 */
export function InitialFormServiceBlock({
    block,
    index,
    totalBlocks,
    isLocked,
    onChangeAgreed,
}: InitialFormServiceBlockProps) {
    const {
        qs,
        metrics,
        linkedFloorGroup,
        filledFloors,
        sharedServiceNames,
        serviceReal,
        rawAgreedStr,
        serviceAgreed,
        serviceDiscount,
    } = block;

    return (
        <Fragment>
            {totalBlocks > 1 && (
                <tr>
                    <td
                        colSpan={4}
                        className="bg-[#2684a8]/15 text-[#003e65] px-2.5 py-1 font-black uppercase text-[10px] tracking-wider border border-black"
                    >
                        SERVICIO {index + 1}: {qs.service?.name || `Servicio #${qs.service_id}`}
                    </td>
                </tr>
            )}

            <tr>
                <td className="px-2.5 py-1.5 font-black uppercase border border-black bg-gray-50 align-middle">
                    TIPO DE SERVICIO TOMADO
                </td>
                <td
                    colSpan={3}
                    className="px-3 py-1.5 font-bold italic uppercase text-center border border-black align-middle"
                >
                    {qs.service?.name || `Servicio #${qs.service_id}`}
                </td>
            </tr>

            <tr>
                <td className="px-2.5 py-2 font-black uppercase border border-black bg-gray-50 align-middle">
                    DESCRIPCION DE ENTREGABLE
                </td>
                <td
                    colSpan={3}
                    className="px-3 py-2 text-[10.5px] leading-relaxed whitespace-pre-line text-gray-900 border border-black align-top"
                >
                    {qs.service?.description || 'Sin descripción de entregables.'}
                </td>
            </tr>

            {linkedFloorGroup && (
                <>
                    <tr>
                        <td className="px-2.5 py-1.5 font-black uppercase border border-black bg-gray-50 align-middle">
                            TIPO DE PROYECTO
                        </td>
                        <td
                            colSpan={3}
                            className="px-3 py-1.5 font-bold italic uppercase text-center border border-black align-middle"
                        >
                            <div>{linkedFloorGroup.table_name}</div>
                            {sharedServiceNames.length > 1 && (
                                <div className="text-[9px] not-italic font-normal text-gray-600">
                                    ({sharedServiceNames.join(', ')})
                                </div>
                            )}
                        </td>
                    </tr>

                    {filledFloors.map((floor) => (
                        <tr key={`${qs.id}-fl-${floor.id}`}>
                            <td className="px-2.5 py-1 font-black italic uppercase border border-black bg-gray-50 align-middle">
                                {floor.name}
                            </td>
                            <td
                                colSpan={2}
                                className="px-2.5 py-1 text-[10.5px] uppercase text-center border border-black align-middle"
                            >
                                {floor.description || '—'}
                            </td>
                            <td className="px-2 py-1 font-mono font-semibold text-center border border-black align-middle">
                                {(Number(floor.area) || 0) > 0
                                    ? `${Number(floor.area).toFixed(2)} m²`
                                    : '—'}
                            </td>
                        </tr>
                    ))}
                </>
            )}

            <tr>
                <td colSpan={2} className="px-3 py-1.5 border border-black align-middle">
                    {metrics.length === 0 ? (
                        <span className="text-gray-500 italic text-[10.5px]">
                            Sin variables adicionales
                        </span>
                    ) : (
                        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
                            {metrics.map((m) => (
                                <div
                                    key={m.label}
                                    className="inline-flex items-center gap-1.5 text-[11px]"
                                >
                                    <span className="font-black uppercase">{m.label}:</span>
                                    <span className="font-mono font-semibold">
                                        {m.formattedValue}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </td>
                <td className="px-2 py-1.5 font-black uppercase text-[10px] border border-black bg-gray-50 text-center align-middle">
                    DESCUENTO APLICADO
                </td>
                <td className="px-2 py-1.5 font-mono font-bold text-center border border-black align-middle">
                    {serviceDiscount.toFixed(2)}%
                </td>
            </tr>

            <tr>
                <td className="px-2.5 py-1.5 font-black uppercase border border-black bg-gray-50 align-middle">
                    MONTO REAL (Bs)
                </td>
                <td className="px-2.5 py-1.5 font-mono font-bold text-center border border-black align-middle">
                    Bs. {formatCurrency(serviceReal)}
                </td>
                <td className="px-2 py-1.5 font-black italic uppercase text-[10px] border border-black bg-yellow-300 text-center align-middle">
                    MONTO ACORDADO (Bs)
                </td>
                <td className="px-2 py-1 border border-black bg-yellow-300 text-center align-middle">
                    <div className="flex items-center justify-center gap-1 print:hidden">
                        <span className="font-black text-xs">Bs.</span>
                        <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={rawAgreedStr}
                            onChange={(e) => onChangeAgreed(qs.service_id, e.target.value)}
                            disabled={isLocked}
                            className="w-full min-w-0 font-mono font-black text-center text-xs text-black bg-white/80 border border-black/30 rounded px-1.5 py-0.5 focus:outline-none focus:border-black"
                        />
                    </div>
                    <span className="hidden print:inline font-mono font-black text-xs">
                        Bs. {formatCurrency(serviceAgreed)}
                    </span>
                </td>
            </tr>
        </Fragment>
    );
}
