import { Lock } from 'lucide-react';
import {
    formatCurrency,
    formatIntegerCurrency,
    type ServiceBlockData,
    type ServiceFormEntry,
} from '@/lib/initial-forms';

export function SelectCell({
    value,
    options,
    disabled,
    onChange,
    placeholder = 'Seleccione una opción',
}: {
    value: string;
    options: string[];
    disabled: boolean;
    onChange: (val: string) => void;
    placeholder?: string;
}) {
    return (
        <select
            value={value}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            className={`w-full font-semibold uppercase text-[11px] bg-amber-50/70 border border-dashed border-slate-400 rounded px-2 py-1 focus:outline-none focus:border-[#003e65] cursor-pointer disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed ${
                value === '' ? 'text-slate-400' : 'text-slate-950'
            }`}
        >
            <option value="" className="bg-white text-slate-400">
                {placeholder.toUpperCase()}
            </option>
            {options.map((opt) => (
                <option key={opt} value={opt} className="bg-white text-slate-950">
                    {opt.toUpperCase()}
                </option>
            ))}
        </select>
    );
}

interface InitialFormServiceBlockProps {
    block: ServiceBlockData;
    index: number;
    isLocked: boolean;
    isRowLocked?: boolean;
    paymentOptions: string[];
    invoiceOptions: string[];
    onChangeServiceEntry: (
        serviceId: number,
        field: keyof ServiceFormEntry,
        value: string
    ) => void;
}

/**
 * Tarjeta corporativa por cada servicio tomado en el Formulario Inicial:
 * código propio (COD), entregables, pisos con m², modalidad/emisión y descuento editable.
 */
export function InitialFormServiceBlock({
    block,
    index,
    isLocked,
    isRowLocked = false,
    paymentOptions,
    invoiceOptions,
    onChangeServiceEntry,
}: InitialFormServiceBlockProps) {
    const rowDisabled = isLocked || isRowLocked;
    const {
        qs,
        metrics,
        linkedFloorGroup,
        serviceReal,
        serviceCode,
        rawDiscountStr,
        serviceAgreed,
        paymentMethod,
        invoiceType,
    } = block;

    const variableMetrics = metrics.filter((m) => m.kind === 'variable');
    const formulaMetrics = metrics.filter((m) => m.kind === 'formula');
    const resolvedPaymentOptions =
        paymentOptions.length > 0 && paymentMethod && !paymentOptions.includes(paymentMethod)
            ? [...paymentOptions, paymentMethod]
            : paymentOptions;

    return (
        <div className="rounded-xl border border-[#003e65]/50 bg-white overflow-hidden shadow-2xs">
            {/* Cabecera azul marino con línea dorada y COD editable */}
            <div className="bg-[#002845] text-white px-4 py-1.5 border-b-2 border-[#fbad03] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <span className="font-black uppercase text-[11px] tracking-wider">
                        SERVICIO {index + 1}
                    </span>
                    {isRowLocked && (
                        <span
                            className="inline-flex items-center gap-1 rounded bg-emerald-500/20 border border-emerald-300/40 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-100 normal-case tracking-normal"
                            title="Este servicio ya tiene Contrato emitido y sus montos están congelados"
                        >
                            <Lock className="size-2.5" />
                            Con contrato
                        </span>
                    )}
                </div>

                <div className="flex items-center gap-1.5">
                    <span className="font-mono italic font-bold text-[11px] text-white/90 shrink-0">
                        COD:
                    </span>
                    <input
                        type="text"
                        maxLength={30}
                        value={serviceCode}
                        onChange={(e) =>
                            onChangeServiceEntry(qs.service_id, 'serviceCode', e.target.value)
                        }
                        disabled={rowDisabled}
                        placeholder="0001/2026"
                        className="w-28 text-center font-mono font-bold text-[11px] text-[#002845] bg-white/95 disabled:bg-white/20 disabled:text-white/80 border border-dashed border-[#fbad03] rounded px-1.5 py-0.5 focus:outline-none focus:ring-1 focus:ring-[#fbad03]"
                    />
                </div>
            </div>

            <table className="w-full table-fixed border-collapse text-[11px]">
                <colgroup>
                    <col style={{ width: '25%' }} />
                    <col style={{ width: '25%' }} />
                    <col style={{ width: '25%' }} />
                    <col style={{ width: '25%' }} />
                </colgroup>

                <tbody className="divide-y divide-slate-200">
                    <tr>
                        <td className="bg-slate-50 px-3.5 py-1.5 font-bold uppercase text-slate-700 border-r border-slate-200">
                            SERVICIO TOMADO
                        </td>
                        <td
                            colSpan={3}
                            className="px-3.5 py-1.5 font-black uppercase text-[#002845]"
                        >
                            {qs.service?.name || `Servicio #${qs.service_id}`}
                        </td>
                    </tr>

                    <tr>
                        <td colSpan={4} className="px-3.5 py-2 bg-white">
                            <div className="text-[9.5px] font-black uppercase text-[#002845] mb-0.5">
                                DESCRIPCIÓN DE ENTREGABLE
                            </div>
                            <div className="text-[10.5px] leading-relaxed text-slate-800 whitespace-pre-line">
                                {qs.service?.description || 'Sin descripción de entregables.'}
                            </div>
                        </td>
                    </tr>

                    {linkedFloorGroup && (
                        <>
                            <tr>
                                <td className="bg-slate-50 px-3.5 py-1.5 font-bold uppercase text-slate-700 border-r border-slate-200">
                                    TABLA
                                </td>
                                <td
                                    colSpan={3}
                                    className="px-3.5 py-1.5 font-bold uppercase text-slate-900"
                                >
                                    {linkedFloorGroup.table_name}
                                </td>
                            </tr>

                            {(linkedFloorGroup.floors || []).map((floor) => (
                                <tr key={`${qs.id}-fl-${floor.id}`}>
                                    <td className="bg-slate-50 px-3.5 py-1 font-bold text-slate-700 border-r border-slate-200">
                                        {floor.name}
                                    </td>
                                    <td
                                        colSpan={2}
                                        className="px-3.5 py-1 text-[10.5px] text-slate-800 border-r border-slate-200"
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

                    {/* Modalidad de pago, Emisión y Variables */}
                    <tr>
                        <td colSpan={2} className="px-3 py-1.5 border-r border-slate-200">
                            <div className="flex items-center gap-2">
                                <span className="font-bold uppercase text-slate-600 text-[9.5px] shrink-0">
                                    MODALIDAD DE PAGO:
                                </span>
                                {resolvedPaymentOptions.length > 0 ? (
                                    <div className="flex-1 min-w-0">
                                        <SelectCell
                                            value={paymentMethod}
                                            options={resolvedPaymentOptions}
                                            disabled={rowDisabled}
                                            onChange={(val) =>
                                                onChangeServiceEntry(
                                                    qs.service_id,
                                                    'paymentMethod',
                                                    val
                                                )
                                            }
                                        />
                                    </div>
                                ) : (
                                    <input
                                        type="text"
                                        maxLength={100}
                                        value={paymentMethod}
                                        onChange={(e) =>
                                            onChangeServiceEntry(
                                                qs.service_id,
                                                'paymentMethod',
                                                e.target.value
                                            )
                                        }
                                        disabled={rowDisabled}
                                        placeholder="Ej. Al contado / 2 pagos"
                                        className="w-full min-w-0 font-semibold uppercase text-[11px] text-slate-950 bg-amber-50/70 border border-dashed border-slate-400 rounded px-2 py-1 focus:outline-none focus:border-[#003e65] disabled:bg-slate-100 disabled:border-slate-200"
                                    />
                                )}
                            </div>
                        </td>

                        <td className="px-2.5 py-1.5 text-center border-r border-slate-200">
                            <div className="text-[8.5px] font-bold uppercase text-slate-500 mb-0.5">
                                EMISIÓN
                            </div>
                            <SelectCell
                                value={invoiceType}
                                options={invoiceOptions}
                                disabled={rowDisabled}
                                onChange={(val) =>
                                    onChangeServiceEntry(qs.service_id, 'invoiceType', val)
                                }
                            />
                        </td>

                        <td className="px-3 py-1.5 text-center">
                            {variableMetrics.length === 0 ? (
                                <>
                                    <div className="text-[8.5px] font-bold uppercase text-slate-500">
                                        M2 INICIALES
                                    </div>
                                    <div className="font-mono font-bold text-slate-900">—</div>
                                </>
                            ) : (
                                <div className="space-y-0.5">
                                    {variableMetrics.map((m) => (
                                        <div key={m.label}>
                                            <div className="text-[8.5px] font-bold uppercase text-slate-500">
                                                {m.label}
                                            </div>
                                            <div className="font-mono font-bold text-slate-900">
                                                {m.formattedValue || '—'}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </td>
                    </tr>

                    {/* Franja económica */}
                    <tr className="bg-slate-100/80">
                        <td className="px-3 py-2 text-center border-r border-slate-200">
                            <div className="text-[8.5px] font-bold uppercase text-slate-600">
                                MONTO REAL (Bs)
                            </div>
                            <div className="font-mono font-bold text-slate-900 text-[11.5px]">
                                Bs. {formatCurrency(serviceReal)}
                            </div>
                        </td>

                        <td className="px-3 py-2 text-center border-r border-slate-200">
                            {formulaMetrics.length === 0 ? (
                                <>
                                    <div className="text-[8.5px] font-bold uppercase text-slate-600">
                                        ARANCEL
                                    </div>
                                    <div className="font-mono font-bold text-slate-900 text-[11.5px]">
                                        —
                                    </div>
                                </>
                            ) : (
                                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-0.5">
                                    {formulaMetrics.map((m) => (
                                        <div key={m.label}>
                                            <div className="text-[8.5px] font-bold uppercase text-slate-600">
                                                {m.label}
                                            </div>
                                            <div className="font-mono font-bold text-slate-900 text-[11.5px]">
                                                {m.formattedValue}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </td>

                        <td className="px-2.5 py-2 text-center border-r border-slate-200">
                            <div className="text-[8.5px] font-bold uppercase text-slate-600 mb-0.5">
                                DESCUENTO
                            </div>
                            <div className="flex items-center justify-center gap-1">
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={3}
                                    value={rawDiscountStr}
                                    onChange={(e) => {
                                        const digits = e.target.value.replace(/[^0-9]/g, '');
                                        const clamped =
                                            digits === ''
                                                ? ''
                                                : String(Math.min(100, parseInt(digits, 10)));
                                        onChangeServiceEntry(
                                            qs.service_id,
                                            'discountApplied',
                                            clamped
                                        );
                                    }}
                                    disabled={rowDisabled}
                                    className="w-14 font-mono font-bold text-center text-[11px] text-slate-950 bg-amber-50/90 disabled:bg-slate-200/70 disabled:text-slate-500 border border-dashed border-slate-400 rounded px-1 py-0.5 focus:outline-none focus:border-[#003e65]"
                                />
                                <span className="font-bold text-[11px] text-slate-700">%</span>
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
}
