import { Check } from 'lucide-react';
import { Fragment, type ReactNode } from 'react';
import {
    formatLegalContractDate,
    isBareTariffValue,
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

    const renderPriceDetailSlot = (): ReactNode => {
        const isMultiService = selectedServiceIds.length > 1;
        const areaVal = formData.area_text.trim();
        const tariffVal = formData.tariff_text.trim();

        if (isMultiService) {
            return (
                <>
                    {renderEditableInput(
                        'price_text',
                        'w-full sm:w-[440px] max-w-full my-0.5',
                        'Precio literal'
                    )}
                    , detallado de la siguiente manera:{' '}
                    {readOnly ? (
                        <strong>{tariffVal || '—'}</strong>
                    ) : (
                        <textarea
                            rows={Math.max(
                                4,
                                Math.min(8, Math.ceil((formData.tariff_text.length || 1) / 85))
                            )}
                            value={formData.tariff_text}
                            onChange={(e) => onChangeField('tariff_text', e.target.value)}
                            placeholder="Detalle de precios y aranceles por servicio..."
                            className={`${editableClass} block w-full min-h-[88px] my-1.5 p-2 text-[12.5px] leading-relaxed resize-y`}
                        />
                    )}
                </>
            );
        }

        if (readOnly) {
            const tariffPrefix = isBareTariffValue(tariffVal) ? 'con un arancel de ' : 'con ';
            return (
                <>
                    <strong>{formData.price_text.trim() || '—'}</strong>
                    {areaVal && (
                        <>
                            , en función a <strong>{areaVal}</strong>
                        </>
                    )}
                    {tariffVal && (
                        <>
                            {areaVal ? ' ' : ', '}
                            {tariffPrefix}
                            <strong>{tariffVal}</strong>
                        </>
                    )}
                </>
            );
        }

        const useArancelLabel = !tariffVal || isBareTariffValue(tariffVal);

        return (
            <>
                {renderEditableInput(
                    'price_text',
                    'w-full sm:w-[440px] max-w-full my-0.5',
                    'Precio literal'
                )}
                , en función a{' '}
                {renderEditableInput('area_text', 'w-36', 'Base de cálculo (opcional)')}{' '}
                {useArancelLabel ? 'con un arancel de ' : 'con '}
                {renderEditableInput(
                    'tariff_text',
                    useArancelLabel ? 'w-40' : 'w-60',
                    'Sin arancel (opcional)'
                )}
            </>
        );
    };

    const inlineSlots: Record<string, () => ReactNode> = {
        '{{cliente_nombre}}': () =>
            renderEditableInput(
                'client_name',
                'w-64 max-w-full',
                'Nombre completo',
                readOnly ? 'uppercase' : ''
            ),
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
        '{{detalle_precio_servicios}}': renderPriceDetailSlot,
        '{{precio_total}}': () =>
            renderEditableInput(
                'price_text',
                'w-full sm:w-[440px] max-w-full my-0.5',
                'Precio literal'
            ),
        '{{superficie}}': () =>
            renderEditableInput('area_text', 'w-36', 'Base de cálculo (opcional)'),
        '{{arancel}}': () =>
            renderEditableInput('tariff_text', 'w-40', 'Sin arancel (opcional)'),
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

    const renderLineWithSlots = (
        line: string,
        customSlots: Record<string, () => ReactNode> = inlineSlots
    ): ReactNode[] =>
        line.split(/(\{\{[a-z_]+\}\})/g).map((part, idx) => {
            const slot = customSlots[part];
            return slot ? <span key={idx}>{slot()}</span> : <span key={idx}>{part}</span>;
        });

    /**
     * Repite dinámicamente el molde exacto escrito por el Admin entre el primer y último {{cliente_*}}
     * para cada propietario (1 principal + N adicionales), sin frases legales quemadas.
     */
    const renderMultiClientClauseLine = (line: string): ReactNode => {
        const matches = Array.from(
            line.matchAll(/\{\{(cliente_nombre|cliente_ci|cliente_domicilio)\}\}/g)
        );
        if (matches.length === 0) {
            return renderLineWithSlots(line);
        }

        const firstStart = matches[0].index ?? 0;
        const lastMatch = matches[matches.length - 1];
        const lastEnd = (lastMatch.index ?? 0) + lastMatch[0].length;

        const beforeFirst = line.slice(0, firstStart);
        const titleMatch = beforeFirst.match(/((?:El|el|La|la)\s+)?Sr\.?\s*\(a\)\.?:?\s*$/);
        const moldStart = titleMatch ? firstStart - titleMatch[0].length : firstStart;

        const prefix = line.slice(0, moldStart);
        const mold = line.slice(moldStart, lastEnd);
        const suffix = line.slice(lastEnd);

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

        const hasCommas = mold.includes(',');
        const midSep = hasCommas ? '; ' : ', ';
        const lastSep = hasCommas ? '; y ' : ' y ';
        const totalPeople = 1 + additionalClients.length;

        return (
            <>
                {prefix && renderLineWithSlots(prefix)}
                {Array.from({ length: totalPeople }, (_, personIdx) => {
                    const personSlots: Record<string, () => ReactNode> =
                        personIdx === 0
                            ? inlineSlots
                            : (() => {
                                  const extraIdx = personIdx - 1;
                                  const extra = additionalClients[extraIdx];
                                  return {
                                      ...inlineSlots,
                                      '{{cliente_nombre}}': () =>
                                          renderExtraInput(
                                              extraIdx,
                                              'name',
                                              extra.name,
                                              'w-64 max-w-full',
                                              'Nombre completo',
                                              readOnly ? 'uppercase' : ''
                                          ),
                                      '{{cliente_ci}}': () =>
                                          renderExtraInput(
                                              extraIdx,
                                              'ci',
                                              extra.ci,
                                              'w-36',
                                              'No. C.I.'
                                          ),
                                      '{{cliente_domicilio}}': () =>
                                          renderExtraInput(
                                              extraIdx,
                                              'address',
                                              extra.address,
                                              'w-72 max-w-full',
                                              'Domicilio personal según C.I.'
                                          ),
                                  };
                              })();

                    const sep =
                        personIdx === 0
                            ? ''
                            : personIdx === totalPeople - 1
                              ? lastSep
                              : midSep;

                    return (
                        <Fragment key={personIdx}>
                            {sep}
                            {renderLineWithSlots(mold, personSlots)}
                        </Fragment>
                    );
                })}
                {suffix && renderLineWithSlots(suffix)}
            </>
        );
    };

    const renderParagraphContent = (line: string): ReactNode => {
        // Retrocompatibilidad para snapshots históricos que aún usen los 3 tokens juntos en 6.1
        const isLegacyPriceLine =
            !line.includes('{{detalle_precio_servicios}}') &&
            line.includes('{{precio_total}}') &&
            line.includes('{{superficie}}') &&
            line.includes('{{arancel}}');

        if (isLegacyPriceLine) {
            const prefixMatch = line.match(/^(\d+\.\d+\s+)/);
            const numeralPrefix = prefixMatch ? prefixMatch[1] : '';
            const serviceWord =
                selectedServiceIds.length > 1 ? 'de los servicios' : 'del servicio';
            return (
                <>
                    {numeralPrefix}El precio total por la prestación {serviceWord} es de{' '}
                    {renderPriceDetailSlot()}, según la cotización aprobada por las PARTES.
                </>
            );
        }

        if (
            additionalClients.length > 0 &&
            /\{\{(cliente_nombre|cliente_ci|cliente_domicilio)\}\}/.test(line)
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
