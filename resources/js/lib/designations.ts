import type { QuoteContractSummary } from '@/components/quotes/quote-initial-forms-menu';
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
    initial_form_service_id: number;
    service_id: number;
    project_type: string;
    contract_service?: {
        id: number;
        designation_service_id: number;
        contract_id: number;
        service_id: number;
    } | null;
}

export interface DesignationRecord {
    id: number;
    initial_form_id: number;
    form_date: string;
    created_at?: string;
    services?: DesignationServiceRecord[];
    contracts?: QuoteContractSummary[];
}

export interface DesignationInitialFormRecord extends Omit<InitialFormRecord, 'designations'> {
    designations?: DesignationRecord[];
}

export interface DesignationPageProps {
    quote: QuotePayload;
    sourceInitialForm: DesignationInitialFormRecord;
    eligibleServiceIds: number[];
    activeDesignation?: DesignationRecord | null;
    pendingServiceIds?: number[];
    clientParameterGroup?: string;
    projectTypeOptions?: string[];
    defaultProjectType?: string;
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
 * Builds renderable Designation service blocks crossing each selected service
 * with its parent InitialFormService record (service_code and invoice_type),
 * its editable project_type, floor descriptions, and saved dynamic variables (e.g. M2 INICIALES).
 */
export function buildDesignationBlocks(
    quote: QuotePayload,
    sourceInitialForm: DesignationInitialFormRecord,
    selectedServiceIds: number[],
    projectTypesByService: Record<number, string>
): DesignationBlockData[] {
    const initialFormServiceByServiceId = new Map<number, InitialFormServiceRecord>();
    (sourceInitialForm.services || []).forEach((row) => {
        initialFormServiceByServiceId.set(Number(row.service_id), row);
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
