import { Loader2, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ParameterItem } from '@/lib/quote-services';
import clientsRoute from '@/routes/clients';

export interface AdditionalClientItem {
    id?: number | null;
    fullName: string;
    phone: string;
    ci?: string;
}

export interface ClientData {
    clientId?: number | null;
    fullName: string;
    phone: string;
    ci: string;
    address: string;
    additionalClients?: AdditionalClientItem[];
}

export interface ExistingClientOption {
    id: number;
    code: string;
    full_name: string;
    ci: string | null;
    phone: string | null;
    address: string | null;
}

interface QuoteClientCardProps {
    clientData: ClientData;
    onChange: (field: 'fullName' | 'phone' | 'ci' | 'address', value: string) => void;
    onSelectPrimaryClient?: (client: ExistingClientOption) => void;
    onAddAdditionalClient?: () => void;
    onUpdateAdditionalClient?: (index: number, field: 'fullName' | 'phone' | 'ci', value: string) => void;
    onSelectAdditionalClient?: (index: number, client: ExistingClientOption) => void;
    onRemoveAdditionalClient?: (index: number) => void;
    enableClientSearch?: boolean;
    clientParameterGroup?: string;
    clientParameters?: ParameterItem[];
    selectedClientParameterId?: string;
    onClientParameterChange?: (id: string, value: string, label: string) => void;
    errors?: Record<string, string>;
}

type SearchTarget = 'primary' | number | null;

export function QuoteClientCard({
    clientData,
    onChange,
    onSelectPrimaryClient,
    onAddAdditionalClient,
    onUpdateAdditionalClient,
    onSelectAdditionalClient,
    onRemoveAdditionalClient,
    enableClientSearch = false,
    clientParameterGroup = '',
    clientParameters = [],
    selectedClientParameterId = '',
    onClientParameterChange,
    errors,
}: QuoteClientCardProps) {
    const additionalClients = clientData.additionalClients ?? [];
    const hasClientParameter = clientParameters.length > 0 && Boolean(clientParameterGroup);
    const groupLabel = clientParameters[0]?.group_label ?? '';
    const fullNameError = errors?.['client.full_name'];
    const clientParamError = clientParameterGroup
        ? errors?.[`filled_parameters.${clientParameterGroup}`]
        : undefined;

    // ── Buscador discreto por Nombre o C.I. para cualquier propietario (1, 2, 3...) ──
    const [activeTarget, setActiveTarget] = useState<SearchTarget>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [matches, setMatches] = useState<ExistingClientOption[]>([]);
    const [isSearching, setIsSearching] = useState(false);

    useEffect(() => {
        if (!enableClientSearch || activeTarget === null) {
            setMatches([]);
            setIsSearching(false);
            return;
        }

        const trimmed = searchTerm.trim();
        if (trimmed.length < 2) {
            setMatches([]);
            setIsSearching(false);
            return;
        }

        const controller = new AbortController();
        const timer = window.setTimeout(async () => {
            setIsSearching(true);
            try {
                const url = clientsRoute.search.url({ query: { q: trimmed } });
                const response = await fetch(url, {
                    headers: { Accept: 'application/json' },
                    signal: controller.signal,
                });
                if (!response.ok) {
                    setMatches([]);
                    return;
                }
                const json = (await response.json()) as { clients?: ExistingClientOption[] };
                setMatches(Array.isArray(json.clients) ? json.clients : []);
            } catch (err) {
                if ((err as Error).name !== 'AbortError') {
                    setMatches([]);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setIsSearching(false);
                }
            }
        }, 250);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [enableClientSearch, activeTarget, searchTerm]);

    const getVisibleMatchesForTarget = (target: 'primary' | number): ExistingClientOption[] => {
        // Excluir clientes ya vinculados en OTRAS filas de esta misma cotización
        const usedIds = new Set<number>();
        if (target !== 'primary' && clientData.clientId) {
            usedIds.add(clientData.clientId);
        }
        additionalClients.forEach((item, idx) => {
            if (idx !== target && item.id) {
                usedIds.add(item.id);
            }
        });
        return matches.filter((m) => !usedIds.has(m.id));
    };

    const closeDropdown = () => {
        setActiveTarget(null);
        setMatches([]);
    };

    const renderSuggestions = (target: 'primary' | number) => {
        if (!enableClientSearch || activeTarget !== target) {
            return null;
        }
        const visibleMatches = getVisibleMatchesForTarget(target);
        if (!isSearching && visibleMatches.length === 0) {
            return null;
        }

        return (
            <div className="absolute left-0 right-0 top-full mt-1 z-30 rounded-lg border border-[#003e65]/30 bg-white shadow-lg overflow-hidden">
                {isSearching && visibleMatches.length === 0 ? (
                    <div className="flex items-center gap-1.5 px-3 py-2 text-[10.5px] text-slate-500">
                        <Loader2 className="size-3 animate-spin text-[#003e65]" />
                        <span>Buscando...</span>
                    </div>
                ) : (
                    <ul className="max-h-48 overflow-y-auto divide-y divide-slate-100">
                        {visibleMatches.map((client) => (
                            <li key={client.id}>
                                <button
                                    type="button"
                                    onMouseDown={(e) => {
                                        e.preventDefault();
                                        if (target === 'primary') {
                                            onSelectPrimaryClient?.(client);
                                        } else {
                                            onSelectAdditionalClient?.(target, client);
                                        }
                                        closeDropdown();
                                    }}
                                    className="w-full px-3 py-1.5 text-left hover:bg-[#fdf6e2]/70 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                                >
                                    <span className="font-bold text-slate-900 text-[11px] truncate">
                                        {client.full_name}
                                    </span>
                                    <span className="text-[10px] font-mono text-slate-500 shrink-0">
                                        {client.ci ? `C.I. ${client.ci}` : client.code}
                                        {client.phone ? ` · ${client.phone}` : ''}
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        );
    };

    return (
        <section
            aria-label="Datos del Cliente y Proyecto"
            className="rounded-xl border border-[#003e65]/45 bg-white shadow-2xs overflow-visible text-slate-900"
        >
            {/* Cabecera con pestaña navy + remate diagonal dorado */}
            <div className="rounded-t-xl overflow-hidden border-b border-slate-200 flex items-center justify-between gap-2 pr-3 bg-white">
                <div className="flex items-stretch">
                    <div className="bg-[#002845] text-white font-black uppercase text-[11px] tracking-wider px-4 py-1.5 rounded-br-md">
                        DATOS DEL CLIENTE Y PROYECTO
                    </div>
                    <div
                        className="w-3 bg-[#fbad03] -ml-1"
                        style={{ clipPath: 'polygon(35% 0, 100% 100%, 0 100%)' }}
                        aria-hidden="true"
                    />
                </div>

                {onAddAdditionalClient && additionalClients.length < 10 && (
                    <button
                        type="button"
                        onClick={onAddAdditionalClient}
                        className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#003e65] hover:text-[#002845] border border-dashed border-[#003e65]/40 hover:border-[#003e65] bg-[#003e65]/5 hover:bg-[#003e65]/10 rounded-md px-2 py-0.5 transition-colors cursor-pointer shrink-0"
                    >
                        <Plus className="size-3" />
                        <span>Agregar cliente</span>
                    </button>
                )}
            </div>

            {/* Filas de datos editables (mismo layout que QuotePrintSheet) */}
            <div className="divide-y divide-slate-200 text-[11px]">
                {/* Propietario principal + Celular */}
                <div className="grid grid-cols-1 sm:grid-cols-12 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
                    <div
                        className={`relative sm:col-span-7 px-3.5 py-2 transition-colors ${
                            fullNameError
                                ? 'bg-red-50/80 ring-1 ring-inset ring-red-400'
                                : 'focus-within:bg-[#fdf6e2]/40'
                        }`}
                    >
                        <div className="flex items-center gap-2">
                            <label
                                htmlFor="quote-client-fullname"
                                className={`font-bold uppercase shrink-0 ${
                                    fullNameError ? 'text-red-600' : 'text-slate-700'
                                }`}
                            >
                                {additionalClients.length > 0 ? 'PROPIETARIO 1: *' : 'PROPIETARIO/S: *'}
                            </label>
                            <input
                                id="quote-client-fullname"
                                type="text"
                                autoComplete="off"
                                value={clientData.fullName}
                                onFocus={() => {
                                    if (enableClientSearch && clientData.fullName.trim().length >= 2) {
                                        setActiveTarget('primary');
                                        setSearchTerm(clientData.fullName);
                                    }
                                }}
                                onBlur={closeDropdown}
                                onKeyDown={(e) => {
                                    if (e.key === 'Escape') closeDropdown();
                                }}
                                onChange={(e) => {
                                    const nextValue = e.target.value;
                                    onChange('fullName', nextValue);
                                    if (enableClientSearch) {
                                        setActiveTarget('primary');
                                        setSearchTerm(nextValue);
                                    }
                                }}
                                placeholder={
                                    enableClientSearch
                                        ? 'Nombre o C.I. para buscar / registrar'
                                        : 'Nombre del comitente o propietario'
                                }
                                className="flex-1 min-w-0 bg-transparent font-bold text-slate-950 placeholder:font-normal placeholder:text-slate-400 border-b border-dashed border-slate-300 focus:border-[#003e65] focus:outline-hidden py-0.5 text-[11px]"
                            />
                        </div>
                        {fullNameError && (
                            <p className="text-[10px] text-red-600 font-semibold mt-1">
                                {fullNameError}
                            </p>
                        )}
                        {renderSuggestions('primary')}
                    </div>

                    <div className="sm:col-span-5 px-3.5 py-2 flex items-center gap-2 focus-within:bg-[#fdf6e2]/40 transition-colors">
                        <label
                            htmlFor="quote-client-phone"
                            className="font-bold text-slate-700 uppercase shrink-0"
                        >
                            Nº CELULAR:
                        </label>
                        <input
                            id="quote-client-phone"
                            type="text"
                            value={clientData.phone}
                            onChange={(e) => onChange('phone', e.target.value)}
                            placeholder="Número de celular / WhatsApp"
                            className="flex-1 min-w-0 bg-transparent font-mono font-bold text-slate-950 placeholder:font-sans placeholder:font-normal placeholder:text-slate-400 border-b border-dashed border-slate-300 focus:border-[#003e65] focus:outline-hidden py-0.5 text-[11px]"
                        />
                    </div>
                </div>

                {/* Clientes adicionales al mismo nivel (cada uno con su propio buscador) */}
                {additionalClients.map((extra, index) => {
                    const extraNameError = errors?.[`client.additional_clients.${index}.full_name`];
                    return (
                        <div
                            key={index}
                            className="grid grid-cols-1 sm:grid-cols-12 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 bg-slate-50/40"
                        >
                            <div
                                className={`relative sm:col-span-7 px-3.5 py-2 transition-colors ${
                                    extraNameError
                                        ? 'bg-red-50/80 ring-1 ring-inset ring-red-400'
                                        : 'focus-within:bg-[#fdf6e2]/40'
                                }`}
                            >
                                <div className="flex items-center gap-2">
                                    <label className="font-bold uppercase shrink-0 text-slate-700">
                                        PROPIETARIO {index + 2}: *
                                    </label>
                                    <input
                                        type="text"
                                        autoComplete="off"
                                        value={extra.fullName}
                                        onFocus={() => {
                                            if (enableClientSearch && extra.fullName.trim().length >= 2) {
                                                setActiveTarget(index);
                                                setSearchTerm(extra.fullName);
                                            }
                                        }}
                                        onBlur={closeDropdown}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Escape') closeDropdown();
                                        }}
                                        onChange={(e) => {
                                            const nextValue = e.target.value;
                                            onUpdateAdditionalClient?.(index, 'fullName', nextValue);
                                            if (enableClientSearch) {
                                                setActiveTarget(index);
                                                setSearchTerm(nextValue);
                                            }
                                        }}
                                        placeholder={
                                            enableClientSearch
                                                ? 'Nombre o C.I. para buscar / registrar'
                                                : 'Nombre completo del cliente'
                                        }
                                        className="flex-1 min-w-0 bg-transparent font-bold text-slate-950 placeholder:font-normal placeholder:text-slate-400 border-b border-dashed border-slate-300 focus:border-[#003e65] focus:outline-hidden py-0.5 text-[11px]"
                                    />
                                </div>
                                {extraNameError && (
                                    <p className="text-[10px] text-red-600 font-semibold mt-1">
                                        {extraNameError}
                                    </p>
                                )}
                                {renderSuggestions(index)}
                            </div>

                            <div className="sm:col-span-5 px-3.5 py-2 flex items-center gap-2 focus-within:bg-[#fdf6e2]/40 transition-colors">
                                <label className="font-bold text-slate-700 uppercase shrink-0">
                                    Nº CELULAR:
                                </label>
                                <input
                                    type="text"
                                    value={extra.phone}
                                    onChange={(e) =>
                                        onUpdateAdditionalClient?.(index, 'phone', e.target.value)
                                    }
                                    placeholder="Número de celular / WhatsApp"
                                    className="flex-1 min-w-0 bg-transparent font-mono font-bold text-slate-950 placeholder:font-sans placeholder:font-normal placeholder:text-slate-400 border-b border-dashed border-slate-300 focus:border-[#003e65] focus:outline-hidden py-0.5 text-[11px]"
                                />
                                {onRemoveAdditionalClient && (
                                    <button
                                        type="button"
                                        onClick={() => onRemoveAdditionalClient(index)}
                                        className="inline-flex items-center justify-center p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                                        title="Quitar este cliente adicional"
                                    >
                                        <Trash2 className="size-3.5" />
                                    </button>
                                )}
                            </div>
                        </div>
                    );
                })}

                {/* Dirección + Parámetro de Cliente (ej. Lugar del Proyecto) */}
                <div className="grid grid-cols-1 sm:grid-cols-12 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
                    <div
                        className={`${
                            hasClientParameter ? 'sm:col-span-7' : 'sm:col-span-12'
                        } px-3.5 py-2 flex items-center gap-2 focus-within:bg-[#fdf6e2]/40 transition-colors`}
                    >
                        <label
                            htmlFor="quote-client-address"
                            className="font-bold text-slate-700 uppercase shrink-0"
                        >
                            DIRECCIÓN:
                        </label>
                        <input
                            id="quote-client-address"
                            type="text"
                            value={clientData.address}
                            onChange={(e) => onChange('address', e.target.value)}
                            placeholder="Ubicación o dirección de obra"
                            className="flex-1 min-w-0 bg-transparent font-bold text-slate-950 placeholder:font-normal placeholder:text-slate-400 border-b border-dashed border-slate-300 focus:border-[#003e65] focus:outline-hidden py-0.5 text-[11px]"
                        />
                    </div>

                    {hasClientParameter && (
                        <div
                            className={`sm:col-span-5 px-3.5 py-2 transition-colors ${
                                clientParamError
                                    ? 'bg-red-50/80 ring-1 ring-inset ring-red-400'
                                    : 'focus-within:bg-[#fdf6e2]/40'
                            }`}
                        >
                            <div className="flex items-center gap-2">
                                <label
                                    htmlFor="client-parameter-select"
                                    className={`font-bold uppercase shrink-0 ${
                                        clientParamError ? 'text-red-600' : 'text-slate-700'
                                    }`}
                                >
                                    {groupLabel ? `${groupLabel.toUpperCase()}: *` : ''}
                                </label>
                                <select
                                    id="client-parameter-select"
                                    value={selectedClientParameterId}
                                    onChange={(e) => {
                                        const selectedId = e.target.value;
                                        const selectedItem = clientParameters.find(
                                            (item) => String(item.id) === selectedId
                                        );
                                        if (selectedItem) {
                                            onClientParameterChange?.(
                                                String(selectedItem.id),
                                                String(selectedItem.value),
                                                selectedItem.name
                                            );
                                        } else {
                                            onClientParameterChange?.('', '', '');
                                        }
                                    }}
                                    className="flex-1 min-w-0 bg-transparent font-bold text-slate-950 border-b border-dashed border-slate-300 focus:border-[#003e65] focus:outline-hidden py-0.5 text-[11px] cursor-pointer"
                                >
                                    <option value="" className="bg-white text-slate-500">
                                        Seleccionar...
                                    </option>
                                    {clientParameters.map((item) => (
                                        <option
                                            key={item.id}
                                            value={String(item.id)}
                                            className="bg-white text-slate-950"
                                        >
                                            {item.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            {clientParamError && (
                                <p className="text-[10px] text-red-600 font-semibold mt-1">
                                    {clientParamError}
                                </p>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
