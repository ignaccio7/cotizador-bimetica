import { evaluateFormula } from '@/lib/formula-engine';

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
