import {
    evaluateServiceTechnicalMetrics,
    type ParameterItem,
    type ServiceItem,
    type ServiceTechnicalMetric,
} from '@/lib/quote-services';

export interface AdditionalClientPayload {
    full_name: string;
    ci?: string | null;
    phone?: string | null;
    address?: string | null;
}

export interface ClientPayload {
    id: number;
    code: string;
    full_name: string;
    ci?: string | null;
    phone?: string | null;
    address?: string | null;
    additional_clients?: AdditionalClientPayload[] | null;
}

/**
 * Returns the unified list of all clients attached to a quote (primary + additional) at equal level.
 */
export function getAllQuoteClients(client?: ClientPayload | null): AdditionalClientPayload[] {
    if (!client) return [];

    const primary: AdditionalClientPayload = {
        full_name: client.full_name,
        ci: client.ci ?? null,
        phone: client.phone ?? null,
        address: client.address ?? null,
    };

    const extras = (client.additional_clients ?? []).filter(
        (item) => Boolean(item?.full_name?.trim())
    );

    return [primary, ...extras];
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
        contract_service?: {
            id: number;
            designation_service_id: number;
            contract_id: number;
            service_id: number;
        } | null;
    } | null;
}

export interface InitialFormExtraData {
    advertising_channel?: string;
    attention_type?: string;
    project_condition?: string;
    real_amount?: number;
}

export interface InitialFormRecord {
    id: number;
    quote_id: number;
    project_address: string;
    form_date: string;
    discount_applied: number | string;
    agreed_amount: number | string;
    extra_data?: InitialFormExtraData | null;
    created_at?: string;
    services?: InitialFormServiceRecord[];
    designations?: Array<{
        id: number;
        initial_form_id: number;
        form_date: string;
        services?: Array<{
            id: number;
            designation_id: number;
            service_id: number;
            project_type?: string;
        }>;
    }>;
}

export interface QuotePayload {
    id: number;
    code: string;
    status: 'draft' | 'formalized' | 'designated' | 'signed' | 'cancelled';
    project_address?: string | null;
    total_amount: number | string;
    filled_parameters?: Record<string, unknown>;
    filled_settings?: Record<string, string>;
    created_at: string;
    client?: ClientPayload;
    seller?: SellerPayload;
    floor_groups: FloorGroupPayload[];
    quote_services: QuotedServicePayload[];
    initial_forms?: InitialFormRecord[];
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

export function formatIntegerCurrency(value: number): string {
    return Math.ceil(Math.round(value * 1e6) / 1e6).toLocaleString('en-US', {
        maximumFractionDigits: 0,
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
            const parsedDiscount = parseInt(rawDiscountStr, 10);
            const serviceDiscount = Number.isFinite(parsedDiscount)
                ? Math.min(100, Math.max(0, parsedDiscount))
                : 0;
            const serviceAgreed = Math.ceil(
                Math.round(serviceReal * (1 - serviceDiscount / 100) * 1e6) / 1e6
            );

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
