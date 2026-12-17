import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import {
    formatLegalContractDate,
    type CompanyServiceItem,
    type ContractClause,
    type ContractFormData,
    type ContractHeaderData,
} from '@/lib/contracts';

interface ContractSheetProps {
    contractNumber: string;
    formDate: string;
    headerData: ContractHeaderData;
    clauses: ContractClause[];
    companyServices: CompanyServiceItem[];
    eligibleServices: CompanyServiceItem[];
    selectedServiceIds: number[];
    formData: ContractFormData;
    previewMode: boolean;
    isLocked?: boolean;
    onChangeField: <K extends keyof ContractFormData>(field: K, value: ContractFormData[K]) => void;
    onToggleService: (serviceId: number) => void;
    onToggleProjectFocus: (option: string) => void;
}

/**
 * Hoja oficial del Contrato Privado de Prestación de Servicios.
 * Todo el texto legal proviene dinámicamente de `template.clauses` (ordenado por `order`)
 * y cualquier `{{placeholder}}` se sustituye por su campo heredado, editable o bloque visual.
 */
export function ContractSheet({
    contractNumber,
    formDate,
    headerData,
    clauses,
    companyServices,
    eligibleServices,
    selectedServiceIds,
    formData,
    previewMode,
    isLocked = false,
    onChangeField,
    onToggleService,
    onToggleProjectFocus,
}: ContractSheetProps) {
    const readOnly = previewMode || isLocked;

    const orderedClauses = [...clauses]
        .filter((c) => c.is_active)
        .sort((a, b) => a.order - b.order);

    const selectedServiceNames = companyServices
        .filter((srv) => selectedServiceIds.includes(srv.id))
        .map((srv) => srv.name);

    const inheritedClass = previewMode
        ? 'font-bold text-black'
        : 'font-bold text-black bg-yellow-200/75 border-b border-yellow-500/60 px-1 rounded-xs';

    const editableClass =
        'inline-block bg-amber-100/80 border-b border-dashed border-amber-600 px-1.5 py-0.5 rounded-xs font-bold text-black focus:outline-none focus:bg-amber-200/80 focus:border-solid transition-colors';

    const serviceClass = previewMode
        ? 'font-bold uppercase text-black'
        : 'font-bold uppercase text-[#003e65] bg-[#2684a8]/15 border border-[#2684a8]/40 px-1.5 py-0.5 rounded-xs';

    const renderEditableInput = (
        field: keyof ContractFormData,
        widthClass: string,
        placeholder: string,
        extraClass = ''
    ) => {
        const val = String(formData[field] ?? '');
        if (readOnly) {
            return <strong className={extraClass}>{val || '—'}</strong>;
        }
        return (
            <input
                type={field === 'client_email' ? 'email' : 'text'}
                value={val}
                onChange={(e) => onChangeField(field, e.target.value)}
                placeholder={placeholder}
                className={`${editableClass} ${widthClass} ${extraClass} text-[12.5px]`}
            />
        );
    };

    const renderServicesTableBlock = () => (
        <div className="space-y-2.5 my-2">
            {!readOnly && (
                <div className="font-sans rounded-lg border border-[#2684a8]/40 bg-[#2684a8]/10 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs print:hidden">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-[#003e65]">
                            Seleccionar servicios del contrato:
                        </span>
                        <select
                            value=""
                            onChange={(e) => {
                                const id = Number(e.target.value);
                                if (id) onToggleService(id);
                            }}
                            className="rounded-md border border-[#2684a8]/50 bg-white text-black px-2.5 py-1 text-xs font-semibold cursor-pointer"
                        >
                            <option value="">+ Marcar / desmarcar servicio...</option>
                            {eligibleServices.map((srv) => (
                                <option key={srv.id} value={srv.id}>
                                    {selectedServiceIds.includes(srv.id) ? '✓ ' : '☐ '}
                                    {srv.name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            )}

            <table className="w-full border-collapse border border-black text-[12px] leading-snug">
                <tbody>
                    {companyServices.map((srv, idx) => {
                        const isChecked = selectedServiceIds.includes(srv.id);
                        return (
                            <tr
                                key={srv.id}
                                className={!previewMode && isChecked ? 'bg-emerald-50/45' : ''}
                            >
                                <td className="border border-black px-2.5 py-1.5 align-top">
                                    <div className="font-bold">
                                        {idx + 1}. {srv.name}
                                    </div>
                                    {srv.description && (
                                        <div className="text-[11.5px] text-gray-900">
                                            {srv.description}
                                        </div>
                                    )}
                                </td>
                                <td className="border border-black w-14 text-center align-middle">
                                    <div
                                        className={`size-5 mx-auto border border-black flex items-center justify-center ${
                                            isChecked
                                                ? previewMode
                                                    ? 'bg-white text-black'
                                                    : 'bg-[#003e65] text-white'
                                                : 'bg-white text-transparent'
                                        }`}
                                    >
                                        {isChecked && <Check className="size-3.5 stroke-[3]" />}
                                    </div>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );

    const renderProjectFocusInline = () => (
        <span className="inline-flex flex-wrap items-center gap-x-4 gap-y-1 ml-2 align-middle">
            {(headerData.project_focus_options ?? []).map((option) => {
                const checked = formData.project_focus.includes(option);
                if (readOnly) {
                    return (
                        <span key={option} className="inline-flex items-center gap-1.5">
                            <span>{option}</span>
                            <span className="inline-flex size-4 border border-black items-center justify-center text-[11px] font-bold leading-none">
                                {checked ? '✓' : ''}
                            </span>
                        </span>
                    );
                }
                return (
                    <label
                        key={option}
                        className="inline-flex items-center gap-1.5 cursor-pointer select-none px-1.5 py-0.5 rounded-xs bg-amber-100/70 border border-dashed border-amber-500/70"
                    >
                        <span>{option}</span>
                        <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => onToggleProjectFocus(option)}
                            className="size-3.5 accent-[#003e65] cursor-pointer"
                        />
                    </label>
                );
            })}
        </span>
    );

    const renderSignaturesBlock = () => (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-10 pt-14 pb-2 text-center text-[12px]">
            <div className="space-y-0.5">
                <div className="h-14 border-b border-black w-64 mx-auto mb-2" />
                <p className="font-bold">{headerData.signer_name}</p>
                <p>{headerData.signer_ci}</p>
                <p>{headerData.signer_company}</p>
                <p className="font-bold pt-0.5">{headerData.signer_role}</p>
            </div>
            <div className="space-y-1 flex flex-col justify-end">
                <div className="h-14 border-b border-black w-64 mx-auto mb-2" />
                <p className="text-left w-64 mx-auto">NOMBRE: ___________________________</p>
                <p className="text-left w-64 mx-auto">C.I.: ________________________________</p>
                <p className="font-bold pt-1">CLIENTE</p>
            </div>
        </div>
    );

    const inlineSlots: Record<string, () => ReactNode> = {
        '{{cliente_nombre}}': () =>
            renderEditableInput('client_name', 'w-64 max-w-full', 'Nombre completo', 'uppercase'),
        '{{cliente_ci}}': () => renderEditableInput('client_ci', 'w-32', 'No. C.I.'),
        '{{cliente_domicilio}}': () => (
            <span className={inheritedClass}>{formData.client_address || '—'}</span>
        ),
        '{{servicios_seleccionados}}': () => (
            <span className={serviceClass}>
                {selectedServiceNames.length > 0
                    ? selectedServiceNames.join(' Y ')
                    : 'SELECCIONE AL MENOS UN SERVICIO'}
            </span>
        ),
        '{{enfoque_proyecto}}': renderProjectFocusInline,
        '{{precio_total}}': () =>
            renderEditableInput('price_text', 'w-full sm:w-[440px] max-w-full my-0.5', 'Precio literal'),
        '{{superficie}}': () => renderEditableInput('area_text', 'w-36', 'Base de cálculo'),
        '{{arancel}}': () => renderEditableInput('tariff_text', 'w-36', 'Arancel'),
        '{{cliente_correo}}': () =>
            renderEditableInput('client_email', 'w-44', 'Correo opcional', 'font-normal'),
        '{{cliente_whatsapp}}': () =>
            renderEditableInput('client_whatsapp', 'w-48', 'Número(s) WhatsApp'),
        '{{empresa_correo}}': () => <span className="underline">{headerData.company_email}</span>,
        '{{empresa_whatsapp}}': () => <span>{headerData.company_whatsapp}</span>,
        '{{ciudad}}': () => <span>{headerData.signature_city}</span>,
        '{{fecha_literal}}': () => (
            <span className={`${inheritedClass} underline`}>
                {formatLegalContractDate(formDate)}
            </span>
        ),
    };

    const renderLineWithSlots = (line: string): ReactNode[] =>
        line.split(/(\{\{[a-z_]+\}\})/g).map((part, idx) => {
            const slot = inlineSlots[part];
            return slot ? <span key={idx}>{slot()}</span> : <span key={idx}>{part}</span>;
        });

    return (
        <div className="order-2 lg:order-1 lg:col-span-8 bg-white text-black rounded-xl border border-border shadow-sm p-6 sm:p-10 font-serif text-[13px] leading-relaxed space-y-4 print:w-full print:border-none print:shadow-none print:p-0 print:rounded-none">
            {previewMode && (
                <div className="font-sans text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg px-3 py-2 print:hidden">
                    <strong>Vista Previa Limpia:</strong> Así se verá el documento final en PDF sin
                    colores guía ni bordes de edición.
                </div>
            )}

            <div className="space-y-1">
                <h2 className="text-center font-bold text-[15px] tracking-wide uppercase text-black">
                    {headerData.title}
                </h2>
                <div className="flex justify-end">
                    <span className={`text-[13px] ${inheritedClass}`}>
                        N° DE CONTRATO {contractNumber}
                    </span>
                </div>
            </div>

            <p className="text-justify">{headerData.intro_paragraph}</p>

            {/* Renderizado único de todas las cláusulas ordenadas por `order` */}
            <div className="space-y-4">
                {orderedClauses.map((clause) => {
                    const lines = clause.body
                        .split('\n')
                        .map((l) => l.trim())
                        .filter(Boolean);

                    return (
                        <section key={clause.key} className="space-y-1.5">
                            {lines.length === 1 ? (
                                <p className="text-justify leading-relaxed">
                                    <strong>{clause.heading}</strong> {renderLineWithSlots(lines[0])}
                                </p>
                            ) : (
                                <>
                                    <p>
                                        <strong>{clause.heading}</strong>
                                    </p>
                                    {lines.map((line, idx) => {
                                        if (line === '{{tabla_servicios}}') {
                                            return <div key={idx}>{renderServicesTableBlock()}</div>;
                                        }
                                        if (line === '{{firmas}}') {
                                            return <div key={idx}>{renderSignaturesBlock()}</div>;
                                        }
                                        return (
                                            <p key={idx} className="text-justify leading-relaxed">
                                                {renderLineWithSlots(line)}
                                            </p>
                                        );
                                    })}
                                </>
                            )}
                        </section>
                    );
                })}
            </div>
        </div>
    );
}
