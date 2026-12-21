import {
    AlertTriangle,
    ArrowDown,
    ArrowUp,
    Eye,
    EyeOff,
    FileText,
    Info,
    Plus,
    Sparkles,
    Trash2,
} from 'lucide-react';
import { type ReactNode, useRef, useState } from 'react';
import type { ContractClause } from '@/lib/contracts';
import type { ContractTemplatePlaceholder } from '@/pages/contract-templates/index';

interface ContractClausesEditorProps {
    clauses: ContractClause[];
    placeholders: ContractTemplatePlaceholder[];
    errors?: Record<string, string>;
    onChangeClauses: (nextClauses: ContractClause[]) => void;
}

const ESSENTIAL_TOKENS: Array<{
    token: string;
    acceptedTokens?: string[];
    label: string;
    kind: 'inline' | 'block';
}> = [
    { token: '{{cliente_nombre}}', label: 'Nombre del cliente', kind: 'inline' },
    { token: '{{tabla_servicios}}', label: 'Tabla de servicios (en línea propia)', kind: 'block' },
    {
        token: '{{detalle_precio_servicios}}',
        acceptedTokens: ['{{detalle_precio_servicios}}', '{{precio_total}}'],
        label: 'Precio total y desglose por servicio',
        kind: 'inline',
    },
    { token: '{{firmas}}', label: 'Bloque de firmas (en línea propia)', kind: 'block' },
];

const SAMPLE_PREVIEW_VALUES: Record<string, ReactNode> = {
    '{{cliente_nombre}}': <strong>CARLOS VILLAGRÁN</strong>,
    '{{cliente_ci}}': <strong>No 3492246</strong>,
    '{{cliente_domicilio}}': <strong>Av. 6 de Agosto #123</strong>,
    '{{servicios_seleccionados}}': <strong>PLANOS 2D Y DISEÑO DE INTERIORES</strong>,
    '{{enfoque_proyecto}}': (
        <span className="inline-flex items-center gap-2 ml-1">
            <span>Vivienda ☑</span>
            <span>Comercio ☐</span>
            <span>Salud ☐</span>
        </span>
    ),
    '{{detalle_precio_servicios}}': (
        <>
            <strong>Bs. 3.908.- (TRES MIL NOVECIENTOS OCHO 00/100 BOLIVIANOS)</strong>, en función a{' '}
            <strong>111 m²</strong> con un arancel de <strong>15.05 Bs/m²</strong>
        </>
    ),
    '{{precio_total}}': (
        <strong>Bs. 3.908.- (TRES MIL NOVECIENTOS OCHO 00/100 BOLIVIANOS)</strong>
    ),
    '{{superficie}}': <strong>111 m²</strong>,
    '{{arancel}}': <strong>15.05 Bs/m²</strong>,
    '{{cliente_correo}}': <span>cliente@ejemplo.com</span>,
    '{{cliente_whatsapp}}': <strong>73039438</strong>,
    '{{empresa_correo}}': <span className="underline">bimeticasrl@gmail.com</span>,
    '{{empresa_whatsapp}}': <span>71212168</span>,
    '{{ciudad}}': <span>La Paz</span>,
    '{{fecha_literal}}': (
        <strong className="underline">
            20 días del mes de Diciembre de dos mil veintiséis años.
        </strong>
    ),
};

function renderPreviewLine(line: string): ReactNode {
    return line.split(/(\{\{[a-z_]+\}\})/g).map((part, idx) => {
        if (!part.startsWith('{{') || !part.endsWith('}}')) {
            return <span key={idx}>{part}</span>;
        }
        const sample = SAMPLE_PREVIEW_VALUES[part];
        if (sample) {
            return <span key={idx}>{sample}</span>;
        }
        return (
            <span
                key={idx}
                className="rounded-xs border border-rose-300 bg-rose-100 px-1 font-mono text-[11px] font-bold text-rose-800"
                title="Campo no reconocido: revisa si está bien escrito"
            >
                {part}
            </span>
        );
    });
}

export function ContractClausesEditor({
    clauses,
    placeholders,
    errors = {},
    onChangeClauses,
}: ContractClausesEditorProps) {
    const [selectedKey, setSelectedKey] = useState<string>(clauses[0]?.key ?? '');
    const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
    const textareaRef = useRef<HTMLTextAreaElement | null>(null);

    const selectedIndex = Math.max(
        0,
        clauses.findIndex((c) => c.key === selectedKey)
    );
    const activeClause = clauses[selectedIndex] ?? clauses[0];

    const inlinePlaceholders = placeholders.filter((p) => p.kind === 'inline');
    const blockPlaceholders = placeholders.filter((p) => p.kind === 'block');

    // Verificar que los campos esenciales sigan presentes en alguna cláusula activa
    const activeClauses = clauses.filter((c) => c.is_active);
    const activeLines = activeClauses.flatMap((c) =>
        c.body
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean)
    );
    const activeJoinedBody = activeClauses.map((c) => c.body).join('\n');

    const missingEssentials = ESSENTIAL_TOKENS.filter((item) => {
        if (item.kind === 'block') {
            return !activeLines.includes(item.token);
        }
        const candidates = item.acceptedTokens ?? [item.token];
        return !candidates.some((token) => activeJoinedBody.includes(token));
    });

    const updateClause = <K extends keyof ContractClause>(
        index: number,
        field: K,
        value: ContractClause[K]
    ) => {
        onChangeClauses(
            clauses.map((clause, idx) =>
                idx === index ? { ...clause, [field]: value } : clause
            )
        );
    };

    const moveClause = (index: number, direction: -1 | 1) => {
        const targetIndex = index + direction;
        if (targetIndex < 0 || targetIndex >= clauses.length) return;

        const next = [...clauses];
        const [moved] = next.splice(index, 1);
        next.splice(targetIndex, 0, moved);

        onChangeClauses(
            next.map((clause, idx) => ({
                ...clause,
                order: idx + 1,
            }))
        );
    };

    const handleAddClause = () => {
        const nextOrder = clauses.length + 1;
        const newKey = `clausula_custom_${Date.now()}`;
        const newClause: ContractClause = {
            order: nextOrder,
            key: newKey,
            heading: `CLÁUSULA ${nextOrder}. (NUEVA CLÁUSULA).-`,
            body: '',
            is_active: true,
        };

        onChangeClauses([...clauses, newClause]);
        setSelectedKey(newKey);
        setConfirmDeleteKey(null);
    };

    const handleDeleteClause = (index: number) => {
        if (clauses.length <= 1) return;

        const remaining = clauses
            .filter((_, idx) => idx !== index)
            .map((clause, idx) => ({
                ...clause,
                order: idx + 1,
            }));

        const nextSelected = remaining[Math.min(index, remaining.length - 1)]?.key ?? '';
        onChangeClauses(remaining);
        setSelectedKey(nextSelected);
        setConfirmDeleteKey(null);
    };

    const handleInsertPlaceholder = (
        token: string,
        kind: 'inline' | 'block'
    ) => {
        if (!activeClause) return;
        const textarea = textareaRef.current;
        const currentBody = activeClause.body;
        const insertion = kind === 'block' ? `\n${token}\n` : token;

        if (textarea) {
            const start = textarea.selectionStart ?? currentBody.length;
            const end = textarea.selectionEnd ?? currentBody.length;
            const nextBody =
                currentBody.slice(0, start) + insertion + currentBody.slice(end);
            updateClause(selectedIndex, 'body', nextBody);

            requestAnimationFrame(() => {
                textarea.focus();
                const cursor = start + insertion.length;
                textarea.setSelectionRange(cursor, cursor);
            });
            return;
        }

        updateClause(selectedIndex, 'body', `${currentBody}${insertion}`);
    };

    if (!activeClause) {
        return null;
    }

    const headingError = errors[`clauses.${selectedIndex}.heading`];
    const bodyError = errors[`clauses.${selectedIndex}.body`];
    const isHeadingEmpty = activeClause.heading.trim() === '';
    const isBodyEmpty = activeClause.body.trim() === '';

    const hasClientTokens = /\{\{(cliente_nombre|cliente_ci|cliente_domicilio)\}\}/.test(
        activeClause.body
    );
    const hasPriceBlock =
        activeClause.body.includes('{{detalle_precio_servicios}}') ||
        (activeClause.body.includes('{{precio_total}}') &&
            activeClause.body.includes('{{superficie}}') &&
            activeClause.body.includes('{{arancel}}'));

    const previewLines = activeClause.body
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);

    return (
        <div className="space-y-4">
            {/* ALERTA PREVENTIVA DE CAMPOS ESENCIALES FALTANTES EN LA PLANTILLA */}
            {missingEssentials.length > 0 && (
                <div className="rounded-xl border border-rose-300 bg-rose-50/75 px-4 py-3 text-xs text-rose-900 dark:border-rose-800/70 dark:bg-rose-950/35 dark:text-rose-200 space-y-2">
                    <div className="flex items-center gap-2 font-bold">
                        <AlertTriangle className="size-4 shrink-0 text-rose-600 dark:text-rose-400" />
                        <span>
                            Faltan campos esenciales en las cláusulas activas (si guardas así, no aparecerán en los nuevos contratos):
                        </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pl-6">
                        {missingEssentials.map((item) => (
                            <button
                                key={item.token}
                                type="button"
                                onClick={() => handleInsertPlaceholder(item.token, item.kind)}
                                className="inline-flex items-center gap-1 rounded-md border border-rose-300 bg-white/90 hover:bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-800 transition-colors cursor-pointer"
                                title={`Insertar ${item.token} en la cláusula seleccionada`}
                            >
                                <Plus className="size-3" />
                                <span className="font-mono">{item.token}</span>
                                <span className="font-normal">· {item.label}</span>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* LAYOUT DE 2 COLUMNAS: ÍNDICE (4 COLS) + EDITOR Y VISTA PREVIA (8 COLS) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* COLUMNA IZQUIERDA: ÍNDICE NAVEGABLE DE CLÁUSULAS */}
                <aside className="lg:col-span-4 rounded-xl border border-border bg-card shadow-2xs overflow-hidden">
                    <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/40 px-3.5 py-2.5">
                        <span className="text-xs font-bold text-foreground">
                            Cláusulas ({clauses.length})
                        </span>
                        <button
                            type="button"
                            onClick={handleAddClause}
                            className="inline-flex items-center gap-1 rounded-md bg-primary hover:bg-primary/90 text-primary-foreground px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer"
                        >
                            <Plus className="size-3 text-secondary" />
                            <span>Nueva</span>
                        </button>
                    </div>

                    <div className="divide-y divide-border/50 max-h-[680px] overflow-y-auto">
                        {clauses.map((clause, idx) => {
                            const isSelected = clause.key === activeClause.key;
                            const hasIssue =
                                Boolean(errors[`clauses.${idx}.heading`]) ||
                                Boolean(errors[`clauses.${idx}.body`]) ||
                                clause.heading.trim() === '' ||
                                clause.body.trim() === '';

                            return (
                                <div
                                    key={clause.key}
                                    onClick={() => {
                                        setSelectedKey(clause.key);
                                        setConfirmDeleteKey(null);
                                    }}
                                    className={`flex items-center justify-between gap-2 px-3 py-2.5 cursor-pointer transition-colors border-l-3 ${
                                        isSelected
                                            ? 'bg-primary text-primary-foreground border-l-secondary'
                                            : hasIssue
                                              ? 'bg-rose-50/70 hover:bg-rose-50 text-rose-950 border-l-rose-400 dark:bg-rose-950/20 dark:text-rose-200'
                                              : 'bg-card hover:bg-muted/50 text-foreground border-l-transparent'
                                    }`}
                                >
                                    <div className="flex items-center gap-2 min-w-0 flex-1">
                                        <span
                                            className={`size-2 rounded-full shrink-0 ${
                                                hasIssue
                                                    ? 'bg-rose-500'
                                                    : clause.is_active
                                                      ? isSelected
                                                          ? 'bg-secondary'
                                                          : 'bg-emerald-500'
                                                      : 'bg-muted-foreground/40'
                                            }`}
                                            title={
                                                hasIssue
                                                    ? 'Campo obligatorio faltante'
                                                    : clause.is_active
                                                      ? 'Activa'
                                                      : 'Oculta'
                                            }
                                        />
                                        <span
                                            className={`font-mono text-[10px] font-bold shrink-0 ${
                                                isSelected
                                                    ? 'text-secondary'
                                                    : 'text-muted-foreground'
                                            }`}
                                        >
                                            {idx + 1}.
                                        </span>
                                        <span
                                            className={`text-[11px] font-semibold truncate ${
                                                !clause.is_active && !isSelected
                                                    ? 'line-through opacity-60'
                                                    : ''
                                            }`}
                                        >
                                            {clause.heading || 'Sin título'}
                                        </span>
                                    </div>

                                    {/* BOTONES SUBIR / BAJAR */}
                                    <div
                                        className="flex items-center gap-0.5 shrink-0"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <button
                                            type="button"
                                            disabled={idx === 0}
                                            onClick={() => moveClause(idx, -1)}
                                            className={`inline-flex size-6 items-center justify-center rounded disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer ${
                                                isSelected
                                                    ? 'hover:bg-white/15 text-primary-foreground'
                                                    : 'hover:bg-muted text-muted-foreground'
                                            }`}
                                            title="Subir cláusula"
                                        >
                                            <ArrowUp className="size-3" />
                                        </button>
                                        <button
                                            type="button"
                                            disabled={idx === clauses.length - 1}
                                            onClick={() => moveClause(idx, 1)}
                                            className={`inline-flex size-6 items-center justify-center rounded disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer ${
                                                isSelected
                                                    ? 'hover:bg-white/15 text-primary-foreground'
                                                    : 'hover:bg-muted text-muted-foreground'
                                            }`}
                                            title="Bajar cláusula"
                                        >
                                            <ArrowDown className="size-3" />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </aside>

                {/* COLUMNA DERECHA: EDITOR AMPLIO + VISTA PREVIA EN VIVO */}
                <section className="lg:col-span-8 space-y-4">
                    <div
                        className={`rounded-xl border bg-card p-5 shadow-2xs space-y-4 ${
                            headingError || bodyError || isHeadingEmpty || isBodyEmpty
                                ? 'border-rose-300'
                                : 'border-border'
                        }`}
                    >
                        {/* CABECERA DE LA CLÁUSULA ACTIVA */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
                            <div className="flex items-center gap-2 min-w-0">
                                <span className="inline-flex items-center rounded-md bg-primary/10 px-2 py-0.5 font-mono text-xs font-bold text-primary">
                                    #{selectedIndex + 1}
                                </span>
                                <span
                                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                                        activeClause.is_active
                                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                                            : 'bg-muted text-muted-foreground border-border'
                                    }`}
                                >
                                    {activeClause.is_active ? 'Activa en nuevos contratos' : 'Oculta'}
                                </span>
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() =>
                                        updateClause(
                                            selectedIndex,
                                            'is_active',
                                            !activeClause.is_active
                                        )
                                    }
                                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background hover:bg-muted px-2.5 text-xs font-semibold text-foreground transition-colors cursor-pointer"
                                >
                                    {activeClause.is_active ? (
                                        <>
                                            <EyeOff className="size-3.5 text-muted-foreground" />
                                            <span>Ocultar</span>
                                        </>
                                    ) : (
                                        <>
                                            <Eye className="size-3.5 text-emerald-600" />
                                            <span>Activar</span>
                                        </>
                                    )}
                                </button>

                                {clauses.length > 1 &&
                                    (confirmDeleteKey === activeClause.key ? (
                                        <div className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2 py-1 text-[11px]">
                                            <span className="font-semibold text-rose-800 mr-1">
                                                ¿Eliminar?
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteClause(selectedIndex)}
                                                className="rounded bg-rose-600 hover:bg-rose-700 px-2 py-0.5 font-bold text-white cursor-pointer"
                                            >
                                                Sí
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setConfirmDeleteKey(null)}
                                                className="rounded border border-rose-200 bg-white hover:bg-rose-100 px-2 py-0.5 font-semibold text-rose-800 cursor-pointer"
                                            >
                                                No
                                            </button>
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => setConfirmDeleteKey(activeClause.key)}
                                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/70 hover:bg-rose-100 px-2.5 text-xs font-semibold text-rose-700 transition-colors cursor-pointer"
                                            title="Eliminar esta cláusula de la plantilla"
                                        >
                                            <Trash2 className="size-3.5" />
                                            <span>Eliminar</span>
                                        </button>
                                    ))}
                            </div>
                        </div>

                        {/* TÍTULO */}
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-foreground">
                                Título de la cláusula *
                            </label>
                            <input
                                type="text"
                                value={activeClause.heading}
                                onChange={(e) =>
                                    updateClause(selectedIndex, 'heading', e.target.value)
                                }
                                placeholder="EJ. PRIMERA. (DE LAS PARTES CLIENTES).-"
                                className={`w-full rounded-lg border px-3 py-2 text-xs font-semibold bg-background focus:outline-hidden focus:ring-2 transition-colors ${
                                    headingError || isHeadingEmpty
                                        ? 'border-rose-400 bg-rose-50/30 focus:ring-rose-500/20'
                                        : 'border-input focus:ring-primary/25 focus:border-primary'
                                }`}
                            />
                            {(headingError || isHeadingEmpty) && (
                                <p className="text-[11px] text-rose-600">
                                    {headingError || 'El título de la cláusula es obligatorio.'}
                                </p>
                            )}
                        </div>

                        {/* AVISO CONTEXTUAL PARA CAMPOS AUTOMÁTICOS DE CLIENTES O PRECIO */}
                        {(hasClientTokens || hasPriceBlock) && (
                            <div className="flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-2 text-[11px] text-sky-900 dark:border-sky-800/60 dark:bg-sky-950/30 dark:text-sky-200">
                                <Info className="size-3.5 shrink-0 text-[#2684a8] mt-0.5" />
                                <span>
                                    {hasClientTokens && hasPriceBlock
                                        ? 'Los campos de cliente se repiten automáticamente si hay 2+ propietarios, y el bloque de precio se adapta a 1 o múltiples servicios.'
                                        : hasClientTokens
                                          ? 'Campos de cliente: si hay 2 o más propietarios, se repite automáticamente tu frase exacta para cada persona respetando solo los campos que dejes aquí.'
                                          : 'Bloque de precio: se adapta automáticamente a 1 servicio (precio, superficie y arancel si existen) o a 2+ servicios (total + desglose editable).'}
                                </span>
                            </div>
                        )}

                        {/* CONTENIDO */}
                        <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-1">
                                <label className="text-xs font-semibold text-foreground">
                                    Contenido de la cláusula *
                                </label>
                                <span className="text-[10px] text-muted-foreground">
                                    Sin Enter = texto seguido al título · Con Enter = título arriba y párrafos abajo
                                </span>
                            </div>
                            <textarea
                                ref={textareaRef}
                                rows={Math.max(
                                    5,
                                    Math.min(14, activeClause.body.split('\n').length + 2)
                                )}
                                value={activeClause.body}
                                onChange={(e) =>
                                    updateClause(selectedIndex, 'body', e.target.value)
                                }
                                placeholder="Escribe el texto legal de la cláusula..."
                                className={`w-full rounded-lg border px-3 py-2.5 text-xs bg-background leading-relaxed font-mono focus:outline-hidden focus:ring-2 resize-y transition-colors ${
                                    bodyError || isBodyEmpty
                                        ? 'border-rose-400 bg-rose-50/30 focus:ring-rose-500/20'
                                        : 'border-input focus:ring-primary/25 focus:border-primary'
                                }`}
                            />
                            {(bodyError || isBodyEmpty) && (
                                <p className="text-[11px] text-rose-600">
                                    {bodyError || 'El contenido de la cláusula no puede quedar vacío.'}
                                </p>
                            )}
                        </div>

                        {/* BOTONERA DE CAMPOS AUTOMÁTICOS */}
                        <div className="rounded-lg border border-border/80 bg-muted/20 p-3 space-y-2.5">
                            <div className="flex items-center gap-1.5 text-[11px] font-bold text-foreground">
                                <Sparkles className="size-3.5 text-secondary" />
                                <span>Insertar campo automático en la posición del cursor:</span>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                                {inlinePlaceholders.map((ph) => (
                                    <button
                                        key={ph.token}
                                        type="button"
                                        onClick={() =>
                                            handleInsertPlaceholder(ph.token, ph.kind)
                                        }
                                        className="inline-flex items-center gap-1 rounded-md border border-border bg-card hover:bg-primary/10 hover:border-primary/40 hover:text-primary px-2 py-1 text-[11px] transition-colors cursor-pointer"
                                        title={`Insertar ${ph.token}`}
                                    >
                                        <span className="font-mono font-semibold">{ph.token}</span>
                                        <span className="text-muted-foreground">· {ph.label}</span>
                                    </button>
                                ))}
                            </div>

                            <div className="border-t border-border/60 pt-2 flex flex-wrap items-center gap-1.5">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mr-1">
                                    Bloques (línea propia):
                                </span>
                                {blockPlaceholders.map((ph) => (
                                    <button
                                        key={ph.token}
                                        type="button"
                                        onClick={() =>
                                            handleInsertPlaceholder(ph.token, ph.kind)
                                        }
                                        className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200 px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer"
                                    >
                                        <span className="font-mono">{ph.token}</span>
                                        <span className="font-normal opacity-80">· {ph.label}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* VISTA PREVIA EN VIVO DE LA CLÁUSULA SELECCIONADA */}
                    <div className="rounded-xl border border-border bg-card p-4 shadow-2xs space-y-2.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                            <span className="inline-flex items-center gap-1.5">
                                <FileText className="size-3.5 text-secondary" />
                                <span>Vista previa rápida (con datos de ejemplo)</span>
                            </span>
                            <span className="font-normal normal-case">
                                {previewLines.length <= 1
                                    ? 'Modo: 1 párrafo (seguido al título)'
                                    : `Modo: ${previewLines.length} párrafos (título arriba)`}
                            </span>
                        </div>

                        <div className="rounded-lg border border-border/80 bg-white p-5 text-black font-serif text-[12.5px] leading-relaxed space-y-2">
                            {previewLines.length <= 1 ? (
                                <p className="text-justify">
                                    <strong>{activeClause.heading || 'SIN TÍTULO'}</strong>{' '}
                                    {previewLines[0] ? (
                                        renderPreviewLine(previewLines[0])
                                    ) : (
                                        <span className="italic text-gray-400">
                                            (Sin contenido)
                                        </span>
                                    )}
                                </p>
                            ) : (
                                <>
                                    <p>
                                        <strong>{activeClause.heading || 'SIN TÍTULO'}</strong>
                                    </p>
                                    {previewLines.map((line, i) => {
                                        if (line === '{{tabla_servicios}}') {
                                            return (
                                                <div
                                                    key={i}
                                                    className="rounded border border-dashed border-gray-400 bg-gray-50 px-3 py-2 text-center font-sans text-[11px] font-semibold text-gray-700"
                                                >
                                                    [ Tabla automática de todos los servicios de la empresa con casillas ✓ ]
                                                </div>
                                            );
                                        }
                                        if (line === '{{firmas}}') {
                                            return (
                                                <div
                                                    key={i}
                                                    className="rounded border border-dashed border-gray-400 bg-gray-50 px-3 py-2 text-center font-sans text-[11px] font-semibold text-gray-700"
                                                >
                                                    [ Bloque automático de firmas en 2 columnas: LA EMPRESA y CLIENTE(S) ]
                                                </div>
                                            );
                                        }
                                        return (
                                            <p key={i} className="text-justify">
                                                {renderPreviewLine(line)}
                                            </p>
                                        );
                                    })}
                                </>
                            )}
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}
