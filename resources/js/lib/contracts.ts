import type { DesignationRecord } from '@/lib/designations';
import type {
    InitialFormRecord,
    InitialFormServiceRecord,
    QuotePayload,
} from '@/lib/initial-forms';
import {
    evaluateServiceTechnicalMetrics,
    type ParameterItem,
} from '@/lib/quote-services';

export interface ContractHeaderData {
    title: string;
    intro_paragraph: string;
    project_focus_options: string[];
    company_email: string;
    company_whatsapp: string;
    signature_city: string;
    signer_name: string;
    signer_ci: string;
    signer_company: string;
    signer_role: string;
}

export interface ContractClause {
    order: number;
    key: string;
    heading: string;
    body: string;
    is_active: boolean;
}

export interface ContractTemplatePayload {
    id: number;
    name: string;
    header_data: ContractHeaderData;
    clauses: ContractClause[];
}

export interface CompanyServiceItem {
    id: number;
    name: string;
    category?: 'design' | 'construction';
    description?: string | null;
}

export type ContractFormData = {
    client_name: string;
    client_ci: string;
    client_address: string;
    client_email: string;
    client_whatsapp: string;
    project_focus: string[];
    price_text: string;
    area_text: string;
    tariff_text: string;
};

export interface ContractServiceRecord {
    id: number;
    contract_id: number;
    initial_form_service_id?: number | null;
    designation_service_id?: number | null;
    service_id: number;
}

export interface ContractRecord {
    id: number;
    initial_form_id: number;
    designation_id?: number | null;
    contract_template_id?: number | null;
    contract_number: string;
    issue_date: string;
    contract_data: ContractFormData;
    created_at?: string;
    services?: ContractServiceRecord[];
}

export interface ContractPageProps {
    quote: QuotePayload;
    sourceInitialForm: InitialFormRecord | null;
    sourceDesignation: DesignationRecord | null;
    activeContract?: ContractRecord | null;
    existingContracts?: ContractRecord[];
    template: ContractTemplatePayload;
    companyServices: CompanyServiceItem[];
    parameters: ParameterItem[];
    eligibleServiceIds: number[];
    preselectedServiceIds?: number[];
    pendingServiceIds?: number[];
    nextContractNumber?: string;
    clientParameterGroup?: string;
}

export interface ComputedContractMetrics {
    totalAgreedAmount: number;
    priceText: string;
    areaText: string;
    tariffText: string;
}

const UNITS = [
    '',
    'UN',
    'DOS',
    'TRES',
    'CUATRO',
    'CINCO',
    'SEIS',
    'SIETE',
    'OCHO',
    'NUEVE',
];

const SPECIAL_TENS: Record<number, string> = {
    10: 'DIEZ',
    11: 'ONCE',
    12: 'DOCE',
    13: 'TRECE',
    14: 'CATORCE',
    15: 'QUINCE',
    16: 'DIECISÉIS',
    17: 'DIECISIETE',
    18: 'DIECIOCHO',
    19: 'DIECINUEVE',
    20: 'VEINTE',
    21: 'VEINTIÚN',
    22: 'VEINTIDÓS',
    23: 'VEINTITRÉS',
    24: 'VEINTICUATRO',
    25: 'VEINTICINCO',
    26: 'VEINTISÉIS',
    27: 'VEINTISIETE',
    28: 'VEINTIOCHO',
    29: 'VEINTINUEVE',
};

const TENS = [
    '',
    '',
    'VEINTE',
    'TREINTA',
    'CUARENTA',
    'CINCUENTA',
    'SESENTA',
    'SETENTA',
    'OCHENTA',
    'NOVENTA',
];

const HUNDREDS = [
    '',
    'CIENTO',
    'DOSCIENTOS',
    'TRESCIENTOS',
    'CUATROCIENTOS',
    'QUINIENTOS',
    'SEISCIENTOS',
    'SETECIENTOS',
    'OCHOCIENTOS',
    'NOVECIENTOS',
];

function convertBelowThousand(n: number): string {
    if (n === 0) return '';
    if (n === 100) return 'CIEN';

    const hundreds = Math.floor(n / 100);
    const remainder = n % 100;
    const parts: string[] = [];

    if (hundreds > 0) {
        parts.push(HUNDREDS[hundreds]);
    }

    if (remainder > 0) {
        if (remainder < 10) {
            parts.push(UNITS[remainder]);
        } else if (SPECIAL_TENS[remainder]) {
            parts.push(SPECIAL_TENS[remainder]);
        } else {
            const ten = Math.floor(remainder / 10);
            const unit = remainder % 10;
            parts.push(unit > 0 ? `${TENS[ten]} Y ${UNITS[unit]}` : TENS[ten]);
        }
    }

    return parts.join(' ');
}

/**
 * Converts a non-negative integer into uppercase Spanish words (apocopated form for Bolivianos).
 */
export function numberToSpanishWords(value: number): string {
    const integer = Math.floor(Math.max(0, value));
    if (integer === 0) return 'CERO';

    const millions = Math.floor(integer / 1_000_000);
    const thousands = Math.floor((integer % 1_000_000) / 1000);
    const rest = integer % 1000;
    const parts: string[] = [];

    if (millions > 0) {
        parts.push(millions === 1 ? 'UN MILLÓN' : `${convertBelowThousand(millions)} MILLONES`);
    }

    if (thousands > 0) {
        parts.push(thousands === 1 ? 'MIL' : `${convertBelowThousand(thousands)} MIL`);
    }

    if (rest > 0) {
        parts.push(convertBelowThousand(rest));
    }

    return parts.join(' ');
}

/**
 * Formats a numeric amount into the official Bimetica contract price string.
 * Example: 23654 -> "Bs. 23.654.- (VEINTITRÉS MIL SEISCIENTOS CINCUENTA Y CUATRO 00/100 BOLIVIANOS)"
 */
export function numberToBolivianosLiteral(amount: number): string {
    const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount * 100) / 100) : 0;
    const integerPart = Math.floor(safe);
    const cents = Math.round((safe - integerPart) * 100);
    const centsStr = String(cents).padStart(2, '0');

    const formattedNumber =
        cents === 0
            ? `${integerPart.toLocaleString('es-BO')}.-`
            : `${integerPart.toLocaleString('es-BO')},${centsStr}`;

    const words = numberToSpanishWords(integerPart);

    return `Bs. ${formattedNumber} (${words} ${centsStr}/100 BOLIVIANOS)`;
}

const SPANISH_MONTHS = [
    'Enero',
    'Febrero',
    'Marzo',
    'Abril',
    'Mayo',
    'Junio',
    'Julio',
    'Agosto',
    'Septiembre',
    'Octubre',
    'Noviembre',
    'Diciembre',
];

/**
 * Formats an ISO date (YYYY-MM-DD) into the legal Spanish literal used in Clause 22.
 * Example: "2026-12-07" -> "07 días del mes de Diciembre de dos mil veintiséis años."
 */
export function formatLegalContractDate(isoDate: string): string {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
        return '____ días del mes de __________ de dos mil ______ años.';
    }

    const [year, month, day] = isoDate.split('-').map(Number);
    const dd = String(day).padStart(2, '0');
    const monthName = SPANISH_MONTHS[month - 1] ?? 'Enero';
    const yearWords = numberToSpanishWords(year).toLowerCase();

    return `${dd} días del mes de ${monthName} de ${yearWords} años.`;
}

/**
 * Computes default prefilled values for Clause 6.1 (price + literal, base variable, tariff)
 * crossing the selected services against all formalized InitialForms and QuoteServices.
 */
export function computeContractMetrics(
    quote: QuotePayload,
    selectedServiceIds: number[],
    parameters: ParameterItem[] = []
): ComputedContractMetrics {
    const ifsByServiceId = new Map<number, InitialFormServiceRecord>();
    (quote.initial_forms || []).forEach((form) => {
        (form.services || []).forEach((row) => {
            ifsByServiceId.set(Number(row.service_id), row);
        });
    });

    const designParameters: Record<string, string> = {};
    Object.entries(quote.filled_parameters || {}).forEach(([k, v]) => {
        if (v !== null && v !== undefined) {
            designParameters[k] = String(v);
        }
    });

    let totalAgreedAmount = 0;
    const areaParts: string[] = [];
    const tariffParts: string[] = [];

    const selectedQuoteServices = (quote.quote_services || []).filter((qs) =>
        selectedServiceIds.includes(Number(qs.service_id))
    );

    selectedQuoteServices.forEach((qs) => {
        const ifs = ifsByServiceId.get(Number(qs.service_id));
        const agreed = ifs ? Number(ifs.agreed_amount) : Number(qs.subtotal);
        totalAgreedAmount += Number.isFinite(agreed) ? agreed : 0;

        const varsRecord: Record<string, string> = {};
        Object.entries(qs.filled_variables || {}).forEach(([k, v]) => {
            varsRecord[k] = v !== null && v !== undefined ? String(v) : '';
        });

        // Base de cálculo 100% dinámica: recorre cualquier variable dinámica del servicio (m2, pozos, m3, costo, etc.)
        const seenVars = new Set<string>();
        qs.service?.formulas?.forEach((f) => {
            f.variables?.forEach((v) => {
                if (v.type !== 'dynamic' || seenVars.has(v.name)) return;
                seenVars.add(v.name);
                const raw = varsRecord[v.name];
                if (raw !== undefined && raw !== '' && Number(raw) !== 0) {
                    areaParts.push(`${raw} ${v.name.replace(/_/g, ' ').toUpperCase()}`);
                }
            });
        });

        // Arancel 100% dinámico: toma la fórmula visible distinta del subtotal y su propia etiqueta desde la BD
        if (qs.service) {
            const metrics = evaluateServiceTechnicalMetrics(
                qs.service,
                designParameters,
                parameters,
                varsRecord
            );
            const tariffMetric = metrics.find((m) => m.kind === 'formula');
            if (tariffMetric && tariffMetric.formattedValue !== '—') {
                const numericVal = Number(tariffMetric.formattedValue.replace(/,/g, ''));
                tariffParts.push(
                    Number.isFinite(numericVal)
                        ? `${tariffMetric.formattedValue} ${tariffMetric.label}`
                        : tariffMetric.formattedValue
                );
            }
        }
    });

    totalAgreedAmount = Math.round(totalAgreedAmount * 100) / 100;

    const uniqueAreas = Array.from(new Set(areaParts));
    const uniqueTariffs = Array.from(new Set(tariffParts));

    return {
        totalAgreedAmount,
        priceText: numberToBolivianosLiteral(totalAgreedAmount),
        areaText: uniqueAreas.join(' / '),
        tariffText: uniqueTariffs.join(' / '),
    };
}
