import type {
    FloorGroupPayload,
    InitialFormRecord,
    InitialFormServiceRecord,
    QuotePayload,
    QuotedServicePayload,
} from '@/lib/initial-forms';

export interface DesignationServiceRecord {
    id: number;
    designation_id: number;
    quote_service_id?: number | null;
    initial_form_service_id?: number | null;
    service_id: number;
    project_type: string;
}

export interface DesignationRecord {
    id: number;
    quote_id: number;
    initial_form_id?: number | null;
    contract_date: string;
    created_at?: string;
    services?: DesignationServiceRecord[];
}

export interface DesignationPageProps {
    quote: QuotePayload;
    sourceInitialForm: InitialFormRecord | null;
    eligibleServiceIds: number[];
    preselectedServiceIds?: number[];
    activeDesignation?: DesignationRecord | null;
    pendingServiceIds?: number[];
    clientParameterGroup?: string;
}

export interface DesignationMetricItem {
    label: string;
    formattedValue: string;
}

export interface DesignationBlockData {
    qs: QuotedServicePayload;
    serviceCode: string;
    invoiceType: string;
    projectType: string;
    linkedFloorGroup: FloorGroupPayload | null;
    variableMetrics: DesignationMetricItem[];
}

/**
 * Builds renderable Designation service blocks crossing each selected quoted service
 * with its formalized InitialFormService record (service_code and invoice_type),
 * its editable project_type, floor descriptions, and saved dynamic variables (e.g. M2 INICIALES).
 */
export function buildDesignationBlocks(
    quote: QuotePayload,
    selectedServiceIds: number[],
    projectTypesByService: Record<number, string>
): DesignationBlockData[] {
    const initialFormServiceByServiceId = new Map<number, InitialFormServiceRecord>();
    (quote.initial_forms || []).forEach((form) => {
        (form.services || []).forEach((row) => {
            initialFormServiceByServiceId.set(Number(row.service_id), row);
        });
    });

    return (quote.quote_services || [])
        .filter((qs) => selectedServiceIds.includes(qs.service_id))
        .map((qs) => {
            const variableMetrics: DesignationMetricItem[] = Object.entries(
                qs.filled_variables || {}
            ).map(([key, val]) => ({
                label:
                    key.toLowerCase() === 'm2'
                        ? 'M2 INICIALES'
                        : key.replace(/_/g, ' ').toUpperCase(),
                formattedValue: val !== null && val !== undefined ? String(val) : '—',
            }));

            const linkedFloorGroup = qs.quote_floor_group_id
                ? (quote.floor_groups || []).find(
                      (fg) => Number(fg.id) === Number(qs.quote_floor_group_id)
                  ) || null
                : null;

            const ifs = initialFormServiceByServiceId.get(Number(qs.service_id));

            return {
                qs,
                serviceCode: ifs?.service_code ?? '',
                invoiceType: ifs?.invoice_type ?? '—',
                projectType: projectTypesByService[qs.service_id] ?? '',
                linkedFloorGroup,
                variableMetrics,
            };
        });
}
