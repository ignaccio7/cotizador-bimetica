import { evaluateFormula } from '@/lib/formula-engine';
import {
    evaluateServiceTechnicalMetrics,
    type DesignParameters,
    type ParameterItem,
    type ServiceItem,
    type ServiceTechnicalMetric,
} from '@/lib/quote-services';

export interface ClientPayload {
    id: number;
    code: string;
    full_name: string;
    ci?: string | null;
    phone?: string | null;
    address?: string | null;
}

export interface SellerPayload {
    id: number;
    name: string;
    email?: string;
}

export interface FloorPayload {
    id: number;
    name: string;
    area: number | string;
    description?: string | null;
}

export interface FloorGroupPayload {
    id: number;
    table_name: string;
    total_area: number | string;
    floors: FloorPayload[];
}

export interface QuotedServicePayload {
    id: number;
    service_id: number;
    quote_floor_group_id?: number | null;
    subtotal: number | string;
    filled_variables?: Record<string, string | number>;
    service?: ServiceItem;
    floor_group?: {
        id: number;
        table_name: string;
    };
}

export interface InitialFormExtraData {
    selected_service_ids?: number[];
    service_agreed_amounts?: Record<string, number | string>;
    advertising_channel?: string;
    attention_type?: string;
    contract_date?: string;
    project_condition?: string;
    invoice_type?: string;
    real_amount?: number;
}

export interface InitialFormRecord {
    id: number;
    quote_id: number;
    project_address: string;
    payment_method: string;
    discount_applied: number | string;
    agreed_amount: number | string;
    extra_data?: InitialFormExtraData | null;
}

export interface QuotePayload {
    id: number;
    code: string;
    status: 'draft' | 'formalized' | 'signed' | 'cancelled';
    total_amount: number | string;
    filled_parameters?: Record<string, unknown>;
    filled_settings?: Record<string, string>;
    created_at: string;
    client?: ClientPayload;
    seller?: SellerPayload;
    floor_groups: FloorGroupPayload[];
    quote_services: QuotedServicePayload[];
}

export interface InitialFormFieldOptions {
    advertisingChannels: string[];
    attentionTypes: string[];
    projectConditions: string[];
    invoiceTypes: string[];
}

export interface InitialFormPageProps {
    quote: QuotePayload;
    initialForm?: InitialFormRecord | null;
    parameters?: ParameterItem[];
    totalFormula?: string;
    clientParameterGroup?: string;
    serviceInfoParameterGroup?: string;
    fieldOptions: InitialFormFieldOptions;
}

export interface ServiceBlockData {
    qs: QuotedServicePayload;
    metrics: ServiceTechnicalMetric[];
    linkedFloorGroup: FloorGroupPayload | null;
    filledFloors: FloorPayload[];
    sharedServiceNames: string[];
    serviceReal: number;
    rawAgreedStr: string;
    serviceAgreed: number;
    serviceDiscount: number;
}

export function formatCurrency(value: number): string {
    return value.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

export function formatDisplayDate(isoDate: string): string {
    if (!isoDate) return '—';
    const parts = isoDate.split('-');
    return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : isoDate;
}

export function getTodayIsoDate(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export function mapDesignParameters(raw?: Record<string, unknown>): DesignParameters {
    const mapped: DesignParameters = {};
    if (!raw) return mapped;
    Object.entries(raw).forEach(([k, val]) => {
        mapped[k] = val !== null && val !== undefined ? String(val) : '';
    });
    return mapped;
}

export function resolveClientLocationLabel(
    clientParameterGroup: string,
    designParameters: DesignParameters,
    parameters: ParameterItem[]
): string {
    if (!clientParameterGroup) return '';
    const directLabel = designParameters[`${clientParameterGroup}_label`];
    if (directLabel) return directLabel;

    const selectedId = designParameters[`${clientParameterGroup}_id`];
    if (selectedId) {
        const match = parameters.find(
            (p) => p.group === clientParameterGroup && String(p.id) === String(selectedId)
        );
        if (match) return match.name;
    }

    const rawVal = designParameters[clientParameterGroup];
    if (!rawVal) return '';
    const matchByVal = parameters.find(
        (p) => p.group === clientParameterGroup && String(p.value) === String(rawVal)
    );
    return matchByVal ? matchByVal.name : rawVal;
}

export function computeSuggestedAgreed(
    subtotalValue: number,
    totalFormula: string,
    designParameters: DesignParameters,
    parameters: ParameterItem[]
): number {
    const scope: Record<string, number | string | boolean> = {
        services_subtotal: subtotalValue,
    };
    parameters
        .filter((p) => p.scope === 'total' || p.scope === 'global')
        .forEach((p) => {
            const val = designParameters[p.group];
            if (val !== undefined && val !== '') {
                scope[p.group] = p.type === 'text' ? String(val) : parseFloat(val) || 0;
            }
        });

    const res = evaluateFormula(totalFormula, scope);
    const raw = res.success && res.isNumeric ? Number(res.value) : subtotalValue;
    return Math.max(0, Math.round(raw * 100) / 100);
}

export function buildServiceBlocks(
    quote: QuotePayload,
    selectedServiceIds: number[],
    serviceAgreedAmounts: Record<number, string>,
    designParameters: DesignParameters,
    parameters: ParameterItem[]
): ServiceBlockData[] {
    return (quote.quote_services || [])
        .filter((qs) => selectedServiceIds.includes(qs.service_id))
        .map((qs) => {
            const varsRecord: Record<string, string> = {};
            if (qs.filled_variables) {
                Object.entries(qs.filled_variables).forEach(([k, v]) => {
                    varsRecord[k] = v !== null && v !== undefined ? String(v) : '';
                });
            }

            const metrics = qs.service
                ? evaluateServiceTechnicalMetrics(qs.service, designParameters, parameters, varsRecord)
                : [];

            const linkedFloorGroup = qs.quote_floor_group_id
                ? (quote.floor_groups || []).find(
                      (fg) => Number(fg.id) === Number(qs.quote_floor_group_id)
                  ) || null
                : null;

            const filledFloors = linkedFloorGroup
                ? (linkedFloorGroup.floors || []).filter(
                      (f) => (Number(f.area) || 0) > 0 || (f.description ?? '').trim() !== ''
                  )
                : [];

            const sharedServiceNames = linkedFloorGroup
                ? (quote.quote_services || [])
                      .filter(
                          (other) =>
                              selectedServiceIds.includes(other.service_id) &&
                              Number(other.quote_floor_group_id) === Number(linkedFloorGroup.id)
                      )
                      .map((other) => other.service?.name || `Servicio #${other.service_id}`)
                : [];

            const serviceReal = Math.round((Number(qs.subtotal) || 0) * 100) / 100;
            const rawAgreedStr = serviceAgreedAmounts[qs.service_id] ?? String(serviceReal);
            const serviceAgreed = Math.max(0, Math.round((parseFloat(rawAgreedStr) || 0) * 100) / 100);
            const serviceDiscount =
                serviceReal > 0 && serviceAgreed < serviceReal
                    ? Math.round((1 - serviceAgreed / serviceReal) * 10000) / 100
                    : 0;

            return {
                qs,
                metrics,
                linkedFloorGroup,
                filledFloors,
                sharedServiceNames,
                serviceReal,
                rawAgreedStr,
                serviceAgreed,
                serviceDiscount,
            };
        });
}
