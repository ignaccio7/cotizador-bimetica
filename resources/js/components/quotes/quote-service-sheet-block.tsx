import { evaluateFormulaChain, type EvaluationResult } from '@/lib/formula-engine';
import {
    resolveFormulaDependencies,
    type FormulaDependencyItem,
} from '@/lib/formula-validator';
import {
    evaluateServiceInfoOptions,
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
    // 1. Identificar parámetros de servicio (scope === 'service') referenciados en las fórmulas
    const allExpressions = (service.formulas || []).map((f) => f.expression).join(' ');
    const serviceParams = availableParameters.filter(
        (p) => p.scope === 'service' && p.group !== serviceInfoParameterGroup
    );

    const serviceParamGroupsMap = new Map<string, { group: string; label: string; items: ParameterItem[] }>();
    serviceParams.forEach((p) => {
        if (!serviceParamGroupsMap.has(p.group)) {
            serviceParamGroupsMap.set(p.group, {
                group: p.group,
                label: p.group_label || p.group,
                items: [],
            });
        }
        serviceParamGroupsMap.get(p.group)!.items.push(p);
    });

    const referencedServiceParamGroups = Array.from(serviceParamGroupsMap.values()).filter((pg) => {
        const regex = new RegExp(`\\b${pg.group}\\b`, 'i');
        return regex.test(allExpressions);
    });

    // 2. Construir el scope con los valores de las variables y parámetros para Math.js
    const values: Record<string, number | string> = {};

    service.formulas?.forEach((f) => {
        f.variables?.forEach((v) => {
            if (v.type === 'dynamic') {
                const userVal = variablesValues[v.name];
                if (v.value_type === 'string') {
                    values[v.name] = userVal !== undefined && userVal !== ''
                        ? userVal
                        : (v.default_value ?? '');
                } else {
                    values[v.name] =
                        userVal !== undefined && userVal !== ''
                            ? Number(userVal) || 0
                            : Number(v.default_value) || 0;
                }
            } else {
                values[v.name] = v.value_type === 'string'
                    ? (v.default_value ?? '')
                    : Number(v.default_value) || 0;
            }
        });
    });

    // Inyectar el valor del parámetro de servicio al scope de Math.js (preservando texto si type === 'text')
    referencedServiceParamGroups.forEach((pg) => {
        const userVal = variablesValues[pg.group];
        const rawVal = userVal !== undefined && userVal !== '' ? userVal : (pg.items[0]?.value ?? 0);
        values[pg.group] = pg.items[0]?.type === 'text' ? String(rawVal) : (Number(rawVal) || 0);
    });

    if (designParameters) {
        Object.entries(designParameters).forEach(([k, val]) => {
            // Parámetros globales de diseño se inyectan a Math.js
            if (val !== undefined && val !== '' && !k.endsWith('_label') && !k.endsWith('_id')) {
                const paramDef = availableParameters.find((p) => p.group === k);
                values[k] = paramDef?.type === 'text' ? String(val) : (Number(val) || 0);
            }
        });
    }

    // 2. Mapear fórmulas del servicio para el resolutor de dependencias en cadena
    const allDependencyFormulas: FormulaDependencyItem[] = (service.formulas || []).map((f) => ({
        id: f.id ?? f.name,
        code: f.code ?? '',
        expression: f.expression,
        name: f.name,
        variables: f.variables,
    }));

    // 3. Generar columnas ordenadas directamente desde las fórmulas y sus variables dinámicas y parámetros:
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

    // 4. Pre-calcular los resultados numéricos de las fórmulas resolviendo dependencias previas
    const formulaEvaluations: Record<number | string, EvaluationResult> = {};
    service.formulas?.forEach((f) => {
        const formulaKey = f.id ?? f.name;
        const dep = allDependencyFormulas.find((df) => df.id === formulaKey);
        if (dep) {
            const { orderedFormulas } = resolveFormulaDependencies(dep, allDependencyFormulas);
            formulaEvaluations[formulaKey] = evaluateFormulaChain(
                f.expression,
                orderedFormulas,
                values
            );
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

    const gridTemplateColumns = [
        'clamp(230px, 38%, 400px)',
        ...(columns.length === 0
            ? ['minmax(220px, 1fr)']
            : columns.map((col) => {
                if (col.kind === 'info') return 'minmax(185px, 1.45fr)';
                if (col.kind === 'parameter') return 'minmax(165px, 1.25fr)';
                if (col.kind === 'variable') return 'minmax(100px, 0.85fr)';
                return 'minmax(130px, 1fr)';
            })),
    ].join(' ');

    return (
        <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden print-break-inside-avoid">
            <div className="w-full overflow-x-auto">
                <div
                    className="grid w-full"
                    style={{
                        gridTemplateColumns,
                        gridTemplateRows: 'auto minmax(72px, auto)',
                    }}
                >
                    {/* FILA 1: CABECERA BICOLOR */}
                    {/* Bloque Izquierdo Dorado */}
                    <div className="sm:sticky sm:left-0 sm:z-10 bg-secondary text-secondary-foreground px-4 py-2.5 flex items-center justify-between border-b border-r border-border shadow-2xs">
                        <span className="font-black text-xs tracking-wider uppercase truncate">
                            {service.name}
                        </span>
                        <button
                            type="button"
                            onClick={() => onRemoveService(service.id)}
                            className="text-[10px] font-bold tracking-wider uppercase text-secondary-foreground/80 hover:text-secondary-foreground hover:underline transition-colors shrink-0 ml-2 cursor-pointer"
                            title="Quitar servicio de la cotización"
                        >
                            Quitar
                        </button>
                    </div>

                    {/* Cabeceras Derechas (Variables en gris + Parámetros + Fórmulas en Navy) */}
                    {columns.length === 0 ? (
                        <div className="bg-muted px-3 py-2.5 text-center flex items-center justify-center font-medium text-[11px] text-muted-foreground italic border-b border-border">
                            Sin fórmulas configuradas
                        </div>
                    ) : (
                        columns.map((col, idx) => {
                            const rightBorder = idx < columns.length - 1 ? 'border-r border-border' : '';

                            if (col.kind === 'variable') {
                                return (
                                    <div
                                        key={`hdr-var-${col.variable.name}`}
                                        className={`min-w-0 bg-muted text-foreground px-2.5 py-2.5 text-center flex items-center justify-center font-black text-[11px] uppercase tracking-wide border-b border-border ${rightBorder}`}
                                        title={col.variable.name.toUpperCase()}
                                    >
                                        {col.variable.name}
                                    </div>
                                );
                            }

                            if (col.kind === 'parameter') {
                                return (
                                    <div
                                        key={`hdr-param-${col.group}`}
                                        className={`min-w-0 bg-[#2684a8]/15 text-[#003e65] dark:text-[#2684a8] px-2.5 py-2.5 text-center flex items-center justify-center font-black text-[10.5px] leading-tight uppercase tracking-wide border-b border-border ${rightBorder}`}
                                        title={col.label.toUpperCase()}
                                    >
                                        <span className="line-clamp-2">{col.label}</span>
                                    </div>
                                );
                            }

                            if (col.kind === 'info') {
                                return (
                                    <div
                                        key={`hdr-info-${col.data.group}`}
                                        className={`min-w-0 bg-[#2684a8]/15 text-[#003e65] dark:text-[#2684a8] px-2.5 py-2.5 text-center flex items-center justify-center font-black text-[10.5px] leading-tight uppercase tracking-wide border-b border-border ${rightBorder}`}
                                        title={col.data.label.toUpperCase()}
                                    >
                                        <span className="line-clamp-2">{col.data.label}</span>
                                    </div>
                                );
                            }

                            return (
                                <div
                                    key={`hdr-form-${col.formula.name}`}
                                    className={`min-w-0 px-2.5 py-2.5 text-center flex items-center justify-center font-black text-[10.5px] leading-tight uppercase bg-primary-950 text-white border-b border-border ${rightBorder}`}
                                    title={col.formula.name}
                                >
                                    <span className="line-clamp-2">{col.formula.name}</span>
                                </div>
                            );
                        })
                    )}

                    {/* FILA 2: CUERPO DEL SERVICIO: DESCRIPCIÓN + INPUTS Y FÓRMULAS */}
                    {/* Columna Izquierda: Descripción Técnica */}
                    <div className="sm:sticky sm:left-0 sm:z-10 bg-card p-4 text-muted-foreground leading-relaxed text-[11px] flex flex-col justify-center border-r border-border">
                        {service.description ? (
                            <p className="font-medium text-foreground">
                                {service.description}
                            </p>
                        ) : (
                            <p className="text-muted-foreground italic">Sin descripción configurada.</p>
                        )}
                    </div>

                    {/* Columnas Derechas en secuencia relacional */}
                    {columns.length === 0 ? (
                        <div className="p-4 flex items-center justify-center text-xs text-muted-foreground italic bg-card">
                            Este servicio no cuenta con fórmulas configuradas en el sistema.
                        </div>
                    ) : (
                        columns.map((col, idx) => {
                            const rightBorder = idx < columns.length - 1 ? 'border-r border-border' : '';

                            if (col.kind === 'variable') {
                                const v = col.variable;
                                const isString = v.value_type === 'string';
                                const hasOptions = Array.isArray(v.options) && v.options.length > 0;
                                const val = variablesValues[v.name] ?? v.default_value ?? (hasOptions ? v.options![0] : '');

                                return (
                                    <div
                                        key={`cell-var-${v.name}`}
                                        className={`min-w-0 p-3 flex flex-col items-center justify-center font-mono font-bold text-foreground text-center bg-card ${rightBorder}`}
                                    >
                                        {isString && hasOptions ? (
                                            <select
                                                value={val}
                                                onChange={(e) =>
                                                    onChangeVariable(service.id, v.name, e.target.value)
                                                }
                                                className="w-full max-w-[7rem] text-center font-mono font-bold text-xs bg-transparent border-b-2 border-dashed border-border hover:border-primary/50 focus:border-primary focus:outline-hidden p-0.5 text-foreground transition-colors cursor-pointer"
                                            >
                                                {v.options!.map((opt) => (
                                                    <option key={opt} value={opt} className="bg-popover text-popover-foreground">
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
                                                className="w-full max-w-[6rem] text-center font-mono font-bold text-sm bg-transparent border-b-2 border-dashed border-border hover:border-primary/50 focus:border-primary focus:outline-hidden p-0.5 text-foreground transition-colors"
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
                                                className="w-full max-w-[6rem] text-center font-mono font-bold text-sm bg-transparent border-b-2 border-dashed border-border hover:border-primary/50 focus:border-primary focus:outline-hidden p-0.5 text-foreground transition-colors"
                                            />
                                        )}
                                    </div>
                                );
                            }

                            if (col.kind === 'parameter') {
                                const selectedVal = variablesValues[col.group] !== undefined && variablesValues[col.group] !== ''
                                    ? String(variablesValues[col.group])
                                    : String(col.items[0]?.value ?? '0');
                                const selectedOpt = col.items.find((item) => String(item.value) === selectedVal) ?? col.items[0];

                                return (
                                    <div
                                        key={`cell-param-${col.group}`}
                                        className={`min-w-0 p-2.5 sm:p-3 flex flex-col items-center justify-center font-mono font-bold text-foreground text-center bg-card ${rightBorder}`}
                                    >
                                        <select
                                            value={selectedVal}
                                            onChange={(e) =>
                                                onChangeVariable(service.id, col.group, e.target.value)
                                            }
                                            className="w-full max-w-[11rem] text-center font-mono font-bold text-xs bg-transparent border-b-2 border-dashed border-[#2684a8]/50 hover:border-primary focus:border-primary focus:outline-hidden p-0.5 text-foreground transition-colors cursor-pointer"
                                            title={`Seleccionar ${col.label}`}
                                        >
                                            {col.items.map((opt) => (
                                                <option
                                                    key={opt.id}
                                                    value={String(opt.value)}
                                                    className="bg-popover text-popover-foreground text-xs"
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
                                            <span className="mt-1 text-[10px] font-sans font-normal text-muted-foreground whitespace-pre-line leading-tight">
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
                                        className={`min-w-0 px-2.5 py-2.5 flex flex-col items-center justify-center gap-1.5 text-center bg-card ${rightBorder}`}
                                    >
                                        {col.data.options.map((opt) => (
                                            <div key={opt.id} className="w-full space-y-0.5">
                                                <div className="flex flex-wrap items-baseline justify-center gap-1 text-[11px] leading-tight">
                                                    <span className="font-sans font-bold text-[#003e65] dark:text-sky-300">
                                                        {opt.name}:
                                                    </span>
                                                    <span className="font-mono font-bold text-foreground tabular-nums whitespace-nowrap">
                                                        {opt.amount !== null
                                                            ? `Bs. ${opt.amount.toLocaleString('en-US', {
                                                                minimumFractionDigits: 2,
                                                                maximumFractionDigits: 2,
                                                            })}`
                                                            : '—'}
                                                    </span>
                                                </div>
                                                {opt.description && (
                                                    <span className="block text-[9.5px] font-sans font-normal text-muted-foreground whitespace-pre-line leading-tight">
                                                        {opt.description}
                                                    </span>
                                                )}
                                            </div>
                                        ))}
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

                            return (
                                <div
                                    key={`cell-form-${f.name}`}
                                    className={`min-w-0 px-2.5 py-3 flex flex-col items-center justify-center font-mono font-bold text-foreground text-center bg-card ${rightBorder}`}
                                    title={evaluation.error}
                                >
                                    <span
                                        className={`text-xs sm:text-sm whitespace-nowrap tabular-nums ${!evaluation.success ? 'text-muted-foreground' : ''
                                            }`}
                                    >
                                        {evaluation.success
                                            ? evaluation.isNumeric !== false && typeof evaluation.result === 'number'
                                                ? `Bs. ${evaluation.result.toLocaleString('en-US', {
                                                    minimumFractionDigits: f.is_subtotal ? 2 : 0,
                                                    maximumFractionDigits: 2,
                                                })}`
                                                : String(evaluation.result)
                                            : 'Bs. —'}
                                    </span>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
}
