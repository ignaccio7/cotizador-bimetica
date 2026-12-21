import { create } from 'zustand';
import type {
    AdditionalClientItem,
    ClientData,
    ExistingClientOption,
} from '@/components/quotes/quote-client-card';
import type { DesignParameters } from '@/lib/quote-services';
import {
    createFloorName,
    getFloorDefaultDescription,
    insertFloorInOrder,
    type FloorGroupItem,
    type FloorItem,
} from '@/components/quotes/quote-floor-table';

export const INITIAL_CLIENT_DATA: ClientData = {
    clientId: null,
    fullName: '',
    phone: '',
    ci: '',
    address: '',
    additionalClients: [],
};

export const INITIAL_FLOOR_GROUPS: FloorGroupItem[] = [
    {
        id: 'group-1',
        table_name: 'Tabla 1',
        assigned_service_ids: [],
        floors: [
            {
                id: 'floor-1',
                name: 'PLANTA BAJA',
                description: 'Acceso peatonal, vehicular y ambientes sociales',
                area: '',
                isActive: true,
            },
        ],
    },
];

export interface QuoteStoreSnapshot {
    clientData: ClientData;
    designParameters: DesignParameters;
    floorGroups: FloorGroupItem[];
    activeGroupId?: string;
    selectedServiceIds: number[];
    serviceVariables: Record<number, Record<string, string>>;
}

export interface QuoteState {
    // ── Estado ──
    clientData: ClientData;
    designParameters: DesignParameters;
    floorGroups: FloorGroupItem[];
    activeGroupId: string;
    selectedServiceIds: number[];
    serviceVariables: Record<number, Record<string, string>>;

    // ── Acciones de Cliente ──
    updateClientField: (field: 'fullName' | 'phone' | 'ci' | 'address', value: string) => void;
    selectExistingPrimaryClient: (client: ExistingClientOption) => void;
    setClientData: (data: Partial<ClientData>) => void;
    addAdditionalClient: () => void;
    updateAdditionalClient: (index: number, field: 'fullName' | 'phone' | 'ci', value: string) => void;
    selectExistingAdditionalClient: (index: number, client: ExistingClientOption) => void;
    removeAdditionalClient: (index: number) => void;

    // ── Acciones de Parámetros de Diseño ──
    updateDesignParameter: (key: string, value: string) => void;

    // ── Acciones de Tablas de Plantas ──
    setActiveGroupId: (id: string) => void;
    updateTableName: (groupId: string, newName: string) => void;
    addFloorGroup: () => void;
    deleteFloorGroup: (groupId: string) => void;

    // ── Acciones de Niveles / Pisos ──
    addFloorType: (groupId: string, type: 'planta' | 'subsuelo' | 'terraza') => void;
    toggleFloor: (groupId: string, floorId: string) => void;
    updateFloor: (
        groupId: string,
        floorId: string,
        field: keyof FloorItem,
        value: string | number | boolean
    ) => void;
    removeFloor: (groupId: string, floorId: string) => void;
    toggleServiceAssignment: (groupId: string, serviceId: number) => void;

    // ── Acciones de Servicios ──
    toggleService: (serviceId: number) => void;
    setSelectedServiceIds: (ids: number[]) => void;
    setServiceVariable: (serviceId: number, varName: string, value: string) => void;

    // ── Hidratación / Reset del Store al entrar/montar la página ──
    hydrateQuoteStore: (snapshot: QuoteStoreSnapshot) => void;
    resetQuoteStore: () => void;
}

export const useQuoteStore = create<QuoteState>((set) => ({
    // Estado inicial
    clientData: { ...INITIAL_CLIENT_DATA },
    designParameters: {},
    floorGroups: JSON.parse(JSON.stringify(INITIAL_FLOOR_GROUPS)),
    activeGroupId: 'group-1',
    selectedServiceIds: [],
    serviceVariables: {},

    // Cliente
    updateClientField: (field, value) => {
        set((state) => ({
            clientData: {
                ...state.clientData,
                [field]: value,
                ...(field === 'fullName' ? { clientId: null } : {}),
            },
        }));
    },
    selectExistingPrimaryClient: (client) => {
        set((state) => ({
            clientData: {
                ...state.clientData,
                clientId: client.id,
                fullName: client.full_name ?? '',
                phone: client.phone ?? '',
                ci: client.ci ?? '',
                address: state.clientData.address || (client.address ?? ''),
            },
        }));
    },
    setClientData: (data) => {
        set((state) => ({
            clientData: { ...state.clientData, ...data },
        }));
    },
    addAdditionalClient: () => {
        set((state) => ({
            clientData: {
                ...state.clientData,
                additionalClients: [
                    ...(state.clientData.additionalClients ?? []),
                    { id: null, fullName: '', phone: '', ci: '' },
                ],
            },
        }));
    },
    updateAdditionalClient: (index, field, value) => {
        set((state) => ({
            clientData: {
                ...state.clientData,
                additionalClients: (state.clientData.additionalClients ?? []).map((item, idx) =>
                    idx === index
                        ? {
                              ...item,
                              [field]: value,
                              ...(field === 'fullName' ? { id: null } : {}),
                          }
                        : item
                ),
            },
        }));
    },
    selectExistingAdditionalClient: (index, client) => {
        set((state) => ({
            clientData: {
                ...state.clientData,
                additionalClients: (state.clientData.additionalClients ?? []).map((item, idx) =>
                    idx === index
                        ? {
                              id: client.id,
                              fullName: client.full_name ?? '',
                              phone: client.phone ?? '',
                              ci: client.ci ?? '',
                          }
                        : item
                ),
            },
        }));
    },
    removeAdditionalClient: (index) => {
        set((state) => ({
            clientData: {
                ...state.clientData,
                additionalClients: (state.clientData.additionalClients ?? []).filter(
                    (_, idx) => idx !== index
                ),
            },
        }));
    },

    // Parámetros de Diseño
    updateDesignParameter: (key, value) => {
        set((state) => ({
            designParameters: { ...state.designParameters, [key]: value },
        }));
    },

    // Tablas de Plantas
    setActiveGroupId: (id) => {
        set({ activeGroupId: id });
    },
    updateTableName: (groupId, newName) => {
        set((state) => ({
            floorGroups: state.floorGroups.map((g) =>
                g.id === groupId ? { ...g, table_name: newName } : g
            ),
        }));
    },
    addFloorGroup: () => {
        set((state) => {
            let nextNumber = 1;
            while (
                state.floorGroups.some(
                    (g) => g.table_name.trim().toLowerCase() === `tabla ${nextNumber}`
                )
            ) {
                nextNumber++;
            }

            const newId = `group-${Date.now()}`;
            const newGroup: FloorGroupItem = {
                id: newId,
                table_name: `Tabla ${nextNumber}`,
                assigned_service_ids: [],
                floors: [
                    {
                        id: 'floor-1',
                        name: 'PLANTA BAJA',
                        description: 'Acceso peatonal, vehicular y ambientes sociales',
                        area: '',
                        isActive: true,
                    },
                ],
            };

            return {
                floorGroups: [...state.floorGroups, newGroup],
                activeGroupId: newId,
            };
        });
    },
    deleteFloorGroup: (groupId) => {
        set((state) => {
            const remaining = state.floorGroups.filter((g) => g.id !== groupId);
            const nextActiveId =
                groupId === state.activeGroupId && remaining.length > 0
                    ? remaining[0].id
                    : state.activeGroupId;

            return {
                floorGroups: remaining,
                activeGroupId: nextActiveId,
            };
        });
    },

    // Niveles / Pisos
    addFloorType: (groupId, type) => {
        set((state) => ({
            floorGroups: state.floorGroups.map((group) => {
                if (group.id !== groupId) return group;
                const name = createFloorName(type, group.floors);
                const description = getFloorDefaultDescription(type, name);
                const newFloor: FloorItem = {
                    id: `floor-${Date.now()}`,
                    name,
                    description,
                    area: '',
                    isActive: true,
                };
                return {
                    ...group,
                    floors: insertFloorInOrder(group.floors, newFloor, type),
                };
            }),
        }));
    },
    toggleFloor: (groupId, floorId) => {
        set((state) => ({
            floorGroups: state.floorGroups.map((g) =>
                g.id === groupId
                    ? {
                          ...g,
                          floors: g.floors.map((f) =>
                              f.id === floorId ? { ...f, isActive: !f.isActive } : f
                          ),
                      }
                    : g
            ),
        }));
    },
    updateFloor: (groupId, floorId, field, value) => {
        set((state) => ({
            floorGroups: state.floorGroups.map((g) =>
                g.id === groupId
                    ? {
                          ...g,
                          floors: g.floors.map((f) =>
                              f.id === floorId ? { ...f, [field]: value } : f
                          ),
                      }
                    : g
            ),
        }));
    },
    removeFloor: (groupId, floorId) => {
        set((state) => ({
            floorGroups: state.floorGroups.map((g) =>
                g.id === groupId
                    ? {
                          ...g,
                          floors: g.floors.filter((f) => f.id !== floorId),
                      }
                    : g
            ),
        }));
    },
    toggleServiceAssignment: (groupId, serviceId) => {
        set((state) => ({
            floorGroups: state.floorGroups.map((g) =>
                g.id === groupId
                    ? {
                          ...g,
                          assigned_service_ids: g.assigned_service_ids.includes(serviceId)
                              ? g.assigned_service_ids.filter((id) => id !== serviceId)
                              : [...g.assigned_service_ids, serviceId],
                      }
                    : g
            ),
        }));
    },

    // Servicios
    toggleService: (serviceId) => {
        set((state) => {
            const isRemoving = state.selectedServiceIds.includes(serviceId);
            return {
                selectedServiceIds: isRemoving
                    ? state.selectedServiceIds.filter((id) => id !== serviceId)
                    : [...state.selectedServiceIds, serviceId],
                floorGroups: isRemoving
                    ? state.floorGroups.map((g) => ({
                          ...g,
                          assigned_service_ids: g.assigned_service_ids.filter(
                              (id) => id !== serviceId
                          ),
                      }))
                    : state.floorGroups,
            };
        });
    },
    setSelectedServiceIds: (ids) => {
        set({ selectedServiceIds: ids });
    },
    setServiceVariable: (serviceId, varName, value) => {
        set((state) => ({
            serviceVariables: {
                ...state.serviceVariables,
                [serviceId]: {
                    ...(state.serviceVariables[serviceId] || {}),
                    [varName]: value,
                },
            },
        }));
    },

    // Hidratación completa desde una cotización existente (para modo edición)
    hydrateQuoteStore: (snapshot) => {
        const safeFloorGroups: FloorGroupItem[] =
            snapshot.floorGroups.length > 0
                ? snapshot.floorGroups.map((group) => ({
                      ...group,
                      assigned_service_ids: [...group.assigned_service_ids],
                      floors: group.floors.map((floor) => ({ ...floor })),
                  }))
                : JSON.parse(JSON.stringify(INITIAL_FLOOR_GROUPS));

        const resolvedActiveGroupId =
            snapshot.activeGroupId && safeFloorGroups.some((g) => g.id === snapshot.activeGroupId)
                ? snapshot.activeGroupId
                : safeFloorGroups[0].id;

        const clonedServiceVariables: Record<number, Record<string, string>> = {};
        Object.entries(snapshot.serviceVariables).forEach(([serviceId, vars]) => {
            clonedServiceVariables[Number(serviceId)] = { ...vars };
        });

        set({
            clientData: {
                ...INITIAL_CLIENT_DATA,
                ...snapshot.clientData,
                additionalClients: (snapshot.clientData.additionalClients ?? []).map((c) => ({
                    ...c,
                })),
            },
            designParameters: { ...snapshot.designParameters },
            floorGroups: safeFloorGroups,
            activeGroupId: resolvedActiveGroupId,
            selectedServiceIds: [...snapshot.selectedServiceIds],
            serviceVariables: clonedServiceVariables,
        });
    },

    // Reset completo
    resetQuoteStore: () => {
        set({
            clientData: { ...INITIAL_CLIENT_DATA, additionalClients: [] },
            designParameters: {},
            floorGroups: JSON.parse(JSON.stringify(INITIAL_FLOOR_GROUPS)),
            activeGroupId: 'group-1',
            selectedServiceIds: [],
            serviceVariables: {},
        });
    },
}));
