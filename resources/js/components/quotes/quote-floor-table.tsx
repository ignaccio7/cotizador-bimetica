import { Check, Layers, Trash2 } from 'lucide-react';
import { QuoteFloorTabs } from './quote-floor-tabs';
import type { ServiceItem } from '@/lib/quote-services';

export interface FloorItem {
    id: string;
    name: string;
    description: string;
    area: number | string;
    isActive: boolean;
}

export interface FloorGroupItem {
    id: string;
    table_name: string;
    assigned_service_ids: number[];
    floors: FloorItem[];
}

/**
 * Genera el nombre correlativo arquitectónico para un nuevo nivel.
 * Las plantas inician siempre en 01° PLANTA, 02° PLANTA, etc. (sin "PLANTA BAJA").
 */
export function createFloorName(
    type: 'planta' | 'subsuelo' | 'terraza',
    existingFloors: FloorItem[]
): string {
    const extractMaxNumber = (items: FloorItem[]): number =>
        items.reduce((max, item) => {
            const match = item.name.match(/(\d+)/);
            const num = match ? parseInt(match[1], 10) : 0;
            return Number.isFinite(num) && num > max ? num : max;
        }, 0);

    if (type === 'planta') {
        const plantFloors = existingFloors.filter(
            (f) =>
                f.name.includes('PLANTA') &&
                !f.name.includes('SUBSUELO') &&
                !f.name.includes('TERRAZA')
        );
        const nextNum = Math.max(plantFloors.length, extractMaxNumber(plantFloors)) + 1;
        return `${String(nextNum).padStart(2, '0')}° PLANTA`;
    }

    if (type === 'subsuelo') {
        const subFloors = existingFloors.filter((f) => f.name.includes('SUBSUELO'));
        const nextNum = Math.max(subFloors.length, extractMaxNumber(subFloors)) + 1;
        return `${String(nextNum).padStart(2, '0')}° SUBSUELO`;
    }

    const terrFloors = existingFloors.filter((f) => f.name.includes('TERRAZA'));
    const nextNum = Math.max(terrFloors.length, extractMaxNumber(terrFloors)) + 1;
    return `${String(nextNum).padStart(2, '0')}° TERRAZA`;
}

/**
 * Descripción técnica por defecto según el tipo de nivel (vacía por defecto para llenado libre).
 */
export function getFloorDefaultDescription(
    _type: 'planta' | 'subsuelo' | 'terraza',
    _name: string
): string {
    return '';
}

/**
 * Inserta un nivel en su posición arquitectónica correspondiente:
 * - Terrazas: Arriba de todo (inicio)
 * - Subsuelos: Abajo de todo (final)
 * - Plantas: Al medio (debajo de terrazas y encima de plantas/Planta Baja)
 */
export function insertFloorInOrder(
    floors: FloorItem[],
    newFloor: FloorItem,
    type: 'planta' | 'subsuelo' | 'terraza'
): FloorItem[] {
    if (type === 'terraza') {
        return [newFloor, ...floors];
    }
    if (type === 'subsuelo') {
        return [...floors, newFloor];
    }

    // Para plantas, buscamos el primer elemento que no sea terraza
    const firstNonTerrazaIdx = floors.findIndex((f) => !f.name.includes('TERRAZA'));
    if (firstNonTerrazaIdx === -1) {
        return [...floors, newFloor];
    }

    return [
        ...floors.slice(0, firstNonTerrazaIdx),
        newFloor,
        ...floors.slice(firstNonTerrazaIdx),
    ];
}

interface QuoteFloorTableProps {
    groups: FloorGroupItem[];
    activeGroupId: string;
    activeServices?: ServiceItem[];
    onSelectGroup: (groupId: string) => void;
    onUpdateTableName: (groupId: string, name: string) => void;
    onDeleteGroup: (groupId: string) => void;
    onToggleFloor: (floorId: string) => void;
    onUpdateFloor: (
        floorId: string,
        field: keyof FloorItem,
        value: string | number | boolean
    ) => void;
    onRemoveFloor: (floorId: string) => void;
    onToggleServiceAssignment: (serviceId: number) => void;
    errors?: Record<string, string>;
}

export function QuoteFloorTable({
    groups,
    activeGroupId,
    activeServices = [],
    onSelectGroup,
    onUpdateTableName,
    onDeleteGroup,
    onToggleFloor,
    onUpdateFloor,
    onRemoveFloor,
    onToggleServiceAssignment,
    errors,
}: QuoteFloorTableProps) {
    // Tabla activa seleccionada
    const group = groups.find((g) => g.id === activeGroupId) ?? groups[0];
    const groupIndex = groups.indexOf(group);
    const totalGroups = groups.length;
    const tableError =
        errors?.[`floor_groups.${groupIndex}.table_name`] ||
        errors?.[`floor_groups.${group.id}.table_name`];

    // Servicios ya asignados a otra tabla (un servicio solo puede pertenecer a 1 tabla)
    const assignedInOtherTables = new Set<number>(
        groups.filter((g) => g.id !== group.id).flatMap((g) => g.assigned_service_ids)
    );
    const availableServicesForTable = (activeServices || []).filter(
        (service) => !assignedInOtherTables.has(service.id)
    );

    // Suma de superficies computables de la tabla activa (redondeado a 2 decimales para evitar ruido IEEE-754 como 200.23000000000002)
    const totalGroupM2 =
        Math.round(
            group.floors.reduce((sum, f) => {
                if (!f.isActive) return sum;
                const val = parseFloat(String(f.area)) || 0;
                return sum + val;
            }, 0) * 100
        ) / 100;

    return (
        <div className="rounded-xl border border-[#003e65]/45 bg-white shadow-2xs overflow-hidden text-slate-900 print-break-inside-avoid">
            {/* Franja superior interna: Pestañas (con triángulo dorado en la activa) + acciones */}
            <div className="bg-white border-b border-slate-200 flex items-center justify-between gap-2 pr-3">
                <QuoteFloorTabs
                    groups={groups}
                    activeGroupId={activeGroupId}
                    onSelectGroup={onSelectGroup}
                    onUpdateTableName={onUpdateTableName}
                />

                <div className="flex items-center gap-2 shrink-0">
                    {tableError && (
                        <span className="text-[10px] text-red-700 bg-red-100 border border-red-200 px-1.5 py-0.5 rounded font-bold">
                            Nombre requerido
                        </span>
                    )}
                    {totalGroups > 1 && (
                        <button
                            type="button"
                            onClick={() => onDeleteGroup(group.id)}
                            className="inline-flex items-center gap-1 text-[10.5px] font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2 py-0.5 rounded transition-colors cursor-pointer"
                            title={`Eliminar ${group.table_name}`}
                        >
                            <Trash2 className="size-3" />
                            <span>Eliminar tabla</span>
                        </button>
                    )}
                </div>
            </div>

            {/* Encabezado de columnas idéntico a QuotePrintSheet */}
            <div className="grid grid-cols-12 items-center bg-slate-100/90 text-[#002845] border-b border-slate-300 text-[10.5px] font-black uppercase tracking-wider">
                <div className="col-span-4 sm:col-span-3 px-3.5 py-1.5 border-r border-slate-200">
                    NIVEL / PLANTA
                </div>
                <div className="col-span-5 sm:col-span-7 px-3.5 py-1.5 border-r border-slate-200">
                    DESCRIPCIÓN
                </div>
                <div className="col-span-3 sm:col-span-2 px-3 py-1.5 text-center">
                    M2
                </div>
            </div>

            {/* Filas editables de Plantas */}
            <div className="divide-y divide-slate-200 text-[11px] bg-white">
                {group.floors.length === 0 ? (
                    <div className="py-7 px-4 text-center text-slate-500">
                        <p className="font-bold text-slate-800 text-xs">
                            Esta tabla aún no tiene niveles ni plantas registradas.
                        </p>
                        <p className="text-[11px] mt-1">
                            Usa los botones{' '}
                            <span className="font-bold text-[#c78600]">+ Planta</span>,{' '}
                            <span className="font-bold text-[#002845]">+ Subsuelo</span> o{' '}
                            <span className="font-bold text-[#2684a8]">+ Terraza</span> en el
                            panel derecho para agregar superficies.
                        </p>
                    </div>
                ) : (
                    group.floors.map((floor) => (
                        <div
                            key={floor.id}
                            className={`grid grid-cols-12 items-center transition-colors hover:bg-slate-50/80 ${
                                !floor.isActive ? 'opacity-45 bg-slate-50/60' : ''
                            }`}
                        >
                            {/* 1. Checkbox + Nombre del Nivel */}
                            <div className="col-span-4 sm:col-span-3 px-3 py-1.5 flex items-center gap-2 border-r border-slate-200">
                                <input
                                    type="checkbox"
                                    checked={floor.isActive}
                                    onChange={() => onToggleFloor(floor.id)}
                                    className="size-3.5 shrink-0 rounded border-slate-300 cursor-pointer accent-[#003e65]"
                                    title={floor.isActive ? 'Desactivar nivel' : 'Activar nivel'}
                                />
                                <input
                                    type="text"
                                    value={floor.name}
                                    onChange={(e) =>
                                        onUpdateFloor(floor.id, 'name', e.target.value)
                                    }
                                    placeholder="Nombre del nivel"
                                    className="w-full min-w-0 font-bold text-slate-800 text-[11px] bg-transparent border-none p-0 focus:outline-hidden focus:text-[#002845]"
                                />
                            </div>

                            {/* 2. Descripción */}
                            <div className="col-span-5 sm:col-span-7 px-3.5 py-1.5 border-r border-slate-200">
                                <input
                                    type="text"
                                    value={floor.description}
                                    onChange={(e) =>
                                        onUpdateFloor(floor.id, 'description', e.target.value)
                                    }
                                    placeholder="Descripción del nivel (ej. Acceso peatonal, vehicular y ambientes sociales)"
                                    className="w-full min-w-0 text-slate-700 text-[11px] placeholder:text-slate-400 bg-transparent border-none p-0 focus:outline-hidden focus:text-slate-950"
                                />
                            </div>

                            {/* 3. Input M2 + Botón Eliminar fila */}
                            <div className="col-span-3 sm:col-span-2 px-2 py-1.5 flex items-center gap-1">
                                <input
                                    type="number"
                                    min="0"
                                    step="any"
                                    value={floor.area}
                                    onChange={(e) =>
                                        onUpdateFloor(floor.id, 'area', e.target.value)
                                    }
                                    placeholder="0"
                                    className="w-full min-w-0 text-center font-mono font-bold text-slate-900 text-[11.5px] bg-transparent border-b border-dashed border-slate-300 focus:border-[#003e65] focus:outline-hidden py-0.5"
                                />
                                <button
                                    type="button"
                                    onClick={() => onRemoveFloor(floor.id)}
                                    className="size-5 shrink-0 flex items-center justify-center rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer print:hidden"
                                    title="Eliminar este nivel"
                                >
                                    <Trash2 className="size-3.5" />
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Pie de Tabla: Total M2 en crema dorado idéntico a QuotePrintSheet */}
            <div className="grid grid-cols-12 items-center bg-[#fdf6e2] border-t border-slate-200 font-black text-[11px] uppercase tracking-wider text-[#002845]">
                <div className="col-span-9 sm:col-span-10 px-3.5 py-1.5 border-r border-slate-200">
                    TOTAL M2 ({group.table_name.toUpperCase()})
                </div>
                <div className="col-span-3 sm:col-span-2 px-3 py-1.5 text-center font-mono font-black">
                    {totalGroupM2.toLocaleString('es-BO')}
                </div>
            </div>

            {/* Asignación de Servicios que computan esta tabla */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 bg-slate-50/80 border-t border-slate-200 text-[10.5px]">
                <div className="flex items-center gap-1.5 text-slate-600 font-semibold">
                    <Layers className="size-3 text-[#fbad03] shrink-0" />
                    <span>Computan esta tabla ({totalGroupM2} m²):</span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    {availableServicesForTable.map((service) => {
                        const isAssigned = group.assigned_service_ids.includes(service.id);
                        return (
                            <button
                                key={service.id}
                                type="button"
                                onClick={() => onToggleServiceAssignment(service.id)}
                                className={`inline-flex items-center gap-1.5 h-6 rounded-md px-2 text-[10px] font-bold uppercase transition-all cursor-pointer select-none border ${
                                    isAssigned
                                        ? 'border-[#002845] bg-[#002845] text-white shadow-2xs'
                                        : 'border-slate-300 bg-white text-slate-600 hover:border-[#003e65]/60 hover:text-[#002845]'
                                }`}
                                title={
                                    isAssigned
                                        ? 'Quitar este servicio de esta tabla'
                                        : 'Vincular este servicio a esta tabla'
                                }
                            >
                                <div
                                    className={`size-2.5 shrink-0 rounded-full flex items-center justify-center transition-colors ${
                                        isAssigned
                                            ? 'bg-[#fbad03] text-[#071526]'
                                            : 'bg-slate-200'
                                    }`}
                                >
                                    {isAssigned && <Check className="size-2 stroke-[3]" />}
                                </div>
                                <span className="leading-none">{service.name}</span>
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
