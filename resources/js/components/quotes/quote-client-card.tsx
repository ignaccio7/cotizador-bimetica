import { Plus, Trash2 } from 'lucide-react';
import type { ParameterItem } from '@/lib/quote-services';

export interface AdditionalClientItem {
    fullName: string;
    phone: string;
    ci?: string;
}

export interface ClientData {
    fullName: string;
    phone: string;
    ci: string;
    address: string;
    additionalClients?: AdditionalClientItem[];
}

interface QuoteClientCardProps {
    clientData: ClientData;
    onChange: (field: 'fullName' | 'phone' | 'ci' | 'address', value: string) => void;
    onAddAdditionalClient?: () => void;
    onUpdateAdditionalClient?: (index: number, field: keyof AdditionalClientItem, value: string) => void;
    onRemoveAdditionalClient?: (index: number) => void;
    clientParameterGroup?: string;
    clientParameters?: ParameterItem[];
    selectedClientParameterId?: string;
    onClientParameterChange?: (id: string, value: string, label: string) => void;
    errors?: Record<string, string>;
}

export function QuoteClientCard({
    clientData,
    onChange,
    onAddAdditionalClient,
    onUpdateAdditionalClient,
    onRemoveAdditionalClient,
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

    return (
        <section aria-label="Ficha del Cliente" className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {/* PROPIETARIO/S */}
            <div
                className={`rounded-lg p-2.5 transition-all ${
                    fullNameError
                        ? 'bg-red-50/50 dark:bg-red-950/20 border border-red-500 ring-1 ring-red-500/30'
                        : 'bg-muted/50 border border-border focus-within:border-primary focus-within:bg-card focus-within:ring-1 focus-within:ring-primary/20'
                }`}
            >
                <div className="flex items-center justify-between gap-2">
                    <label
                        className={`block text-[10px] font-bold uppercase tracking-wider ${
                            fullNameError ? 'text-red-600 dark:text-red-400' : 'text-muted-foreground'
                        }`}
                    >
                        PROPIETARIO/S: *
                    </label>
                    {fullNameError && (
                        <span className="text-[10px] text-red-600 dark:text-red-400 font-semibold truncate">
                            {fullNameError}
                        </span>
                    )}
                </div>
                <input
                    type="text"
                    value={clientData.fullName}
                    onChange={(e) => onChange('fullName', e.target.value)}
                    placeholder="Nombre del comitente o propietario"
                    className="mt-1 w-full bg-transparent font-bold text-foreground text-xs border-none p-0 focus:outline-hidden"
                />
            </div>

            {/* Nº CELULAR */}
            <div className="rounded-lg bg-muted/50 border border-border p-2.5 focus-within:border-primary focus-within:bg-card focus-within:ring-1 focus-within:ring-primary/20 transition-all">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Nº CELULAR:
                </label>
                <input
                    type="text"
                    value={clientData.phone}
                    onChange={(e) => onChange('phone', e.target.value)}
                    placeholder="Número de celular / WhatsApp"
                    className="mt-1 w-full bg-transparent font-bold text-foreground text-xs border-none p-0 focus:outline-hidden"
                />
            </div>

            {/* DIRECCIÓN */}
            <div
                className={`rounded-lg bg-muted/50 border border-border p-2.5 focus-within:border-primary focus-within:bg-card focus-within:ring-1 focus-within:ring-primary/20 transition-all ${
                    !hasClientParameter ? 'sm:col-span-2' : ''
                }`}
            >
                <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    DIRECCIÓN:
                </label>
                <input
                    type="text"
                    value={clientData.address}
                    onChange={(e) => onChange('address', e.target.value)}
                    placeholder="Ubicación o dirección de obra"
                    className="mt-1 w-full bg-transparent font-bold text-foreground text-xs border-none p-0 focus:outline-hidden"
                />
            </div>

            {/* PARÁMETRO OBLIGATORIO EN FICHA DEL CLIENTE (DINÁMICO DESDE BD / SETTINGS) */}
            {hasClientParameter && (
                <div
                    className={`rounded-lg p-2.5 transition-all ${
                        clientParamError
                            ? 'bg-red-50/50 dark:bg-red-950/20 border border-red-500 ring-1 ring-red-500/30'
                            : 'bg-muted/50 border border-border focus-within:border-primary focus-within:bg-card focus-within:ring-1 focus-within:ring-primary/20'
                    }`}
                >
                    <div className="flex items-center justify-between gap-2">
                        <label
                            htmlFor="client-parameter-select"
                            className={`block text-[10px] font-bold uppercase tracking-wider ${
                                clientParamError ? 'text-red-600 dark:text-red-400' : 'text-muted-foreground'
                            }`}
                        >
                            {groupLabel ? `${groupLabel.toUpperCase()}: *` : ''}
                        </label>
                        {clientParamError && (
                            <span className="text-[10px] text-red-600 dark:text-red-400 font-semibold truncate">
                                {clientParamError}
                            </span>
                        )}
                    </div>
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
                        className="mt-1 w-full bg-transparent font-bold text-foreground text-xs border-none p-0 focus:outline-hidden cursor-pointer"
                    >
                        <option value="" className="bg-card text-muted-foreground">
                            Seleccionar...
                        </option>
                        {clientParameters.map((item) => (
                            <option
                                key={item.id}
                                value={String(item.id)}
                                className="bg-card text-foreground"
                            >
                                {item.name}
                            </option>
                        ))}
                    </select>
                </div>
            )}

            {/* COPROPIETARIOS / CLIENTES ADICIONALES */}
            {additionalClients.map((extra, index) => {
                const extraNameError = errors?.[`client.additional_clients.${index}.full_name`];
                return (
                    <div
                        key={index}
                        className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-dashed border-primary/30 bg-primary/5 p-2.5"
                    >
                        <div
                            className={`rounded-md p-2 transition-all ${
                                extraNameError
                                    ? 'bg-red-50/70 dark:bg-red-950/30 border border-red-500'
                                    : 'bg-card border border-border focus-within:border-primary'
                            }`}
                        >
                            <div className="flex items-center justify-between gap-2">
                                <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                                    CLIENTE #{index + 2}: *
                                </label>
                                {extraNameError && (
                                    <span className="text-[10px] text-red-600 dark:text-red-400 font-semibold truncate">
                                        {extraNameError}
                                    </span>
                                )}
                            </div>
                            <input
                                type="text"
                                value={extra.fullName}
                                onChange={(e) =>
                                    onUpdateAdditionalClient?.(index, 'fullName', e.target.value)
                                }
                                placeholder="Nombre completo del cliente"
                                className="mt-1 w-full bg-transparent font-bold text-foreground text-xs border-none p-0 focus:outline-hidden"
                            />
                        </div>

                        <div className="flex items-stretch gap-2">
                            <div className="flex-1 rounded-md bg-card border border-border p-2 focus-within:border-primary transition-all">
                                <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                                    Nº CELULAR:
                                </label>
                                <input
                                    type="text"
                                    value={extra.phone}
                                    onChange={(e) =>
                                        onUpdateAdditionalClient?.(index, 'phone', e.target.value)
                                    }
                                    placeholder="Número de celular / WhatsApp"
                                    className="mt-1 w-full bg-transparent font-bold text-foreground text-xs border-none p-0 focus:outline-hidden"
                                />
                            </div>
                            {onRemoveAdditionalClient && (
                                <button
                                    type="button"
                                    onClick={() => onRemoveAdditionalClient(index)}
                                    className="inline-flex items-center justify-center px-2.5 rounded-md border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300 transition-colors cursor-pointer"
                                    title="Quitar este cliente adicional"
                                >
                                    <Trash2 className="size-3.5" />
                                </button>
                            )}
                        </div>
                    </div>
                );
            })}

            {onAddAdditionalClient && additionalClients.length < 10 && (
                <div className="sm:col-span-2 flex justify-start">
                    <button
                        type="button"
                        onClick={onAddAdditionalClient}
                        className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-primary hover:text-primary/80 border border-dashed border-primary/40 hover:border-primary bg-primary/5 hover:bg-primary/10 rounded-md px-2.5 py-1 transition-colors cursor-pointer"
                    >
                        <Plus className="size-3.5" />
                        <span>Agregar otro cliente</span>
                    </button>
                </div>
            )}
        </section>
    );
}
