import { Check } from 'lucide-react';
import { Fragment, type ReactNode } from 'react';
import {
    formatLegalContractDate,
    type CompanyServiceItem,
    type ContractClause,
    type ContractClientEntry,
    type ContractFormData,
    type ContractHeaderData,
} from '@/lib/contracts';

interface ContractSheetProps {
    contractNumber: string;
    formDate: string;
    clientCount?: number;
    headerData: ContractHeaderData;
    clauses: ContractClause[];
    companyServices: CompanyServiceItem[];
    selectedServiceIds: number[];
    formData: ContractFormData;
    previewMode: boolean;
    isLocked?: boolean;
    onChangeContractNumber: (value: string) => void;
    onChangeField: <K extends keyof ContractFormData>(field: K, value: ContractFormData[K]) => void;
    onChangeAdditionalClient?: (
        index: number,
        field: keyof ContractClientEntry,
        value: string
    ) => void;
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
    clientCount = 1,
    headerData,
    clauses,
    companyServices,
    selectedServiceIds,
    formData,
    previewMode,
    isLocked = false,
    onChangeContractNumber,
    onChangeField,
    onChangeAdditionalClient,
    onToggleProjectFocus,
}: ContractSheetProps) {
    const readOnly = previewMode || isLocked;
    const additionalClients = formData.additional_clients ?? [];
    const isMultiClient = clientCount > 1 || additionalClients.length > 0;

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
        <div className="my-2">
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

    const renderSignaturesBlock = () => {
        const clientSlots = Array.from({ length: Math.max(1, clientCount) }, (_, idx) => idx);

        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-10 pt-14 pb-2 text-center text-[12px]">
                <div className="space-y-0.5">
                    <div className="h-14 border-b border-black w-64 mx-auto mb-2" />
                    <p className="font-bold">{headerData.signer_name}</p>
                    <p>{headerData.signer_ci}</p>
                    <p>{headerData.signer_company}</p>
                    <p className="font-bold pt-0.5">{headerData.signer_role}</p>
                </div>
                {clientSlots.map((idx) => (
                    <div key={idx} className="space-y-1 flex flex-col justify-end">
                        <div className="h-14 border-b border-black w-64 mx-auto mb-2" />
                        <p className="text-left w-64 mx-auto">NOMBRE: ___________________________</p>
                        <p className="text-left w-64 mx-auto">C.I.: ________________________________</p>
                        <p className="font-bold pt-1">
                            {isMultiClient ? `CLIENTE ${idx + 1}` : 'CLIENTE'}
                        </p>
                    </div>
                ))}
            </div>
        );
    };

    const inlineSlots: Record<string, () => ReactNode> = {
        '{{cliente_nombre}}': () =>
            renderEditableInput('client_name', 'w-64 max-w-full', 'Nombre completo', 'uppercase'),
        '{{cliente_ci}}': () => renderEditableInput('client_ci', 'w-36', 'No. C.I.'),
        '{{cliente_domicilio}}': () =>
            renderEditableInput(
                'client_address',
                'w-72 max-w-full',
                'Domicilio personal según C.I.'
            ),
        '{{servicios_seleccionados}}': () => {
            const formattedNames =
                selectedServiceNames.length === 0
                    ? 'SELECCIONE AL MENOS UN SERVICIO'
                    : selectedServiceNames.length === 1
                      ? selectedServiceNames[0]
                      : `${selectedServiceNames.slice(0, -1).join(', ')} Y ${selectedServiceNames[selectedServiceNames.length - 1]}`;

            return <span className={serviceClass}>{formattedNames}</span>;
        },
        '{{enfoque_proyecto}}': renderProjectFocusInline,
        '{{precio_total}}': () =>
            renderEditableInput('price_text', 'w-full sm:w-[440px] max-w-full my-0.5', 'Precio literal'),
        '{{superficie}}': () => renderEditableInput('area_text', 'w-36', 'Base de cálculo (opcional)'),
        '{{arancel}}': () => renderEditableInput('tariff_text', 'w-40', 'Sin arancel (opcional)'),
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

    /**
     * Renderiza la cláusula de precio (6.1) adaptándose limpiamente a:
     * - 1 servicio: muestra precio + base de cálculo (si aplica) + arancel (si aplica), omitiendo conectores vacíos en vista previa/impresión.
     * - 2+ servicios: muestra el total general y el desglose editable servicio por servicio (sin mezclar aranceles con "/").
     */
    const renderPriceClauseLine = (line: string): ReactNode => {
        const isMultiService = selectedServiceIds.length > 1;
        const prefixMatch = line.match(/^(\d+\.\d+\s+)/);
        const numeralPrefix = prefixMatch ? prefixMatch[1] : '';
        const areaVal = formData.area_text.trim();
        const tariffVal = formData.tariff_text.trim();

        if (isMultiService) {
            return (
                <>
                    {numeralPrefix}El precio total por la prestación de los servicios es de{' '}
                    {inlineSlots['{{precio_total}}']()}, detallado de la siguiente manera:{' '}
                    {readOnly ? (
                        <strong>{tariffVal || '—'}</strong>
                    ) : (
                        <textarea
                            rows={Math.max(4, Math.min(8, Math.ceil((formData.tariff_text.length || 1) / 85)))}
                            value={formData.tariff_text}
                            onChange={(e) => onChangeField('tariff_text', e.target.value)}
                            placeholder="Detalle de precios y aranceles por servicio..."
                            className={`${editableClass} block w-full min-h-[88px] my-1.5 p-2 text-[12.5px] leading-relaxed resize-y`}
                        />
                    )}
                    , según la cotización aprobada por las PARTES.
                </>
            );
        }

        if (readOnly) {
            const segments: ReactNode[] = [
                <span key="base">
                    {numeralPrefix}El precio total por la prestación del servicio es de{' '}
                    <strong>{formData.price_text.trim() || '—'}</strong>
                </span>,
            ];

            if (areaVal) {
                segments.push(
                    <span key="area">
                        , en función a <strong>{areaVal}</strong>
                    </span>
                );
            }

            if (tariffVal) {
                segments.push(
                    <span key="tariff">
                        {areaVal ? ' ' : ', '}con un arancel de <strong>{tariffVal}</strong>
                    </span>
                );
            }

            segments.push(
                <span key="closing">, según la cotización aprobada por las PARTES.</span>
            );

            return segments;
        }

        return renderLineWithSlots(line);
    };

    /**
     * Renderiza la Cláusula 1.1 con múltiples clientes individualizados:
     * cada cliente con su propio nombre, C.I. y domicilio personal editables.
     */
    const renderMultiClientClauseLine = (line: string): ReactNode => {
        const prefixMatch = line.match(/^(\d+\.\d+\s+)/);
        const numeralPrefix = prefixMatch ? prefixMatch[1] : '';

        const renderExtraInput = (
            index: number,
            field: keyof ContractClientEntry,
            value: string,
            widthClass: string,
            placeholder: string,
            extraClass = ''
        ) => {
            if (readOnly) {
                return <strong className={extraClass}>{value || '—'}</strong>;
            }
            return (
                <input
                    type="text"
                    value={value}
                    onChange={(e) => onChangeAdditionalClient?.(index, field, e.target.value)}
                    placeholder={placeholder}
                    className={`${editableClass} ${widthClass} ${extraClass} text-[12.5px]`}
                />
            );
        };

        return (
            <>
                {numeralPrefix}El Sr. (a): {inlineSlots['{{cliente_nombre}}']()}, mayor de edad,
                hábil por derecho, titular de la Cédula de Identidad {inlineSlots['{{cliente_ci}}']()}
                , con domicilio {inlineSlots['{{cliente_domicilio}}']()}
                {additionalClients.map((extra, idx) => {
                    const isLastExtra = idx === additionalClients.length - 1;
                    return (
                        <Fragment key={idx}>
                            {isLastExtra ? '; y el Sr. (a): ' : '; el Sr. (a): '}
                            {renderExtraInput(
                                idx,
                                'name',
                                extra.name,
                                'w-64 max-w-full',
                                'Nombre completo',
                                'uppercase'
                            )}
                            , mayor de edad, hábil por derecho, titular de la Cédula de Identidad{' '}
                            {renderExtraInput(idx, 'ci', extra.ci, 'w-36', 'No. C.I.')}, con domicilio{' '}
                            {renderExtraInput(
                                idx,
                                'address',
                                extra.address,
                                'w-72 max-w-full',
                                'Domicilio personal según C.I.'
                            )}
                        </Fragment>
                    );
                })}
                ; quienes en adelante y para efectos del presente contrato se denominarán el{' '}
                <strong>CLIENTE</strong>.
            </>
        );
    };

    const renderParagraphContent = (line: string): ReactNode => {
        if (
            line.includes('{{precio_total}}') &&
            line.includes('{{superficie}}') &&
            line.includes('{{arancel}}')
        ) {
            return renderPriceClauseLine(line);
        }

        if (
            additionalClients.length > 0 &&
            line.includes('{{cliente_nombre}}') &&
            line.includes('{{cliente_ci}}')
        ) {
            return renderMultiClientClauseLine(line);
        }

        return renderLineWithSlots(line);
    };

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
                <div className="flex justify-end items-center gap-1.5">
                    <span className="text-[13px] font-bold text-black">N° DE CONTRATO</span>
                    {readOnly ? (
                        <strong className="text-[13px]">{contractNumber || '—'}</strong>
                    ) : (
                        <input
                            type="text"
                            maxLength={30}
                            value={contractNumber}
                            onChange={(e) => onChangeContractNumber(e.target.value)}
                            placeholder="001/2026"
                            className={`${editableClass} w-28 text-center text-[13px]`}
                        />
                    )}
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
                                    <strong>{clause.heading}</strong> {renderParagraphContent(lines[0])}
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
                                                {renderParagraphContent(line)}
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
