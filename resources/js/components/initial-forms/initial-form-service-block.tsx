import { Lock } from 'lucide-react';
import { Fragment } from 'react';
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
}: {
    value: string;
    options: string[];
    disabled: boolean;
    onChange: (val: string) => void;
}) {
    return (
        <>
            <select
                value={value}
                onChange={(e) => onChange(e.target.value)}
                disabled={disabled}
                className="w-full text-center font-semibold italic uppercase text-[11px] text-black bg-gray-100 border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-[#003e65] cursor-pointer print:hidden"
            >
                {options.map((opt) => (
                    <option key={opt} value={opt}>
                        {opt.toUpperCase()}
                    </option>
                ))}
            </select>
            <span className="hidden print:block text-center font-semibold italic uppercase text-[11px]">
                {value.toUpperCase()}
            </span>
        </>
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
 * Bloque repetible por cada servicio tomado en el Formulario Inicial:
 * código propio (COD), entregables, pisos, modalidad/emisión/m2 y descuento editable.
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
        serviceDiscount,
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
        <Fragment>
            <tr>
                <td
                    colSpan={2}
                    className="bg-[#2684a8]/15 text-[#003e65] px-2.5 py-1.5 font-black uppercase text-[10.5px] tracking-wider border border-black align-middle"
                >
                    <div className="flex items-center gap-2">
                        <span>SERVICIO {index + 1}</span>
                        {isRowLocked && (
                            <span
                                className="inline-flex items-center gap-1 rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-bold text-emerald-800 normal-case tracking-normal print:hidden"
                                title="Este servicio ya tiene Contrato emitido y sus montos están congelados"
                            >
                                <Lock className="size-2.5" />
                                Con contrato
                            </span>
                        )}
                    </div>
                </td>
                <td
                    colSpan={2}
                    className="bg-[#2684a8]/15 px-2.5 py-1 border border-black align-middle"
                >
                    <div className="flex items-center justify-end gap-1.5">
                        <span className="font-black italic text-[10.5px] text-[#003e65] shrink-0">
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
                            className="w-28 text-center font-mono font-black text-[11px] text-[#003e65] bg-white disabled:bg-gray-100 disabled:text-gray-600 border border-dashed border-gray-400 rounded px-1.5 py-0.5 focus:outline-none focus:border-[#003e65] print:hidden"
                        />
                        <span className="hidden print:inline font-mono font-black text-[11px] text-[#003e65]">
                            {serviceCode || '—'}
                        </span>
                    </div>
                </td>
            </tr>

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
                            {linkedFloorGroup.table_name}
                        </td>
                    </tr>

                    {(linkedFloorGroup.floors || []).map((floor) => (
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
                <td colSpan={2} className="px-2.5 py-1.5 border border-black bg-gray-50/70 align-middle">
                    <div className="flex items-center gap-2">
                        <span className="font-black uppercase text-[10px] shrink-0">
                            MODALIDAD DE PAGO:
                        </span>
                        {resolvedPaymentOptions.length > 0 ? (
                            <div className="flex-1 min-w-0">
                                <SelectCell
                                    value={paymentMethod || resolvedPaymentOptions[0]}
                                    options={resolvedPaymentOptions}
                                    disabled={rowDisabled}
                                    onChange={(val) =>
                                        onChangeServiceEntry(qs.service_id, 'paymentMethod', val)
                                    }
                                />
                            </div>
                        ) : (
                            <>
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
                                    className="w-full min-w-0 text-center font-semibold italic uppercase text-[11px] text-black bg-amber-50/70 border border-dashed border-gray-400 rounded px-2 py-0.5 focus:outline-none focus:border-[#003e65] print:hidden"
                                />
                                <span className="hidden print:inline font-semibold italic uppercase text-[11px]">
                                    {(paymentMethod || '—').toUpperCase()}
                                </span>
                            </>
                        )}
                    </div>
                </td>

                <td className="px-2 py-1 border border-black bg-gray-50/70 text-center align-middle">
                    <div className="text-[9px] font-black uppercase text-gray-600 mb-0.5">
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

                <td className="px-2 py-1 border border-black bg-gray-50/70 text-center align-middle">
                    {variableMetrics.length === 0 ? (
                        <div>
                            <div className="text-[9px] font-black uppercase text-gray-600">
                                M2 INICIALES
                            </div>
                            <div className="font-mono font-bold text-[11px]">—</div>
                        </div>
                    ) : (
                        <div className="space-y-0.5">
                            {variableMetrics.map((m) => (
                                <div key={m.label}>
                                    <div className="text-[9px] font-black uppercase text-gray-600">
                                        {m.label}
                                    </div>
                                    <div className="font-mono font-bold text-[11px]">
                                        {m.formattedValue || '—'}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </td>
            </tr>

            <tr>
                <td className="px-2.5 py-1.5 border border-black bg-gray-50 text-center align-middle">
                    <div className="text-[9px] font-black uppercase text-gray-600">
                        MONTO REAL (Bs)
                    </div>
                    <div className="font-mono font-bold text-[11.5px]">
                        Bs. {formatCurrency(serviceReal)}
                    </div>
                </td>

                <td className="px-2.5 py-1.5 border border-black bg-gray-50 text-center align-middle">
                    {formulaMetrics.length === 0 ? (
                        <div>
                            <div className="text-[9px] font-black uppercase text-gray-600">
                                ARANCEL
                            </div>
                            <div className="font-mono font-bold text-[11.5px]">—</div>
                        </div>
                    ) : (
                        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-0.5">
                            {formulaMetrics.map((m) => (
                                <div key={m.label}>
                                    <div className="text-[9px] font-black uppercase text-gray-600">
                                        {m.label}
                                    </div>
                                    <div className="font-mono font-bold text-[11.5px]">
                                        {m.formattedValue}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </td>

                <td className="px-2 py-1 border border-black bg-gray-50 text-center align-middle">
                    <div className="text-[9px] font-black uppercase text-gray-600 mb-0.5">
                        DESCUENTO APLICADO
                    </div>
                    <div className="flex items-center justify-center gap-1 print:hidden">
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
                            className="w-full min-w-0 font-mono font-bold text-center text-[11px] text-black bg-amber-50/70 disabled:bg-gray-100 disabled:text-gray-600 border border-dashed border-gray-400 rounded px-1 py-0.5 focus:outline-none focus:border-[#003e65]"
                        />
                        <span className="font-bold text-[11px]">%</span>
                    </div>
                    <span className="hidden print:inline font-mono font-bold text-[11px]">
                        {serviceDiscount}%
                    </span>
                </td>

                <td className="px-2 py-1.5 border border-black bg-yellow-300 text-center align-middle">
                    <div className="text-[9px] font-black italic uppercase">
                        MONTO ACORDADO (Bs)
                    </div>
                    <div className="font-mono font-black text-xs">
                        Bs. {formatIntegerCurrency(serviceAgreed)}
                    </div>
                </td>
            </tr>
        </Fragment>
    );
}
