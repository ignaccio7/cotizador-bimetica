import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowLeft,
    Ban,
    CheckCircle2,
    FileX2,
    Plus,
    Printer,
    RotateCcw,
    Save,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import quotesRoute from '@/routes/quotes';
import contractsRoute from '@/routes/quotes/contracts';
import actsRoute from '@/routes/quotes/contracts/acts';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Cotizaciones',
        href: quotesRoute.index(),
    },
    {
        title: 'Acta de Desistimiento',
        href: quotesRoute.index(),
    },
];

const SPANISH_MONTHS = [
    'enero',
    'febrero',
    'marzo',
    'abril',
    'mayo',
    'junio',
    'julio',
    'agosto',
    'septiembre',
    'octubre',
    'noviembre',
    'diciembre',
];

function formatSpanishDate(isoDate: string): string {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
    if (!match) return isoDate;
    const year = Number(match[1]);
    const monthIdx = Number(match[2]) - 1;
    const day = Number(match[3]);
    const monthName = SPANISH_MONTHS[monthIdx] ?? '';
    return monthName ? `${day} de ${monthName} de ${year}` : isoDate;
}

export interface ChronologyItem {
    label: string;
    text: string;
}

export interface WithdrawalActData {
    file_number: string;
    company_name: string;
    client_name: string;
    contract_number: string;
    contract_reference: string;
    subscription_date_text: string;
    office_address: string;
    chronology: ChronologyItem[];
    legal_clause_text: string;
    liberation_stage: string;
}

interface WithdrawalActPageProps {
    quote: {
        id: number;
        code: string;
        status: string;
    };
    contract: {
        id: number;
        contract_number: string;
        form_date: string | null;
    };
    contractService: {
        id: number;
        service_id: number;
        service_name: string;
        service_code: string | null;
    };
    act: {
        id: number;
        type: string;
        act_date: string;
        act_data: Partial<WithdrawalActData>;
    } | null;
    defaultActDate: string;
    defaultActData: WithdrawalActData;
}

export default function WithdrawalActPage({
    quote,
    contract,
    contractService,
    act,
    defaultActDate,
    defaultActData,
}: WithdrawalActPageProps) {
    const { auth, flash } = usePage<{
        auth?: { user?: { role?: string } };
        flash?: { success?: string; error?: string };
    }>().props;
    const isAdmin = auth?.user?.role === 'admin';
    const isLocked = quote.status === 'cancelled';
    const [cancelOpen, setCancelOpen] = useState(false);
    const [statusUpdating, setStatusUpdating] = useState(false);

    const initialChronology: ChronologyItem[] =
        Array.isArray(act?.act_data?.chronology) && act.act_data.chronology.length > 0
            ? act.act_data.chronology.map((item) => ({
                  label: item.label ?? '',
                  text: item.text ?? '',
              }))
            : defaultActData.chronology;

    const [actDate, setActDate] = useState<string>(act?.act_date || defaultActDate);
    const [data, setData] = useState<WithdrawalActData>({
        ...defaultActData,
        ...(act?.act_data ?? {}),
        chronology: initialChronology,
    });
    const [processing, setProcessing] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const updateField = <K extends keyof WithdrawalActData>(
        key: K,
        value: WithdrawalActData[K]
    ) => {
        setData((prev) => ({ ...prev, [key]: value }));
    };

    const handleAddChronologyItem = () => {
        if (isLocked || data.chronology.length >= 20) return;
        const today = new Date();
        const dd = String(today.getDate()).padStart(2, '0');
        const mm = String(today.getMonth() + 1).padStart(2, '0');
        const yyyy = today.getFullYear();

        updateField('chronology', [
            ...data.chronology,
            { label: `${dd}/${mm}/${yyyy}`, text: '' },
        ]);
    };

    const handleUpdateChronologyItem = (
        index: number,
        field: keyof ChronologyItem,
        value: string
    ) => {
        updateField(
            'chronology',
            data.chronology.map((item, idx) =>
                idx === index ? { ...item, [field]: value } : item
            )
        );
    };

    const handleRemoveChronologyItem = (index: number) => {
        if (isLocked || data.chronology.length <= 1) return;
        updateField(
            'chronology',
            data.chronology.filter((_, idx) => idx !== index)
        );
    };

    const handleConfirmCancelQuote = () => {
        if (isLocked || statusUpdating) return;
        router.patch(
            quotesRoute.cancel.url({ quote: quote.id }),
            {},
            {
                preserveScroll: true,
                onStart: () => setStatusUpdating(true),
                onFinish: () => {
                    setStatusUpdating(false);
                    setCancelOpen(false);
                },
            }
        );
    };

    const handleReactivateQuote = () => {
        if (!isLocked || !isAdmin || statusUpdating) return;
        router.patch(
            quotesRoute.reactivate.url({ quote: quote.id }),
            {},
            {
                preserveScroll: true,
                onStart: () => setStatusUpdating(true),
                onFinish: () => setStatusUpdating(false),
            }
        );
    };

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        if (isLocked || processing) return;

        setProcessing(true);
        setErrors({});

        router.put(
            actsRoute.save.url({
                quote: quote.id,
                contract: contract.id,
                contractService: contractService.id,
                type: 'withdrawal',
            }),
            {
                act_date: actDate,
                act_data: {
                    file_number: data.file_number,
                    company_name: data.company_name,
                    client_name: data.client_name,
                    contract_number: data.contract_number,
                    contract_reference: data.contract_reference,
                    subscription_date_text: data.subscription_date_text,
                    office_address: data.office_address,
                    chronology: data.chronology.map((item) => ({
                        label: item.label,
                        text: item.text,
                    })),
                    legal_clause_text: data.legal_clause_text,
                    liberation_stage: data.liberation_stage,
                },
            },
            {
                preserveScroll: true,
                onError: (backendErrors) => setErrors(backendErrors),
                onFinish: () => setProcessing(false),
            }
        );
    };

    const generalRows: Array<{ label: string; value: string }> = [
        { label: 'Empresa:', value: data.company_name },
        { label: 'Cliente:', value: data.client_name },
        { label: 'Contrato de Referencia:', value: data.contract_reference },
        { label: 'Fecha de Suscripción:', value: data.subscription_date_text },
        { label: 'Ubicación de Oficina:', value: data.office_address },
        { label: 'Fecha del Acta:', value: formatSpanishDate(actDate) },
    ];

    // Documento limpio compartido entre vista previa en pantalla e impresión Carta
    const renderDocumentSheet = (isPrint: boolean) => (
        <article
            className={
                isPrint
                    ? 'bg-white text-black font-sans text-[10.5pt] leading-[1.5] space-y-5'
                    : 'bg-white text-slate-900 font-sans text-[13px] leading-[1.55] px-8 sm:px-12 py-9 space-y-5'
            }
        >
            {/* Título principal */}
            <header className="space-y-3 border-b-2 border-[#fbad03] pb-3 [print-color-adjust:exact] [-webkit-print-color-adjust:exact]">
                <h2 className="text-center text-lg sm:text-xl font-extrabold uppercase tracking-wide text-[#102a4c]">
                    ACTA INTERNA DE DESISTIMIENTO Y CIERRE DEFINITIVO DE PROYECTO
                </h2>
                <div className="flex justify-end">
                    <span className="inline-block rounded bg-[#102a4c]/8 border border-[#102a4c]/20 px-2.5 py-0.5 text-[12px] font-bold text-[#102a4c] [print-color-adjust:exact] [-webkit-print-color-adjust:exact]">
                        N° DE ARCHIVO / FILE: {data.file_number || '___/____'}
                    </span>
                </div>
            </header>

            {/* Sección I: Datos Generales */}
            <section className="space-y-2 break-inside-avoid">
                <h3 className="text-[12.5px] font-extrabold uppercase tracking-wide text-[#102a4c] border-b border-[#102a4c]/20 pb-1 break-after-avoid">
                    I. DATOS GENERALES
                </h3>
                <table className="w-full border-collapse text-[12.5px] rounded-md overflow-hidden border border-slate-200">
                    <tbody>
                        {generalRows.map((row, idx) => (
                            <tr key={idx} className="border-b border-slate-200/80 last:border-b-0">
                                <td className="w-[28%] align-top bg-[#102a4c] text-white font-bold px-3.5 py-2 border-b border-white/15 [print-color-adjust:exact] [-webkit-print-color-adjust:exact]">
                                    {row.label}
                                </td>
                                <td className="w-[72%] align-top bg-[#f1f3f5] text-slate-900 px-4 py-2 [print-color-adjust:exact] [-webkit-print-color-adjust:exact]">
                                    {row.value || '—'}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </section>

            {/* Sección II: Antecedentes y Cronología */}
            <section className="space-y-2.5">
                <h3 className="text-[12.5px] font-extrabold uppercase tracking-wide text-[#102a4c] border-b border-[#102a4c]/20 pb-1 break-after-avoid">
                    II. ANTECEDENTES Y CRONOLOGÍA DE CONTACTO
                </h3>
                <ul className="space-y-2 pl-4">
                    {data.chronology.map((item, idx) => (
                        <li key={idx} className="text-justify break-inside-avoid">
                            <span className="font-bold text-[#102a4c] mr-1.5">●</span>
                            <strong className="font-bold text-slate-950">
                                {item.label || 'Fecha'}:
                            </strong>{' '}
                            <span>{item.text || '—'}</span>
                        </li>
                    ))}
                </ul>
            </section>

            {/* Sección III: Fundamentación Legal (bloque entero sin cortar título) */}
            <section className="space-y-2 break-inside-avoid">
                <h3 className="text-[12.5px] font-extrabold uppercase tracking-wide text-[#102a4c] border-b border-[#102a4c]/20 pb-1 break-after-avoid">
                    III. FUNDAMENTACIÓN LEGAL Y CLÁUSULAS APLICABLES
                </h3>
                <p className="text-justify">
                    De conformidad con lo dispuesto en el Contrato Privado N°{' '}
                    <strong className="font-bold">{data.contract_number || '___/____'}</strong>:
                </p>
                <blockquote className="rounded-r-md border-l-3 border-[#102a4c] bg-slate-50/80 pl-3.5 pr-3 py-2 text-justify italic text-slate-800 [print-color-adjust:exact] [-webkit-print-color-adjust:exact]">
                    “{data.legal_clause_text || '—'}”
                </blockquote>
            </section>

            {/* Sección IV: Resolución Interna y Efectos (bloque entero sin cortar título) */}
            <section className="space-y-2 break-inside-avoid">
                <h3 className="text-[12.5px] font-extrabold uppercase tracking-wide text-[#102a4c] border-b border-[#102a4c]/20 pb-1 break-after-avoid">
                    IV. RESOLUCIÓN INTERNA Y EFECTOS
                </h3>
                <div className="space-y-2 text-justify">
                    <p>
                        <strong className="font-bold text-slate-950">
                            1. Resolución de Contrato:
                        </strong>{' '}
                        Se da por resuelto formalmente el Contrato Privado N°{' '}
                        {data.contract_number || '___/____'} por causal de desistimiento unilateral
                        y abandono atribuible al CLIENTE.
                    </p>
                    <p>
                        <strong className="font-bold text-slate-950">
                            2. Cierre y Archivamiento:
                        </strong>{' '}
                        Se dispone el archivamiento definitivo del FILE N°{' '}
                        {data.file_number || '___/____'} en la base de datos y archivo físico de la
                        empresa.
                    </p>
                    <p>
                        <strong className="font-bold text-slate-950">
                            3. Improcedencia de Devolución:
                        </strong>{' '}
                        Conforme a lo pactado contractualmente y lo especificado en la notificación
                        previa, no procede la devolución de ningún monto económico bajo ninguna
                        circunstancia.
                    </p>
                    <p>
                        <strong className="font-bold text-slate-950">
                            4. Liberación de Compromisos:
                        </strong>{' '}
                        Quedan extinguidas de pleno derecho las obligaciones de elaboración o
                        entrega de la {data.liberation_stage || 'ETAPA'} o etapas subsiguientes por
                        parte de la empresa.
                    </p>
                </div>
            </section>
        </article>
    );

    return (
        <>
            <Head title={`Acta de Desistimiento — ${contractService.service_name} | BIMETICA`} />

            {/* Vista Interactiva (máximo 1440px centrado, oculta al imprimir) */}
            <main className="w-full max-w-[1440px] mx-auto flex-1 p-4 md:p-6 print:hidden space-y-4">
                {/* Barra superior */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 flex-wrap">
                        <Button asChild size="sm" variant="outline">
                            <Link
                                href={contractsRoute.show({
                                    quote: quote.id,
                                    contract: contract.id,
                                })}
                            >
                                <ArrowLeft className="size-3.5" />
                                <span>Volver al Contrato N° {contract.contract_number}</span>
                            </Link>
                        </Button>

                        <div className="flex items-center gap-2">
                            <FileX2 className="size-4 text-amber-600" />
                            <h1 className="text-sm font-bold text-foreground">
                                Acta de Desistimiento — {contractService.service_name}
                            </h1>
                            {act && (
                                <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                                    Registrada
                                </span>
                            )}
                            {isLocked && (
                                <span className="inline-flex items-center rounded-full border border-rose-300 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-800">
                                    Cotización Anulada
                                </span>
                            )}
                        </div>
                    </div>

                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => window.print()}
                        className="cursor-pointer"
                    >
                        <Printer className="size-4 text-primary" />
                        <span>Imprimir / PDF</span>
                    </Button>
                </div>

                {/* Mensajes Flash */}
                {flash?.success && (
                    <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
                        <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                        <span>{flash.success}</span>
                    </div>
                )}
                {flash?.error && (
                    <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-800">
                        <AlertCircle className="size-4 shrink-0 text-red-600" />
                        <span>{flash.error}</span>
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Columna Izquierda: Vista Previa Real de la Hoja (8 cols) */}
                    <div className="order-2 lg:order-1 lg:col-span-8">
                        <div className="max-w-[820px] mx-auto rounded-xl border border-border bg-white shadow-sm overflow-hidden">
                            {renderDocumentSheet(false)}
                        </div>
                    </div>

                    {/* Columna Derecha: Panel de Datos Editables y Cronología (4 cols) */}
                    <aside className="order-1 lg:order-2 lg:col-span-4 lg:sticky top-6">
                        <form
                            onSubmit={handleSave}
                            className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4"
                        >
                            <div>
                                <h2 className="text-sm font-bold text-foreground">
                                    Datos del Acta de Desistimiento
                                </h2>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    Emitir esta acta no anula automáticamente la cotización; si el
                                    cliente reaparece, el proyecto continúa normal.
                                </p>
                            </div>

                            {Object.keys(errors).length > 0 && (
                                <div className="rounded-md border border-red-200 bg-red-50 p-2.5 text-xs text-red-800 space-y-1">
                                    <div className="font-bold">Revisa los siguientes campos:</div>
                                    <ul className="list-disc pl-4 space-y-0.5">
                                        {Object.entries(errors).map(([k, msg]) => (
                                            <li key={k}>{msg}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            <div className="space-y-3">
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-1">
                                        <Label htmlFor="withdrawal-act-date" className="text-xs">
                                            Fecha del Acta *
                                        </Label>
                                        <Input
                                            id="withdrawal-act-date"
                                            type="date"
                                            value={actDate}
                                            disabled={isLocked}
                                            onChange={(e) => setActDate(e.target.value)}
                                            className="h-8 text-xs"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <Label htmlFor="withdrawal-file-num" className="text-xs">
                                            N° Archivo / FILE *
                                        </Label>
                                        <Input
                                            id="withdrawal-file-num"
                                            value={data.file_number}
                                            disabled={isLocked}
                                            onChange={(e) =>
                                                updateField('file_number', e.target.value)
                                            }
                                            className="h-8 text-xs font-mono"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-1">
                                        <Label htmlFor="withdrawal-contract-num" className="text-xs">
                                            N° Contrato *
                                        </Label>
                                        <Input
                                            id="withdrawal-contract-num"
                                            value={data.contract_number}
                                            disabled={isLocked}
                                            onChange={(e) =>
                                                updateField('contract_number', e.target.value)
                                            }
                                            className="h-8 text-xs font-mono"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <Label htmlFor="withdrawal-sub-date" className="text-xs">
                                            Fecha Suscripción *
                                        </Label>
                                        <Input
                                            id="withdrawal-sub-date"
                                            value={data.subscription_date_text}
                                            disabled={isLocked}
                                            onChange={(e) =>
                                                updateField('subscription_date_text', e.target.value)
                                            }
                                            className="h-8 text-xs"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-1">
                                    <Label htmlFor="withdrawal-client" className="text-xs">
                                        Cliente(s) *
                                    </Label>
                                    <Input
                                        id="withdrawal-client"
                                        value={data.client_name}
                                        disabled={isLocked}
                                        onChange={(e) => updateField('client_name', e.target.value)}
                                        className="h-8 text-xs"
                                    />
                                </div>

                                <div className="space-y-1">
                                    <Label htmlFor="withdrawal-ref" className="text-xs">
                                        Contrato de Referencia *
                                    </Label>
                                    <Input
                                        id="withdrawal-ref"
                                        value={data.contract_reference}
                                        disabled={isLocked}
                                        onChange={(e) =>
                                            updateField('contract_reference', e.target.value)
                                        }
                                        className="h-8 text-xs"
                                    />
                                </div>

                                {/* Editor dinámico de puntos de cronología */}
                                <div className="border-t border-border pt-3 space-y-2">
                                    <div className="flex items-center justify-between">
                                        <Label className="text-xs font-bold">
                                            Cronología de Contacto ({data.chronology.length}) *
                                        </Label>
                                        {!isLocked && data.chronology.length < 20 && (
                                            <button
                                                type="button"
                                                onClick={handleAddChronologyItem}
                                                className="inline-flex items-center gap-1 rounded-md border border-dashed border-primary/40 bg-primary/5 px-2 py-0.5 text-[11px] font-bold text-primary hover:bg-primary/10 cursor-pointer"
                                            >
                                                <Plus className="size-3" />
                                                <span>Agregar punto</span>
                                            </button>
                                        )}
                                    </div>

                                    <div className="space-y-2.5 max-h-72 overflow-y-auto pr-0.5">
                                        {data.chronology.map((item, idx) => (
                                            <div
                                                key={idx}
                                                className="rounded-lg border border-border bg-muted/30 p-2.5 space-y-1.5"
                                            >
                                                <div className="flex items-center gap-1.5">
                                                    <Input
                                                        value={item.label}
                                                        disabled={isLocked}
                                                        onChange={(e) =>
                                                            handleUpdateChronologyItem(
                                                                idx,
                                                                'label',
                                                                e.target.value
                                                            )
                                                        }
                                                        placeholder="Ej. 21/09/2026 o Vencimiento de Plazo"
                                                        className="h-7 text-xs font-semibold bg-background"
                                                    />
                                                    {!isLocked && data.chronology.length > 1 && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleRemoveChronologyItem(idx)
                                                            }
                                                            className="p-1 rounded text-muted-foreground hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                                                            title="Quitar punto"
                                                        >
                                                            <Trash2 className="size-3.5" />
                                                        </button>
                                                    )}
                                                </div>
                                                <textarea
                                                    rows={2}
                                                    value={item.text}
                                                    disabled={isLocked}
                                                    onChange={(e) =>
                                                        handleUpdateChronologyItem(
                                                            idx,
                                                            'text',
                                                            e.target.value
                                                        )
                                                    }
                                                    placeholder="Detalle del contacto o antecedente..."
                                                    className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-xs leading-snug focus:outline-hidden focus:ring-2 focus:ring-primary/30"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="border-t border-border pt-3 space-y-2">
                                    <div className="space-y-1">
                                        <Label htmlFor="withdrawal-liberation" className="text-xs">
                                            Etapa / Producto Liberado (Punto 4) *
                                        </Label>
                                        <Input
                                            id="withdrawal-liberation"
                                            value={data.liberation_stage}
                                            disabled={isLocked}
                                            onChange={(e) =>
                                                updateField('liberation_stage', e.target.value)
                                            }
                                            placeholder="Ej. PRIMERA PRESENTACIÓN DE PROYECTO..."
                                            className="h-8 text-xs"
                                        />
                                    </div>

                                    <div className="space-y-1">
                                        <Label htmlFor="withdrawal-clause" className="text-xs">
                                            Cláusula Legal Aplicable (Sección III) *
                                        </Label>
                                        <textarea
                                            id="withdrawal-clause"
                                            rows={3}
                                            value={data.legal_clause_text}
                                            disabled={isLocked}
                                            onChange={(e) =>
                                                updateField('legal_clause_text', e.target.value)
                                            }
                                            className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-xs leading-snug focus:outline-hidden focus:ring-2 focus:ring-primary/30"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="border-t border-border pt-3 space-y-2">
                                <Button
                                    type="submit"
                                    disabled={isLocked || processing}
                                    className="w-full bg-primary hover:bg-primary/90 text-white cursor-pointer"
                                >
                                    <Save className="size-4 text-secondary" />
                                    <span>
                                        {processing
                                            ? 'Guardando...'
                                            : act
                                              ? 'Actualizar Acta de Desistimiento'
                                              : 'Guardar Acta de Desistimiento'}
                                    </span>
                                </Button>

                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => window.print()}
                                    className="w-full cursor-pointer"
                                >
                                    <Printer className="size-4 text-primary" />
                                    <span>Imprimir / Guardar PDF</span>
                                </Button>
                            </div>

                            {/* Resolución definitiva (Situación 3): cancelar si no apareció o reactivar si volvió */}
                            {act && !isLocked && (
                                <div className="border-t border-border pt-3 space-y-2">
                                    <p className="text-[11px] text-muted-foreground">
                                        ¿El cliente no volvió a responder tras el desistimiento?
                                    </p>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setCancelOpen(true)}
                                        disabled={statusUpdating}
                                        className="w-full border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100 hover:text-rose-800 cursor-pointer"
                                    >
                                        <Ban className="size-4" />
                                        <span>Cancelar Cotización</span>
                                    </Button>
                                </div>
                            )}

                            {isLocked && isAdmin && (
                                <div className="border-t border-border pt-3 space-y-2">
                                    <p className="text-[11px] text-muted-foreground">
                                        ¿El cliente reapareció? Reactiva la cotización para emitir
                                        el Acta de Entrega.
                                    </p>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={handleReactivateQuote}
                                        disabled={statusUpdating}
                                        className="w-full border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                                    >
                                        <RotateCcw className="size-4" />
                                        <span>
                                            {statusUpdating
                                                ? 'Reactivando...'
                                                : 'Reactivar Cotización'}
                                        </span>
                                    </Button>
                                </div>
                            )}
                        </form>
                    </aside>
                </div>
            </main>

            {!isLocked && (
                <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle>Cancelar Cotización</DialogTitle>
                            <DialogDescription>
                                ¿Confirmas que el cliente no apareció y deseas cancelar la
                                cotización <strong>{quote.code}</strong>? Quedará marcada como{' '}
                                <strong>Anulada</strong> conservando el Acta de Desistimiento y todo
                                su historial.
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter className="gap-2 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                disabled={statusUpdating}
                                onClick={() => setCancelOpen(false)}
                            >
                                Volver
                            </Button>
                            <Button
                                type="button"
                                variant="destructive"
                                disabled={statusUpdating}
                                onClick={handleConfirmCancelQuote}
                            >
                                {statusUpdating ? 'Cancelando...' : 'Sí, Cancelar Cotización'}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}

            {/* Hoja limpia exclusiva para impresión Carta (margin: 0 en @page elimina URL/fecha del navegador y thead/tfoot garantizan márgenes en cada hoja) */}
            <div className="hidden print:block w-full">
                <table className="w-full border-collapse">
                    <thead className="table-header-group">
                        <tr>
                            <td className="h-[1.8cm]" />
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td className="px-[2cm] align-top">{renderDocumentSheet(true)}</td>
                        </tr>
                    </tbody>
                    <tfoot className="table-footer-group">
                        <tr>
                            <td className="h-[1.8cm]" />
                        </tr>
                    </tfoot>
                </table>
            </div>
        </>
    );
}

WithdrawalActPage.layout = {
    breadcrumbs,
};
