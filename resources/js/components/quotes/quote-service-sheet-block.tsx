import { X } from 'lucide-react';
import {
    evaluateServiceInfoOptions,
    evaluateServiceScopeAndFormulas,
    type FormulaItem,
    type ParameterItem,
    type ServiceInfoColumnData,
    type ServiceItem,
    type VariableItem,
} from '@/lib/quote-services';

interface QuoteServiceSheetBlockProps {
    service: ServiceItem;
    designParameters?: Record<string, string>;
    availableParameters?: ParameterItem[];
    variablesValues?: Record<string, string>;
    serviceInfoParameterGroup?: string;
    onChangeVariable: (serviceId: number, varName: string, value: string) => void;
    onRemoveService: (serviceId: number) => void;
}

type BlockColumn =
    | {
        kind: 'variable';
        variable: VariableItem;
    }
    | {
        kind: 'parameter';
        group: string;
        label: string;
        items: ParameterItem[];
    }
    | {
        kind: 'formula';
        formula: FormulaItem;
    }
    | {
        kind: 'info';
        data: ServiceInfoColumnData;
    };

export function QuoteServiceSheetBlock({
    service,
    designParameters = {},
    availableParameters = [],
    variablesValues = {},
    serviceInfoParameterGroup = '',
    onChangeVariable,
    onRemoveService,
}: QuoteServiceSheetBlockProps) {
    // 1. Construir el scope único y evaluar en cadena todas las fórmulas del servicio
    const { values, referencedServiceParamGroups, formulaEvaluations } =
        evaluateServiceScopeAndFormulas(
            service,
            designParameters,
            availableParameters,
            variablesValues,
            serviceInfoParameterGroup
        );

    // 2. Generar columnas ordenadas directamente desde las fórmulas y sus variables dinámicas y parámetros:
    // [variables dinámicas] -> [parámetros de servicio] -> [fórmula visible] -> [siguiente fórmula...]
    const columns: BlockColumn[] = [];
    const seenVarNames = new Set<string>();
    const seenParamGroups = new Set<string>();

    service.formulas?.forEach((formula) => {
        // 1. Variables dinámicas asociadas a esta fórmula
        formula.variables
            ?.filter((v) => v.type === 'dynamic')
            .forEach((v) => {
                if (!seenVarNames.has(v.name)) {
                    seenVarNames.add(v.name);
                    columns.push({ kind: 'variable', variable: v });
                }
            });

        // 2. Parámetros de servicio referenciados en esta fórmula (ej. viatico)
        referencedServiceParamGroups.forEach((pg) => {
            const regex = new RegExp(`\\b${pg.group}\\b`, 'i');
            if (regex.test(formula.expression) && !seenParamGroups.has(pg.group)) {
                seenParamGroups.add(pg.group);
                columns.push({
                    kind: 'parameter',
                    group: pg.group,
                    label: pg.label,
                    items: pg.items,
                });
            }
        });

        // 3. Si la fórmula está configurada como visible, agregar su columna de resultado
        if (formula.is_visible !== false) {
            columns.push({ kind: 'formula', formula });
        }
    });

    // 5. Columna informativa comercial al final (después del Subtotal) configurada desde settings
    if (columns.length > 0 && serviceInfoParameterGroup) {
        const formulasList = service.formulas || [];
        const subtotalFormula =
            formulasList.find((f) => f.is_subtotal) ??
            [...formulasList].reverse().find((f) => f.is_visible !== false) ??
            (formulasList.length > 0 ? formulasList[formulasList.length - 1] : null);
        const subtotalEval = subtotalFormula
            ? formulaEvaluations[subtotalFormula.id ?? subtotalFormula.name]
            : undefined;
        const serviceSubtotal =
            subtotalEval?.success && subtotalEval.isNumeric
                ? Number(subtotalEval.result) || 0
                : 0;
        const subtotalReady = Boolean(subtotalEval?.success && subtotalEval.isNumeric);

        const infoColumn = evaluateServiceInfoOptions(
            serviceInfoParameterGroup,
            availableParameters,
            values,
            serviceSubtotal,
            subtotalReady
        );
        if (infoColumn) {
            columns.push({ kind: 'info', data: infoColumn });
        }
    }

    return (
        <div className="rounded-xl border border-[#003e65]/45 bg-white shadow-2xs overflow-hidden text-slate-900 print-break-inside-avoid">
            {/* 1. Cabecera del servicio: pestaña navy + triángulo dorado y botón Quitar */}
            <div className="bg-white border-b border-slate-200 flex items-center justify-between gap-2 pr-3">
                <div className="flex items-stretch min-w-0">
                    <div className="bg-[#002845] text-white font-black uppercase text-[11px] tracking-wider px-4 py-1.5 rounded-br-md truncate">
                        {service.name}
                    </div>
                    <div
                        className="w-3 bg-[#fbad03] -ml-1 shrink-0"
                        style={{ clipPath: 'polygon(35% 0, 100% 100%, 0 100%)' }}
                        aria-hidden="true"
                    />
                </div>

                <button
                    type="button"
                    onClick={() => onRemoveService(service.id)}
                    className="inline-flex items-center gap-1 text-[10.5px] font-bold text-slate-500 hover:text-rose-600 hover:bg-rose-50 px-2 py-0.5 rounded transition-colors shrink-0 cursor-pointer"
                    title="Quitar servicio de la cotización"
                >
                    <X className="size-3" />
                    <span>Quitar</span>
                </button>
            </div>

            {/* 2. Franja horizontal de métricas (variables editables + parámetros + fórmulas + modalidad) */}
            {columns.length === 0 ? (
                <div className="bg-slate-50 border-b border-slate-200 px-4 py-2.5 text-center text-[11px] text-slate-500 italic">
                    Este servicio no cuenta con fórmulas configuradas en el sistema.
                </div>
            ) : (
                <div className="bg-slate-100/80 border-b border-slate-300 flex flex-wrap sm:flex-nowrap items-stretch divide-y sm:divide-y-0 sm:divide-x divide-slate-300 text-[10.5px]">
                    {columns.map((col) => {
                        if (col.kind === 'variable') {
                            const v = col.variable;
                            const isString = v.value_type === 'string';
                            const hasOptions = Array.isArray(v.options) && v.options.length > 0;
                            const val =
                                variablesValues[v.name] ??
                                v.default_value ??
                                (hasOptions ? v.options![0] : '');

                            return (
                                <div
                                    key={`cell-var-${v.name}`}
                                    className="px-3 py-2 flex-1 min-w-[82px] flex flex-col items-center justify-center text-center focus-within:bg-[#fdf6e2]/50 transition-colors"
                                >
                                    <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-600">
                                        {v.name}:
                                    </span>
                                    {isString && hasOptions ? (
                                        <select
                                            value={val}
                                            onChange={(e) =>
                                                onChangeVariable(service.id, v.name, e.target.value)
                                            }
                                            className="mt-0.5 w-full max-w-[7rem] text-center font-mono font-black text-xs bg-transparent border-b-2 border-dashed border-[#003e65]/40 hover:border-[#003e65] focus:border-[#002845] focus:outline-hidden p-0.5 text-slate-950 transition-colors cursor-pointer"
                                        >
                                            {v.options!.map((opt) => (
                                                <option
                                                    key={opt}
                                                    value={opt}
                                                    className="bg-white text-slate-950"
                                                >
                                                    {opt}
                                                </option>
                                            ))}
                                        </select>
                                    ) : isString ? (
                                        <input
                                            type="text"
                                            value={val}
                                            onChange={(e) =>
                                                onChangeVariable(service.id, v.name, e.target.value)
                                            }
                                            placeholder={v.default_value || ''}
                                            className="mt-0.5 w-full max-w-[6.5rem] text-center font-mono font-black text-xs bg-transparent border-b-2 border-dashed border-[#003e65]/40 hover:border-[#003e65] focus:border-[#002845] focus:outline-hidden p-0.5 text-slate-950 transition-colors"
                                        />
                                    ) : (
                                        <input
                                            type="number"
                                            min="0"
                                            step="any"
                                            value={val}
                                            onChange={(e) =>
                                                onChangeVariable(service.id, v.name, e.target.value)
                                            }
                                            placeholder={v.default_value || '0'}
                                            className="mt-0.5 w-full max-w-[6.5rem] text-center font-mono font-black text-xs bg-transparent border-b-2 border-dashed border-[#003e65]/40 hover:border-[#003e65] focus:border-[#002845] focus:outline-hidden p-0.5 text-slate-950 transition-colors"
                                        />
                                    )}
                                </div>
                            );
                        }

                        if (col.kind === 'parameter') {
                            const selectedVal =
                                variablesValues[col.group] !== undefined &&
                                variablesValues[col.group] !== ''
                                    ? String(variablesValues[col.group])
                                    : String(col.items[0]?.value ?? '0');
                            const selectedOpt =
                                col.items.find((item) => String(item.value) === selectedVal) ??
                                col.items[0];

                            return (
                                <div
                                    key={`cell-param-${col.group}`}
                                    className="px-3 py-2 flex-1 min-w-[115px] flex flex-col items-center justify-center text-center focus-within:bg-[#fdf6e2]/50 transition-colors"
                                >
                                    <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-600">
                                        {col.label}:
                                    </span>
                                    <select
                                        value={selectedVal}
                                        onChange={(e) =>
                                            onChangeVariable(service.id, col.group, e.target.value)
                                        }
                                        className="mt-0.5 w-full max-w-[11rem] text-center font-bold text-[11px] bg-transparent border-b-2 border-dashed border-[#2684a8]/60 hover:border-[#003e65] focus:border-[#002845] focus:outline-hidden p-0.5 text-slate-950 transition-colors cursor-pointer"
                                        title={`Seleccionar ${col.label}`}
                                    >
                                        {col.items.map((opt) => (
                                            <option
                                                key={opt.id}
                                                value={String(opt.value)}
                                                className="bg-white text-slate-950 text-xs"
                                            >
                                                {opt.type === 'text'
                                                    ? opt.name
                                                    : opt.type === 'percentage'
                                                      ? `${opt.name} (${opt.value}%)`
                                                      : `${opt.name} (${Number(opt.value).toLocaleString('en-US', { minimumFractionDigits: 0 })} Bs.)`}
                                            </option>
                                        ))}
                                    </select>
                                    {selectedOpt?.description && (
                                        <span className="mt-0.5 text-[9px] text-slate-600 whitespace-pre-line leading-tight">
                                            {selectedOpt.description}
                                        </span>
                                    )}
                                </div>
                            );
                        }

                        if (col.kind === 'info') {
                            return (
                                <div
                                    key={`cell-info-${col.data.group}`}
                                    className="px-3.5 py-2 flex-[2.2] min-w-[190px] flex flex-col justify-center text-left"
                                >
                                    <span className="text-[9.5px] font-bold uppercase tracking-wider text-[#002845]">
                                        {col.data.label}:
                                    </span>
                                    <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[10px] leading-snug text-slate-800">
                                        {col.data.options.map((opt, idx) => (
                                            <span
                                                key={opt.id}
                                                className="inline-flex items-baseline gap-1"
                                            >
                                                {idx > 0 && (
                                                    <span className="text-slate-400 font-normal mr-1">
                                                        |
                                                    </span>
                                                )}
                                                <span className="font-semibold text-slate-900">
                                                    {opt.isText ? opt.name : `${opt.name}:`}
                                                </span>
                                                {!opt.isText && (
                                                    <span className="font-mono font-black text-[#002845] whitespace-nowrap tabular-nums">
                                                        {opt.amount !== null
                                                            ? `Bs. ${opt.amount.toLocaleString(
                                                                  'en-US',
                                                                  {
                                                                      minimumFractionDigits: 2,
                                                                      maximumFractionDigits: 2,
                                                                  }
                                                              )}`
                                                            : '—'}
                                                    </span>
                                                )}
                                                {opt.description && (
                                                    <span className="text-[9.5px] text-slate-600">
                                                        ({opt.description.replace(/\n+/g, ', ')})
                                                    </span>
                                                )}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            );
                        }

                        const f = col.formula;
                        const evaluation = formulaEvaluations[f.id ?? f.name] ?? {
                            success: false,
                            isNumeric: false,
                            result: 0,
                            formattedResult: '0',
                            intermediateResults: {},
                            error: 'Sin evaluar',
                        };
                        const displayResult = evaluation.success
                            ? evaluation.isNumeric !== false &&
                              typeof evaluation.result === 'number'
                                ? `Bs. ${evaluation.result.toLocaleString('en-US', {
                                      minimumFractionDigits: f.is_subtotal ? 2 : 0,
                                      maximumFractionDigits: 2,
                                  })}`
                                : String(evaluation.result)
                            : 'Bs. —';

                        return (
                            <div
                                key={`cell-form-${f.name}`}
                                className="px-3 py-2 flex-1 min-w-[100px] flex flex-col items-center justify-center text-center"
                                title={evaluation.error}
                            >
                                <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-600">
                                    {f.name}:
                                </span>
                                <span
                                    className={`font-mono font-black mt-0.5 whitespace-nowrap tabular-nums ${
                                        !evaluation.success
                                            ? 'text-slate-400 text-xs'
                                            : f.is_subtotal
                                              ? 'text-[13px] text-[#002845]'
                                              : 'text-xs text-slate-900'
                                    }`}
                                >
                                    {displayResult}
                                </span>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* 3. Descripción de entregables */}
            <div className="px-4 py-2.5 bg-white text-[10.5px] leading-relaxed text-slate-800">
                <div className="font-black uppercase tracking-wide text-[#002845] mb-0.5 text-[9.5px]">
                    DESCRIPCIÓN DE ENTREGABLES:
                </div>
                <p className="whitespace-pre-line">
                    {service.description || 'Sin descripción configurada.'}
                </p>
            </div>
        </div>
    );
}
