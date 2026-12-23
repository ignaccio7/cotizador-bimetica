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

export type ContractClientEntry = {
    name: string;
    ci: string;
    address: string;
};

export type ContractFormData = {
    client_name: string;
    client_ci: string;
    client_address: string;
    additional_clients?: ContractClientEntry[];
    client_email: string;
    client_whatsapp: string;
    project_focus: string[];
    price_text: string;
    area_text: string;
    tariff_text: string;
};

export interface ServiceActSummary {
    id: number;
    contract_service_id: number;
    type: 'delivery' | 'notification' | 'withdrawal';
    act_date: string;
}

export interface ContractServiceRecord {
    id: number;
    contract_id: number;
    designation_service_id: number;
    service_id: number;
    acts?: ServiceActSummary[];
}

export interface ContractRecord {
    id: number;
    designation_id: number;
    contract_template_id?: number | null;
    contract_number: string;
    form_date: string;
    contract_data: ContractFormData;
    created_at?: string;
    services?: ContractServiceRecord[];
}

export interface ContractDesignationRecord extends Omit<DesignationRecord, 'contracts'> {
    contracts?: ContractRecord[];
}

export interface ContractPageProps {
    quote: QuotePayload;
    sourceInitialForm: InitialFormRecord;
    sourceDesignation: ContractDesignationRecord;
    activeContract?: ContractRecord | null;
    template: ContractTemplatePayload;
    companyServices: CompanyServiceItem[];
    parameters: ParameterItem[];
    eligibleServiceIds: number[];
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
 * Formats a dynamic variable unit cleanly for legal contract text.
 * Keeps `m2` as `m²` and uppercases any other dynamic variable unit (e.g. `pozos` -> `POZOS`).
 */
function formatVariableUnit(varName: string): string {
    return varName.toLowerCase() === 'm2'
        ? 'm²'
        : varName.replace(/_/g, ' ').toUpperCase();
}

/**
 * Returns true when a 1-service `tariff_text` value is a bare tariff amount/code
 * (e.g. "12.00 Bs/m²", "AF (Arancel Fijo)", "Bs. 500") that needs the prefix "un arancel de ".
 * Returns false when the text already names its own metric (e.g. "mano de obra de Bs. 152,174.80").
 */
export function isBareTariffValue(value: string): boolean {
    const trimmed = value.trim();
    if (!trimmed) return false;
    return /^(\d|AF\b|Bs\.)/i.test(trimmed);
}

/**
 * Computes default prefilled values for Clause 6.1 (price + literal, base variable, tariff / breakdown)
 * crossing the selected services against the parent InitialForm's services and QuoteServices.
 *
 * - 1 service: fills `areaText` (e.g. "230 m²") and `tariffText` (e.g. "15.05 Bs/m²", "AF (Arancel Fijo)",
 *   "mano de obra de Bs. 152,174.80" or "" if the service has no secondary visible formula).
 * - 2+ services: fills `priceText` with the grand total and `tariffText` with a per-service breakdown
 *   respecting each formula's real name (Arancel, Mano de Obra, etc.).
 */
export function computeContractMetrics(
    quote: QuotePayload,
    sourceInitialForm: InitialFormRecord,
    selectedServiceIds: number[],
    parameters: ParameterItem[] = []
): ComputedContractMetrics {
    const ifsByServiceId = new Map<number, InitialFormServiceRecord>();
    (sourceInitialForm.services || []).forEach((row) => {
        ifsByServiceId.set(Number(row.service_id), row);
    });

    const designParameters: Record<string, string> = {};
    Object.entries(quote.filled_parameters || {}).forEach(([k, v]) => {
        if (v !== null && v !== undefined) {
            designParameters[k] = String(v);
        }
    });

    const selectedQuoteServices = (quote.quote_services || []).filter((qs) =>
        selectedServiceIds.includes(Number(qs.service_id))
    );

    let totalAgreedAmount = 0;
    const serviceSummaries: Array<{
        name: string;
        agreedInt: number;
        units: string[];
        singleFormulaTexts: string[];
        multiFormulaClauses: string[];
    }> = [];

    selectedQuoteServices.forEach((qs) => {
        const ifs = ifsByServiceId.get(Number(qs.service_id));
        const rawAgreed = ifs ? Number(ifs.agreed_amount) : Number(qs.subtotal);
        const agreedInt = Math.ceil(
            Math.round((Number.isFinite(rawAgreed) ? rawAgreed : 0) * 1e6) / 1e6
        );
        totalAgreedAmount += agreedInt;

        const varsRecord: Record<string, string> = {};
        Object.entries(qs.filled_variables || {}).forEach(([k, v]) => {
            varsRecord[k] = v !== null && v !== undefined ? String(v) : '';
        });

        // Base de cálculo dinámica: omite variables cuya única fórmula es entrada directa de monto (expresión === nombre de variable)
        const seenVars = new Set<string>();
        const units: string[] = [];
        let primaryUnit = '';

        qs.service?.formulas?.forEach((f) => {
            f.variables?.forEach((v) => {
                if (v.type !== 'dynamic' || seenVars.has(v.name)) return;
                seenVars.add(v.name);

                const isDirectAmountInput =
                    (qs.service?.formulas?.length ?? 0) === 1 &&
                    f.expression.trim() === v.name;
                if (isDirectAmountInput) return;

                const raw = varsRecord[v.name];
                if (raw !== undefined && raw !== '' && Number(raw) !== 0) {
                    const unit = formatVariableUnit(v.name);
                    if (!primaryUnit) primaryUnit = unit;
                    units.push(`${raw} ${unit}`);
                }
            });
        });

        // Fórmulas visibles distintas del subtotal: respeta el nombre real (Arancel vs Mano de Obra u otra fórmula)
        const singleFormulaTexts: string[] = [];
        const multiFormulaClauses: string[] = [];

        if (qs.service) {
            const metrics = evaluateServiceTechnicalMetrics(
                qs.service,
                designParameters,
                parameters,
                varsRecord
            );

            metrics
                .filter((m) => m.kind === 'formula')
                .forEach((metric) => {
                    const rawVal = metric.formattedValue.trim();
                    if (!rawVal || rawVal === '—' || rawVal === '0' || rawVal === '0.00') {
                        return;
                    }

                    const numericVal = Number(rawVal.replace(/,/g, ''));
                    const isPositiveNumber = Number.isFinite(numericVal) && numericVal > 0;
                    const isArancel = /arancel/i.test(metric.label);

                    if (isArancel) {
                        if (isPositiveNumber) {
                            const formatted = primaryUnit
                                ? `${rawVal} Bs/${primaryUnit}`
                                : `Bs. ${rawVal}`;
                            singleFormulaTexts.push(formatted);
                            multiFormulaClauses.push(`un arancel de ${formatted}`);
                        } else if (rawVal.toUpperCase() === 'AF') {
                            singleFormulaTexts.push('AF (Arancel Fijo)');
                            multiFormulaClauses.push('un arancel fijo AF');
                        } else {
                            singleFormulaTexts.push(rawVal);
                            multiFormulaClauses.push(`un arancel de ${rawVal}`);
                        }
                    } else {
                        const labelLower = metric.label.toLowerCase();
                        const formatted = isPositiveNumber
                            ? numberToBolivianosLiteral(numericVal)
                            : rawVal;
                        const phrase = `${labelLower} de ${formatted}`;
                        singleFormulaTexts.push(phrase);
                        multiFormulaClauses.push(phrase);
                    }
                });
        }

        serviceSummaries.push({
            name: (qs.service?.name || `SERVICIO #${qs.service_id}`).toUpperCase(),
            agreedInt,
            units,
            singleFormulaTexts,
            multiFormulaClauses,
        });
    });

    totalAgreedAmount = Math.ceil(Math.round(totalAgreedAmount * 1e6) / 1e6);

    if (serviceSummaries.length <= 1) {
        const single = serviceSummaries[0];
        const singleTariffText = !single
            ? ''
            : single.singleFormulaTexts.length === 1
              ? single.singleFormulaTexts[0]
              : single.multiFormulaClauses.join(' y ');

        return {
            totalAgreedAmount,
            priceText: numberToBolivianosLiteral(totalAgreedAmount),
            areaText: single ? single.units.join(' / ') : '',
            tariffText: singleTariffText,
        };
    }

    const breakdownParts = serviceSummaries.map((item) => {
        const amountStr = numberToBolivianosLiteral(item.agreedInt);
        let line = `${item.name} con ${amountStr}`;

        if (item.units.length > 0) {
            line += ` con ${item.units.join(' / ')}`;
        }

        if (item.multiFormulaClauses.length > 0) {
            line += ` y ${item.multiFormulaClauses.join(' y ')}`;
        }

        return line;
    });

    return {
        totalAgreedAmount,
        priceText: numberToBolivianosLiteral(totalAgreedAmount),
        areaText: '',
        tariffText: breakdownParts.join('; '),
    };
}
