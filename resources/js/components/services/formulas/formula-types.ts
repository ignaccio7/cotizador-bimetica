export interface VariableItem {
    id: number;
    name: string;
    type: 'static' | 'dynamic';
    value_type: 'integer' | 'decimal' | 'string';
    default_value: string | null;
    options?: string[] | null;
}

export interface FormulaItem {
    id: number;
    service_id?: number;
    name: string;
    code: string;
    expression: string;
    is_visible: boolean;
    is_subtotal?: boolean;
    variable_names: string[];
    variables?: VariableItem[];
}

export interface ParameterItem {
    id: number;
    group: string;
    group_label?: string | null;
    scope?: 'total' | 'global' | 'service';
    name: string;
    type: 'number' | 'percentage' | 'text' | 'formula';
    value: string | number;
    description?: string | null;
}

