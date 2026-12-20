import { Lock } from 'lucide-react';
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
 * Tarjeta corporativa por cada servicio asignado en la Hoja de Designación:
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
        projectTypeOptions.length > 0 && projectType && !projectTypeOptions.includes(projectType)
            ? [projectType, ...projectTypeOptions]
            : projectTypeOptions;

    return (
        <div className="rounded-xl border border-[#003e65]/50 bg-white overflow-hidden shadow-2xs">
            {/* Cabecera azul marino con línea dorada y COD */}
            <div className="bg-[#002845] text-white px-4 py-1.5 border-b-2 border-[#fbad03] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <span className="font-black uppercase text-[11px] tracking-wider">
                        SERVICIO {index + 1}
                    </span>
                    {isRowLocked && (
                        <span
                            className="inline-flex items-center gap-1 rounded bg-emerald-500/20 border border-emerald-300/40 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-100 normal-case tracking-normal"
                            title="Este servicio ya tiene Contrato emitido y no puede modificarse"
                        >
                            <Lock className="size-2.5" />
                            Con contrato
                        </span>
                    )}
                </div>

                <span className="font-mono italic font-bold text-[11px] text-white/95">
                    COD: {serviceCode || '—'}
                </span>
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

                    <tr>
                        <td className="bg-slate-50 px-3.5 py-1.5 font-bold uppercase text-slate-700 border-r border-slate-200">
                            TIPO DE PROYECTO
                        </td>
                        <td colSpan={3} className="px-2.5 py-1">
                            {resolvedProjectTypeOptions.length > 0 ? (
                                <select
                                    value={projectType}
                                    onChange={(e) =>
                                        onChangeProjectType(qs.service_id, e.target.value)
                                    }
                                    disabled={rowDisabled}
                                    className="w-full font-semibold uppercase text-[11px] text-slate-950 bg-amber-50/70 disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-500 border border-dashed border-slate-400 rounded px-2 py-1 focus:outline-none focus:border-[#003e65] cursor-pointer disabled:cursor-not-allowed"
                                >
                                    <option value="" className="bg-white text-slate-500">
                                        — SELECCIONAR CATEGORÍA —
                                    </option>
                                    {resolvedProjectTypeOptions.map((opt) => (
                                        <option
                                            key={opt}
                                            value={opt}
                                            className="bg-white text-slate-950"
                                        >
                                            {opt.toUpperCase()}
                                        </option>
                                    ))}
                                </select>
                            ) : (
                                <input
                                    type="text"
                                    maxLength={255}
                                    value={projectType}
                                    onChange={(e) =>
                                        onChangeProjectType(qs.service_id, e.target.value)
                                    }
                                    disabled={rowDisabled}
                                    placeholder="Ej. RESIDENCIAL"
                                    className="w-full font-semibold uppercase text-[11px] text-slate-950 bg-amber-50/70 disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-500 border border-dashed border-slate-400 rounded px-2 py-1 focus:outline-none focus:border-[#003e65]"
                                />
                            )}
                        </td>
                    </tr>

                    {linkedFloorGroup &&
                        (linkedFloorGroup.floors || []).map((floor) => (
                            <tr key={`${qs.id}-des-fl-${floor.id}`}>
                                <td className="bg-slate-50 px-3.5 py-1 font-bold uppercase text-slate-700 border-r border-slate-200">
                                    {floor.name}
                                </td>
                                <td
                                    colSpan={2}
                                    className="px-3.5 py-1 text-[10.5px] uppercase text-slate-800 border-r border-slate-200"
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

                    <tr className="bg-slate-100/70">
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
                                <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10.5px]">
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
                        <td className="bg-slate-50 px-3.5 py-1.5 font-bold uppercase text-slate-700 text-center border-r border-slate-200">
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
}
