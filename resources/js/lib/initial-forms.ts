import {
    evaluateServiceTechnicalMetrics,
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

export interface InitialFormServiceRecord {
    id: number;
    initial_form_id: number;
    quote_service_id?: number | null;
    service_id: number;
    service_code: string;
    real_amount: number | string;
    agreed_amount: number | string;
    discount_applied: number | string;
    payment_method: string;
    invoice_type: string;
    service?: {
        id: number;
        name: string;
    };
    designation_service?: {
        id: number;
        initial_form_service_id: number;
        designation_id: number;
    } | null;
}

export interface InitialFormExtraData {
    advertising_channel?: string;
    attention_type?: string;
    contract_date?: string;
    project_condition?: string;
    real_amount?: number;
}

export interface InitialFormRecord {
    id: number;
    quote_id: number;
    project_address: string;
    discount_applied: number | string;
    agreed_amount: number | string;
    extra_data?: InitialFormExtraData | null;
    created_at?: string;
    services?: InitialFormServiceRecord[];
    contracts?: Array<{
        id: number;
        initial_form_id?: number;
        contract_number?: string;
    }>;
}

export interface QuotePayload {
    id: number;
    code: string;
    status: 'draft' | 'formalized' | 'designated' | 'signed' | 'cancelled';
    total_amount: number | string;
    filled_parameters?: Record<string, unknown>;
    filled_settings?: Record<string, string>;
    created_at: string;
    client?: ClientPayload;
    seller?: SellerPayload;
    floor_groups: FloorGroupPayload[];
    quote_services: QuotedServicePayload[];
    initial_forms?: InitialFormRecord[];
    designations?: Array<{
        id: number;
        quote_id: number;
        initial_form_id?: number | null;
        contract_date: string;
        services?: Array<{
            id: number;
            designation_id: number;
            service_id: number;
            project_type: string;
        }>;
    }>;
    contracts?: Array<{
        id: number;
        initial_form_id: number;
        designation_id?: number | null;
        contract_number: string;
        issue_date?: string;
        services?: Array<{
            id: number;
            contract_id: number;
            service_id: number;
        }>;
    }>;
}

export interface InitialFormFieldOptions {
    advertisingChannels: string[];
    attentionTypes: string[];
    projectConditions: string[];
    invoiceTypes: string[];
}

export interface InitialFormPageProps {
    quote: QuotePayload;
    initialForms: InitialFormRecord[];
    activeInitialForm: InitialFormRecord | null;
    isCreatingNew: boolean;
    closedServiceIds: number[];
    pendingServiceIds: number[];
    suggestedServiceCodes: Record<string, string>;
    parameters?: ParameterItem[];
    clientParameterGroup?: string;
    serviceInfoParameterGroup?: string;
    fieldOptions: InitialFormFieldOptions;
}

export interface ServiceFormEntry {
    serviceCode: string;
    discountApplied: string;
    paymentMethod: string;
    invoiceType: string;
}

export interface ServiceBlockData {
    qs: QuotedServicePayload;
    metrics: ServiceTechnicalMetric[];
    linkedFloorGroup: FloorGroupPayload | null;
    serviceReal: number;
    serviceCode: string;
    rawDiscountStr: string;
    serviceDiscount: number;
    serviceAgreed: number;
    paymentMethod: string;
    invoiceType: string;
}

export function formatCurrency(value: number): string {
    return value.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

/**
 * Builds renderable Initial Form service blocks computing each agreed amount
 * from its real subtotal and editable discount percentage.
 */
export function buildServiceBlocks(
    quote: QuotePayload,
    selectedServiceIds: number[],
    serviceEntries: Record<number, ServiceFormEntry>,
    designParameters: Record<string, string>,
    parameters: ParameterItem[],
    defaultInvoiceType = 'FACTURA'
): ServiceBlockData[] {
    return (quote.quote_services || [])
        .filter((qs) => selectedServiceIds.includes(qs.service_id))
        .map((qs) => {
            const varsRecord: Record<string, string> = {};
            Object.entries(qs.filled_variables || {}).forEach(([k, v]) => {
                varsRecord[k] = v !== null && v !== undefined ? String(v) : '';
            });

            const metrics = qs.service
                ? evaluateServiceTechnicalMetrics(qs.service, designParameters, parameters, varsRecord)
                : [];

            const linkedFloorGroup = qs.quote_floor_group_id
                ? (quote.floor_groups || []).find(
                      (fg) => Number(fg.id) === Number(qs.quote_floor_group_id)
                  ) || null
                : null;

            const entry = serviceEntries[qs.service_id];
            const serviceReal = Math.round((Number(qs.subtotal) || 0) * 100) / 100;
            const rawDiscountStr = entry?.discountApplied ?? '0';
            const parsedDiscount = parseFloat(rawDiscountStr);
            const serviceDiscount = Number.isFinite(parsedDiscount)
                ? Math.min(100, Math.max(0, Math.round(parsedDiscount * 100) / 100))
                : 0;
            const serviceAgreed = Math.round(serviceReal * (1 - serviceDiscount / 100) * 100) / 100;

            return {
                qs,
                metrics,
                linkedFloorGroup,
                serviceReal,
                serviceCode: entry?.serviceCode ?? '',
                rawDiscountStr,
                serviceDiscount,
                serviceAgreed,
                paymentMethod: entry?.paymentMethod ?? '',
                invoiceType: entry?.invoiceType ?? defaultInvoiceType,
            };
        });
}
