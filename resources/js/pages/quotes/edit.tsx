import { Link } from '@inertiajs/react';
import { AlertTriangle, ArrowLeft, PencilLine } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import type { QuoteFooterConfig } from '@/components/configurations/quote-footer-settings-card';
import { QuoteEditor } from '@/components/quotes/quote-editor';
import type { FloorGroupItem } from '@/components/quotes/quote-floor-table';
import type { DesignParameters, ParameterItem, ServiceItem } from '@/lib/quote-services';
import quotesRoute from '@/routes/quotes';
import { type QuoteStoreSnapshot, useQuoteStore } from '@/stores/use-quote-store';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Cotizaciones',
        href: quotesRoute.index(),
    },
    {
        title: 'Editar Cotización',
        href: quotesRoute.index(),
    },
];

interface EditableQuotePayload {
    id: number;
    code: string;
    status: string;
    project_address?: string | null;
    filled_parameters?: Record<string, string | number | null> | null;
    seller?: {
        id: number;
        name: string;
        email?: string | null;
        phone?: string | null;
    } | null;
    client?: {
        id: number;
        full_name: string;
        ci?: string | null;
        phone?: string | null;
        address?: string | null;
        additional_clients?: Array<{
            full_name: string;
            phone?: string | null;
            ci?: string | null;
        }> | null;
    } | null;
    floor_groups?: Array<{
        id: number;
        table_name: string;
        total_area: number | string;
        floors?: Array<{
            id: number;
            name: string;
            area: number | string;
            description?: string | null;
        }>;
    }>;
    quote_services?: Array<{
        id: number;
        service_id: number;
        quote_floor_group_id?: number | null;
        subtotal: number | string;
        filled_variables?: Record<string, string | number | null> | null;
    }>;
}

interface QuoteEditProps {
    quote: EditableQuotePayload;
    services?: ServiceItem[];
    parameters?: ParameterItem[];
    totalFormula?: string;
    clientParameterGroup?: string;
    serviceInfoParameterGroup?: string;
    quoteFooter?: QuoteFooterConfig;
}

/**
 * Transforma la cotización guardada en BD al snapshot que espera useQuoteStore,
 * detectando y limpiando parámetros que hayan sido inactivados o eliminados del catálogo.
 */
function buildEditSnapshot(
    quote: EditableQuotePayload,
    services: ServiceItem[],
    parameters: ParameterItem[]
): { snapshot: QuoteStoreSnapshot; removedParameters: string[] } {
    const rawParams = quote.filled_parameters ?? {};
    const designParameters: DesignParameters = {};
    const removedParameters: string[] = [];

    // 1. Validar parámetros globales guardados contra el catálogo activo
    Object.entries(rawParams).forEach(([key, rawValue]) => {
        if (!key.endsWith('_id')) return;

        const group = key.slice(0, -3);
        const savedId =
            rawValue !== null && rawValue !== undefined ? String(rawValue).trim() : '';

        if (!savedId) return;

        const activeMatch = parameters.find(
            (p) => String(p.id) === savedId && p.group === group
        );

        if (activeMatch) {
            designParameters[`${group}_id`] = String(activeMatch.id);
            designParameters[group] =
                rawParams[group] !== null && rawParams[group] !== undefined
                    ? String(rawParams[group])
                    : String(activeMatch.value);
            designParameters[`${group}_label`] = activeMatch.name;
        } else {
            // El parámetro ya no está activo: se limpian sus 3 claves y se avisa al vendedor
            const savedLabel = String(
                rawParams[`${group}_label`] ?? rawParams[group] ?? `#${savedId}`
            );
            const remainingGroupOptions = parameters.filter((p) => p.group === group);

            if (remainingGroupOptions.length > 0) {
                const groupLabel = remainingGroupOptions[0].group_label || group;
                removedParameters.push(
                    `${groupLabel}: «${savedLabel}» ya no está activo. Selecciona una opción vigente.`
                );
            } else {
                removedParameters.push(
                    `El parámetro «${group}» (${savedLabel}) ya no existe en el catálogo activo y fue retirado.`
                );
            }
        }
    });

    // 2. Reconstruir tablas de pisos y los servicios asignados a cada tabla
    const quoteServices = quote.quote_services ?? [];
    const floorGroups: FloorGroupItem[] = (quote.floor_groups ?? []).map((group) => {
        const assignedServiceIds = quoteServices
            .filter(
                (qs) =>
                    qs.quote_floor_group_id !== null &&
                    qs.quote_floor_group_id !== undefined &&
                    Number(qs.quote_floor_group_id) === Number(group.id)
            )
            .map((qs) => Number(qs.service_id));

        return {
            id: String(group.id),
            table_name: group.table_name,
            assigned_service_ids: assignedServiceIds,
            floors: (group.floors ?? []).map((floor) => ({
                id: String(floor.id),
                name: floor.name,
                description: floor.description ?? '',
                area: floor.area !== null && floor.area !== undefined ? Number(floor.area) : '',
                isActive: true,
            })),
        };
    });

    // 3. Reconstruir servicios seleccionados y sus variables dinámicas guardadas
    const activeServiceIds = new Set(services.map((s) => s.id));
    const selectedServiceIds: number[] = [];
    const serviceVariables: Record<number, Record<string, string>> = {};

    quoteServices.forEach((qs) => {
        const serviceId = Number(qs.service_id);
        if (!activeServiceIds.has(serviceId)) return;

        if (!selectedServiceIds.includes(serviceId)) {
            selectedServiceIds.push(serviceId);
        }

        const normalizedVars: Record<string, string> = {};
        Object.entries(qs.filled_variables ?? {}).forEach(([varKey, varVal]) => {
            if (varVal !== null && varVal !== undefined) {
                normalizedVars[varKey] = String(varVal);
            }
        });
        serviceVariables[serviceId] = normalizedVars;
    });

    return {
        snapshot: {
            clientData: {
                fullName: quote.client?.full_name ?? '',
                phone: quote.client?.phone ?? '',
                ci: quote.client?.ci ?? '',
                address: quote.project_address ?? '',
                additionalClients: (quote.client?.additional_clients ?? []).map((extra) => ({
                    fullName: extra.full_name ?? '',
                    phone: extra.phone ?? '',
                    ci: extra.ci ?? '',
                })),
            },
            designParameters,
            floorGroups,
            activeGroupId: floorGroups[0]?.id,
            selectedServiceIds,
            serviceVariables,
        },
        removedParameters,
    };
}

export default function QuoteEdit({
    quote,
    services = [],
    parameters = [],
    totalFormula = 'services_subtotal',
    clientParameterGroup = '',
    serviceInfoParameterGroup = '',
    quoteFooter,
}: QuoteEditProps) {
    const hydrateQuoteStore = useQuoteStore((state) => state.hydrateQuoteStore);
    const hydratedQuoteIdRef = useRef<number | null>(null);

    const { snapshot, removedParameters } = useMemo(
        () => buildEditSnapshot(quote, services, parameters),
        [quote, services, parameters]
    );

    // Hidratar el store una sola vez por cotización (evita pisar cambios si hay un 422 de validación)
    useEffect(() => {
        if (hydratedQuoteIdRef.current !== quote.id) {
            hydrateQuoteStore(snapshot);
            hydratedQuoteIdRef.current = quote.id;
        }
    }, [quote.id, hydrateQuoteStore, snapshot]);

    const topBanner = (
        <div className="mb-5 space-y-3">
            {/* Barra superior de contexto de edición */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-2.5 shadow-2xs">
                <div className="flex items-center gap-2.5 text-xs">
                    <Link
                        href={quotesRoute.show({ quote: quote.id })}
                        className="inline-flex items-center gap-1.5 font-semibold text-muted-foreground hover:text-foreground transition-colors"
                    >
                        <ArrowLeft className="size-3.5" />
                        <span>Volver a la cotización</span>
                    </Link>
                    <span className="text-border">|</span>
                    <span className="inline-flex items-center gap-1.5 font-bold text-primary">
                        <PencilLine className="size-3.5 text-secondary" />
                        <span>Editando Cotización {quote.code}</span>
                    </span>
                </div>
                <span className="text-[11px] font-medium text-muted-foreground">
                    Los cambios se guardarán sobre el mismo código y cliente.
                </span>
            </div>

            {/* Aviso amarillo si algún parámetro histórico fue inactivado o eliminado */}
            {removedParameters.length > 0 && (
                <div className="rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200 shadow-2xs space-y-1.5">
                    <div className="flex items-center gap-2 font-bold">
                        <AlertTriangle className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                        <span>Algunos parámetros de esta cotización ya no están vigentes:</span>
                    </div>
                    <ul className="list-disc pl-6 space-y-0.5 text-[11px]">
                        {removedParameters.map((msg, idx) => (
                            <li key={idx}>{msg}</li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );

    return (
        <QuoteEditor
            mode="edit"
            editingQuoteId={quote.id}
            quoteCode={quote.code}
            services={services}
            parameters={parameters}
            totalFormula={totalFormula}
            clientParameterGroup={clientParameterGroup}
            serviceInfoParameterGroup={serviceInfoParameterGroup}
            advisorName={quote.seller?.name}
            advisorPhone={quote.seller?.phone ?? ''}
            quoteFooter={quoteFooter}
            topBanner={topBanner}
        />
    );
}

QuoteEdit.layout = {
    breadcrumbs,
};
