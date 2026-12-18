import { Lock } from 'lucide-react';
import { Fragment } from 'react';
import type { DesignationBlockData } from '@/lib/designations';

interface DesignationServiceBlockProps {
    block: DesignationBlockData;
    index: number;
    isLocked: boolean;
    isRowLocked?: boolean;
    projectTypeOptions?: string[];
    onChangeProjectType: (serviceId: number, value: string) => void;
}

/**
 * Bloque repetible por cada servicio asignado en la Hoja de Designación:
 * código del servicio (COD), entregables, tipo de proyecto editable,
 * pisos con metraje (m²), M2 iniciales y emisión (sin montos ni aranceles).
 */
export function DesignationServiceBlock({
    block,
    index,
    isLocked,
    isRowLocked = false,
    projectTypeOptions = [],
    onChangeProjectType,
}: DesignationServiceBlockProps) {
    const rowDisabled = isLocked || isRowLocked;
    const {
        qs,
        serviceCode,
        invoiceType,
        projectType,
        linkedFloorGroup,
        variableMetrics,
    } = block;

    const resolvedProjectTypeOptions =
        projectType && !projectTypeOptions.includes(projectType)
            ? [projectType, ...projectTypeOptions]
            : projectTypeOptions;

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
                                title="Este servicio ya tiene Contrato emitido y no puede modificarse"
                            >
                                <Lock className="size-2.5" />
                                Con contrato
                            </span>
                        )}
                    </div>
                </td>
                <td
                    colSpan={2}
                    className="bg-[#2684a8]/15 px-2.5 py-1.5 border border-black text-right align-middle"
                >
                    <span className="font-black italic text-[10.5px] text-[#003e65] mr-1.5">
                        COD:
                    </span>
                    <span className="font-mono font-black text-[11px] text-[#003e65]">
                        {serviceCode || '—'}
                    </span>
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

            <tr>
                <td className="px-2.5 py-1.5 font-black uppercase border border-black bg-gray-50 align-middle">
                    TIPO DE PROYECTO
                </td>
                <td colSpan={3} className="px-2.5 py-1 border border-black align-middle">
                    {resolvedProjectTypeOptions.length > 0 ? (
                        <select
                            value={projectType}
                            onChange={(e) => onChangeProjectType(qs.service_id, e.target.value)}
                            disabled={rowDisabled}
                            className="w-full text-center font-semibold italic uppercase text-[11px] text-black bg-amber-50/70 disabled:bg-gray-100 disabled:text-gray-600 border border-dashed border-gray-400 rounded px-2 py-1 focus:outline-none focus:border-[#003e65] cursor-pointer disabled:cursor-not-allowed print:hidden"
                        >
                            <option value="">— SELECCIONAR CATEGORÍA —</option>
                            {resolvedProjectTypeOptions.map((opt) => (
                                <option key={opt} value={opt}>
                                    {opt.toUpperCase()}
                                </option>
                            ))}
                        </select>
                    ) : (
                        <input
                            type="text"
                            maxLength={255}
                            value={projectType}
                            onChange={(e) => onChangeProjectType(qs.service_id, e.target.value)}
                            disabled={rowDisabled}
                            placeholder="Ej. RESIDENCIAL"
                            className="w-full text-center font-semibold italic uppercase text-[11px] text-black bg-amber-50/70 disabled:bg-gray-100 disabled:text-gray-600 border border-dashed border-gray-400 rounded px-2 py-1 focus:outline-none focus:border-[#003e65] print:hidden"
                        />
                    )}
                    <span className="hidden print:block text-center font-semibold italic uppercase text-[11px]">
                        {projectType ? projectType.toUpperCase() : '—'}
                    </span>
                </td>
            </tr>

            {linkedFloorGroup &&
                (linkedFloorGroup.floors || []).map((floor) => (
                    <tr key={`${qs.id}-des-fl-${floor.id}`}>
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

            <tr>
                <td className="px-2.5 py-1.5 font-black uppercase border border-black bg-gray-50 align-middle">
                    {variableMetrics.length === 1 ? variableMetrics[0].label : 'M2 INICIALES'}
                </td>
                <td className="px-2.5 py-1.5 font-mono font-bold text-center border border-black align-middle">
                    {variableMetrics.length === 0 ? (
                        '—'
                    ) : variableMetrics.length === 1 ? (
                        variableMetrics[0].formattedValue || '—'
                    ) : (
                        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 text-[10.5px]">
                            {variableMetrics.map((m) => (
                                <span key={m.label}>
                                    <span className="font-sans font-black">{m.label}:</span>{' '}
                                    {m.formattedValue || '—'}
                                </span>
                            ))}
                        </div>
                    )}
                </td>
                <td className="px-2 py-1.5 font-black uppercase text-[10.5px] border border-black bg-gray-50 text-center align-middle">
                    EMISIÓN
                </td>
                <td className="px-2 py-1.5 font-semibold italic uppercase text-center border border-black align-middle text-[11px]">
                    {invoiceType.toUpperCase()}
                </td>
            </tr>
        </Fragment>
    );
}
