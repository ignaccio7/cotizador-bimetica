import { useState } from 'react';
import type { FloorGroupItem } from './quote-floor-table';

interface QuoteFloorTabsProps {
    groups: FloorGroupItem[];
    activeGroupId: string;
    onSelectGroup: (groupId: string) => void;
    onUpdateTableName: (groupId: string, name: string) => void;
}

/**
 * Componente aislado para la barra de pestañas (Tabs) de las tablas de plantas.
 * Gestiona la selección de tabla activa y edición del nombre con doble clic.
 */
export function QuoteFloorTabs({
    groups,
    activeGroupId,
    onSelectGroup,
    onUpdateTableName,
}: QuoteFloorTabsProps) {
    // Estado local para permitir renombrar la pestaña con doble clic
    const [editingGroupId, setEditingGroupId] = useState<string | null>(null);

    return (
        <div className="flex items-stretch flex-wrap gap-1 print:hidden">
            {groups.map((group) => {
                const isActive = group.id === activeGroupId;

                return (
                    <div key={group.id} className="flex items-stretch shrink-0">
                        <button
                            type="button"
                            onClick={() => onSelectGroup(group.id)}
                            className={`flex items-center text-[11px] uppercase tracking-wider transition-colors cursor-pointer select-none ${isActive
                                ? 'bg-[#002845] text-white font-black px-4 py-1.5 rounded-br-md'
                                : 'text-slate-500 hover:text-[#002845] hover:bg-slate-100 font-bold px-3 py-1.5 rounded-md my-0.5'
                                }`}
                        >
                            {editingGroupId === group.id ? (
                                <input
                                    type="text"
                                    autoFocus
                                    value={group.table_name}
                                    onChange={(e) =>
                                        onUpdateTableName(group.id, e.target.value)
                                    }
                                    onBlur={() => setEditingGroupId(null)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === 'Escape') {
                                            setEditingGroupId(null);
                                        }
                                    }}
                                    onClick={(e) => e.stopPropagation()}
                                    className={`w-24 sm:w-32 font-black text-[11px] leading-tight uppercase bg-transparent border-b focus:outline-hidden p-0 ${isActive
                                        ? 'border-[#fbad03] text-white'
                                        : 'border-[#002845] text-slate-900'
                                        }`}
                                />
                            ) : (
                                <span
                                    onDoubleClick={(e) => {
                                        e.stopPropagation();
                                        setEditingGroupId(group.id);
                                    }}
                                    title={`${group.table_name} (Doble clic para cambiar nombre)`}
                                    className="leading-tight max-w-[140px] sm:max-w-[180px] truncate block"
                                >
                                    {group.table_name}
                                </span>
                            )}
                        </button>

                        {isActive && (
                            <div
                                className="w-3 bg-[#fbad03] -ml-1 shrink-0"
                                style={{ clipPath: 'polygon(35% 0, 100% 100%, 0 100%)' }}
                                aria-hidden="true"
                            />
                        )}
                    </div>
                );
            })}
        </div>
    );
}
