import { evaluateFormula, evaluateFormulaChain } from '@/lib/formula-engine';
import {
    resolveFormulaDependencies,
    type FormulaDependencyItem,
} from '@/lib/formula-validator';

export interface VariableItem {
    id: number;
    name: string;
    type: 'static' | 'dynamic';
    value_type: 'integer' | 'decimal' | 'string';
    default_value: string | null;
    options?: string[] | null;
    description?: string | null;
}

export interface FormulaItem {
    id?: number;
    service_id?: number;
    name: string;
    code?: string;
    expression: string;
    is_visible?: boolean;
    is_subtotal?: boolean;
    variables?: VariableItem[];
}

export interface ServiceItem {
    id: number;
    name: string;
    category?: 'design' | 'construction';
    description?: string | null;
    formulas?: FormulaItem[];
}

// 1. Estado seleccionado en la cotización actual (clave-valor)
export type DesignParameters = Record<string, string>;

// 2. Registro del catálogo proveniente de la base de datos (tabla 'parameters')
export interface ParameterItem {
    id: number;
    group: string;
    group_label?: string | null;
    scope?: 'total' | 'global' | 'service';
    name: string;
    type: string;
    value: string | number;
    description?: string | null;
}

export interface ServiceInfoOption {
    id: number;
    name: string;
    description?: string | null;
    amount: number | null;
}

export interface ServiceInfoColumnData {
    group: string;
    label: string;
    options: ServiceInfoOption[];
}

/**
 * Evalúa las opciones informativas de un grupo de parámetros (ej. Modalidad de Pago)
 * a partir del subtotal calculado de un servicio, sin alterar dicho subtotal.
 */
export function evaluateServiceInfoOptions(
    group: string,
    availableParameters: ParameterItem[],
    values: Record<string, number | string>,
    serviceSubtotal: number,
    subtotalReady: boolean
): ServiceInfoColumnData | null {
    if (!group) return null;

    const items = availableParameters.filter((p) => p.group === group);
    if (items.length === 0) return null;

    const label = items[0].group_label || group;
    const infoScope: Record<string, number | string | boolean> = {
        m2: 0,
        ...values,
        subtotal: serviceSubtotal,
    };

    const options: ServiceInfoOption[] = items.map((opt) => {
        if (!subtotalReady) {
            return { id: opt.id, name: opt.name, description: opt.description, amount: null };
        }

        if (opt.type === 'formula') {
            const res = evaluateFormula(String(opt.value), infoScope);
            return {
                id: opt.id,
                name: opt.name,
                description: opt.description,
                amount: res.success && res.isNumeric ? Number(res.value) : null,
            };
        }

        if (opt.type === 'percentage') {
            const pct = Number(opt.value) || 0;
            return {
                id: opt.id,
                name: opt.name,
                description: opt.description,
                amount: Math.round(serviceSubtotal * (1 - pct / 100)),
            };
        }

        if (opt.type === 'number' && Number(opt.value) >= 2) {
            return {
                id: opt.id,
                name: opt.name,
                description: opt.description,
                amount: Math.round(serviceSubtotal / Number(opt.value)),
            };
        }

        return { id: opt.id, name: opt.name, description: opt.description, amount: null };
    });

    return { group, label, options };
}

export interface ServiceTechnicalMetric {
    label: string;
    formattedValue: string;
}

/**
 * Extrae las métricas técnicas de un servicio cotizado (variables dinámicas como m2/pozos
 * y fórmulas visibles distintas del subtotal como Arancel con 2 decimales).
 */
export function evaluateServiceTechnicalMetrics(
    service: ServiceItem,
    designParameters: Record<string, string>,
    availableParameters: ParameterItem[],
    variablesValues: Record<string, string>
): ServiceTechnicalMetric[] {
    const metrics: ServiceTechnicalMetric[] = [];
    const seenVars = new Set<string>();
    const values: Record<string, number | string> = {};

    const allExpressions = (service.formulas || []).map((f) => f.expression).join(' ');
    const serviceParamGroupsMap = new Map<string, ParameterItem[]>();
    availableParameters.forEach((p) => {
        if (p.scope !== 'service') return;
        if (!serviceParamGroupsMap.has(p.group)) {
            serviceParamGroupsMap.set(p.group, []);
        }
        serviceParamGroupsMap.get(p.group)!.push(p);
    });

    service.formulas?.forEach((f) => {
        f.variables?.forEach((v) => {
            if (v.type === 'dynamic') {
                const userVal = variablesValues[v.name];
                const resolved =
                    v.value_type === 'string'
                        ? userVal !== undefined && userVal !== ''
                            ? userVal
                            : (v.default_value ?? '')
                        : userVal !== undefined && userVal !== ''
                            ? Number(userVal) || 0
                            : Number(v.default_value) || 0;
                values[v.name] = resolved;

                if (!seenVars.has(v.name)) {
                    seenVars.add(v.name);
                    const label =
                        v.name.toLowerCase() === 'm2'
                            ? 'M2 INICIALES'
                            : v.name.replace(/_/g, ' ').toUpperCase();
                    metrics.push({
                        label,
                        formattedValue: String(resolved),
                    });
                }
            } else {
                values[v.name] =
                    v.value_type === 'string'
                        ? (v.default_value ?? '')
                        : Number(v.default_value) || 0;
            }
        });
    });

    serviceParamGroupsMap.forEach((items, group) => {
        const regex = new RegExp(`\\b${group}\\b`, 'i');
        if (!regex.test(allExpressions)) return;
        const userVal = variablesValues[group];
        const rawVal = userVal !== undefined && userVal !== '' ? userVal : (items[0]?.value ?? 0);
        values[group] = items[0]?.type === 'text' ? String(rawVal) : Number(rawVal) || 0;
    });

    Object.entries(designParameters).forEach(([k, val]) => {
        if (val !== undefined && val !== '' && !k.endsWith('_label') && !k.endsWith('_id')) {
            const paramDef = availableParameters.find((p) => p.group === k);
            values[k] = paramDef?.type === 'text' ? String(val) : Number(val) || 0;
        }
    });

    const allDependencyFormulas: FormulaDependencyItem[] = (service.formulas || []).map((f) => ({
        id: f.id ?? f.name,
        code: f.code ?? '',
        expression: f.expression,
        name: f.name,
        variables: f.variables,
    }));

    service.formulas?.forEach((f) => {
        if (f.is_visible === false || f.is_subtotal) return;

        const formulaKey = f.id ?? f.name;
        const dep = allDependencyFormulas.find((df) => df.id === formulaKey) ?? {
            id: formulaKey,
            code: f.code ?? '',
            expression: f.expression,
        };
        const { orderedFormulas } = resolveFormulaDependencies(dep, allDependencyFormulas);
        const evalRes = evaluateFormulaChain(f.expression, orderedFormulas, values);

        let formattedValue = '—';
        if (evalRes.success) {
            formattedValue =
                evalRes.isNumeric !== false && typeof evalRes.result === 'number'
                    ? evalRes.result.toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                      })
                    : String(evalRes.result);
        }

        metrics.push({
            label: f.name.toUpperCase(),
            formattedValue,
        });
    });

    return metrics;
}
