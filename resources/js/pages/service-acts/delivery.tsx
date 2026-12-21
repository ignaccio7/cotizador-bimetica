import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowLeft,
    CheckCircle2,
    FileCheck2,
    Printer,
    Save,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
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
        title: 'Acta de Entrega',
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

export interface DeliveryActData {
    contract_number: string;
    contract_date_text: string;
    service_name: string;
    client_treatment: string;
    client_name: string;
    dimensions_text: string;
    deliverables_text: string;
    city: string;
    signer_name: string;
    signer_ci: string;
    signer_company: string;
    footer_text: string;
}

interface DeliveryActPageProps {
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
        act_data: Partial<DeliveryActData>;
    } | null;
    defaultActDate: string;
    defaultActData: DeliveryActData;
    clientSignersCount: number;
}

export default function DeliveryActPage({
    quote,
    contract,
    contractService,
    act,
    defaultActDate,
    defaultActData,
    clientSignersCount,
}: DeliveryActPageProps) {
    const { flash } = usePage<{ flash?: { success?: string; error?: string } }>().props;
    const isLocked = quote.status === 'cancelled';

    const [actDate, setActDate] = useState<string>(act?.act_date || defaultActDate);
    const [data, setData] = useState<DeliveryActData>({
        ...defaultActData,
        ...(act?.act_data ?? {}),
    });
    const [processing, setProcessing] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const updateField = <K extends keyof DeliveryActData>(key: K, value: DeliveryActData[K]) => {
        setData((prev) => ({ ...prev, [key]: value }));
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
                type: 'delivery',
            }),
            {
                act_date: actDate,
                act_data: {
                    contract_number: data.contract_number,
                    contract_date_text: data.contract_date_text,
                    service_name: data.service_name,
                    client_treatment: data.client_treatment,
                    client_name: data.client_name,
                    dimensions_text: data.dimensions_text,
                    deliverables_text: data.deliverables_text,
                    city: data.city,
                    signer_name: data.signer_name,
                    signer_ci: data.signer_ci,
                    signer_company: data.signer_company,
                    footer_text: data.footer_text,
                },
            },
            {
                preserveScroll: true,
                onError: (backendErrors) => setErrors(backendErrors),
                onFinish: () => setProcessing(false),
            }
        );
    };

    const signersArray = Array.from({ length: Math.max(1, clientSignersCount) });

    // Documento limpio compartido entre vista previa en pantalla e impresión Carta
    const renderDocumentSheet = (isPrint: boolean) => (
        <article
            className={
                isPrint
                    ? 'bg-white text-black font-sans text-[11pt] leading-[1.6] min-h-[23.5cm] flex flex-col justify-between'
                    : 'bg-white text-slate-950 font-sans text-[13.5px] leading-[1.65] px-8 sm:px-14 py-10 sm:py-12 min-h-[820px] flex flex-col justify-between'
            }
        >
            <div className="space-y-6">
                {/* Título centrado con sutil acento corporativo */}
                <header className="text-center pt-1 pb-2 space-y-2">
                    <h2 className="text-xl font-extrabold uppercase tracking-wider text-[#002845]">
                        ACTA DE ENTREGA
                    </h2>
                    <div className="mx-auto h-0.5 w-24 bg-[#fbad03] [print-color-adjust:exact] [-webkit-print-color-adjust:exact]" />
                </header>

                {/* Párrafo principal */}
                <p className="text-justify">
                    En virtud del contrato privado{' '}
                    <strong className="font-bold">N° {data.contract_number || '___/____'}</strong>,
                    celebrado en fecha{' '}
                    <strong className="font-bold">{data.contract_date_text || '___'}</strong>, y en
                    cumplimiento de lo dispuesto en la Cláusula 18.1 y 18.2, que establece:{' '}
                    <em className="italic">
                        “Entregar el producto final del servicio descrito y el Acta de entrega a la
                        conclusión del mismo”
                    </em>
                    ; la empresa DISEÑO Y CONSTRUCCIÓN BIMETICA S.R.L. procede a realizar la entrega
                    del/los servicio(s) solicitado(s):{' '}
                    <strong className="font-bold">{data.service_name || 'SERVICIO'}</strong>{' '}
                    {data.client_treatment || 'al señor(a)'}{' '}
                    <strong className="font-bold">{data.client_name || 'CLIENTE'}</strong>
                    {data.dimensions_text.trim() !== '' ? (
                        <>
                            , correspondiente a{' '}
                            <strong className="font-bold">{data.dimensions_text}</strong>
                        </>
                    ) : null}
                    , en los términos y condiciones previamente acordados. Se adjunta a la presente
                    entrega la siguiente documentación:
                </p>

                {/* Documentación entregada */}
                <div className="rounded-md border-l-3 border-[#003e65] bg-slate-50/70 px-4 py-3 text-justify whitespace-pre-line [print-color-adjust:exact] [-webkit-print-color-adjust:exact]">
                    {data.deliverables_text || '—'}
                </div>

                {/* Párrafo de cierre */}
                <p className="text-justify">
                    Por lo que, en muestra de satisfacción, declarando no tener ningún tipo de
                    reclamo, pendiente de servicio o pago, firmamos al pie de la presente acta.
                </p>

                {/* Lugar y fecha */}
                <p className="font-medium">
                    {data.city || 'La Paz'}, {formatSpanishDate(actDate)}.
                </p>

                {/* Firmas (evita cortes a la mitad al imprimir) */}
                <div className="pt-12 space-y-14 break-inside-avoid">
                    {/* Firma de la Empresa */}
                    <div className="flex flex-col items-center text-center text-[12px] leading-snug">
                        <div className="w-72 border-t border-black pt-1.5" />
                        <div className="font-semibold uppercase">{data.signer_name}</div>
                        {data.signer_ci && <div>C.I. Nro. {data.signer_ci}</div>}
                        <div className="uppercase">{data.signer_company}</div>
                        <div className="font-bold uppercase tracking-wide text-[#002845]">
                            EMPRESA
                        </div>
                    </div>

                    {/* Firma(s) del Cliente */}
                    <div
                        className={
                            signersArray.length > 1
                                ? 'grid grid-cols-2 gap-x-10 gap-y-12 pt-4'
                                : 'flex flex-col items-center pt-4'
                        }
                    >
                        {signersArray.map((_, idx) => (
                            <div
                                key={idx}
                                className="flex flex-col items-center text-center text-[12px] leading-relaxed"
                            >
                                <div className="w-72 border-t border-black pt-2" />
                                <div className="w-72 flex items-end gap-1.5 text-left">
                                    <span className="shrink-0">NOMBRE:</span>
                                    <span className="flex-1 border-b border-black h-4" />
                                </div>
                                <div className="w-60 flex items-end gap-1.5 text-left mt-1">
                                    <span className="shrink-0">C.I.</span>
                                    <span className="flex-1 border-b border-black h-4" />
                                </div>
                                <div className="font-bold uppercase tracking-wide text-[#002845] mt-1">
                                    {signersArray.length > 1 ? `CLIENTE ${idx + 1}` : 'CLIENTE'}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Pie de página corporativo en azul cursiva */}
            {data.footer_text && (
                <footer className="mt-10 border-t border-slate-200 pt-3 text-center text-[11px] italic text-[#003e65]">
                    {data.footer_text}
                </footer>
            )}
        </article>
    );

    return (
        <>
            <Head title={`Acta de Entrega — ${contractService.service_name} | BIMETICA`} />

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
                            <FileCheck2 className="size-4 text-emerald-600" />
                            <h1 className="text-sm font-bold text-foreground">
                                Acta de Entrega — {contractService.service_name}
                            </h1>
                            {act && (
                                <span className="inline-flex items-center rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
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

                    <div className="flex items-center gap-2">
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

                    {/* Columna Derecha: Panel de Datos Editables y Guardado (4 cols) */}
                    <aside className="order-1 lg:order-2 lg:col-span-4 lg:sticky top-6">
                        <form
                            onSubmit={handleSave}
                            className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4"
                        >
                            <div>
                                <h2 className="text-sm font-bold text-foreground">
                                    Datos del Acta de Entrega
                                </h2>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    Prellenados del Contrato N° {contract.contract_number}. Puedes
                                    ajustar cualquier dato antes de guardar o imprimir.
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
                                        <Label htmlFor="delivery-act-date" className="text-xs">
                                            Fecha del Acta *
                                        </Label>
                                        <Input
                                            id="delivery-act-date"
                                            type="date"
                                            value={actDate}
                                            disabled={isLocked}
                                            onChange={(e) => setActDate(e.target.value)}
                                            className="h-8 text-xs"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <Label htmlFor="delivery-city" className="text-xs">
                                            Ciudad *
                                        </Label>
                                        <Input
                                            id="delivery-city"
                                            value={data.city}
                                            disabled={isLocked}
                                            onChange={(e) => updateField('city', e.target.value)}
                                            className="h-8 text-xs"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-1">
                                        <Label htmlFor="delivery-contract-num" className="text-xs">
                                            N° Contrato *
                                        </Label>
                                        <Input
                                            id="delivery-contract-num"
                                            value={data.contract_number}
                                            disabled={isLocked}
                                            onChange={(e) =>
                                                updateField('contract_number', e.target.value)
                                            }
                                            className="h-8 text-xs font-mono"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <Label htmlFor="delivery-contract-date" className="text-xs">
                                            Fecha Contrato *
                                        </Label>
                                        <Input
                                            id="delivery-contract-date"
                                            value={data.contract_date_text}
                                            disabled={isLocked}
                                            onChange={(e) =>
                                                updateField('contract_date_text', e.target.value)
                                            }
                                            placeholder="27 de octubre de 2026"
                                            className="h-8 text-xs"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-1">
                                    <Label htmlFor="delivery-service-name" className="text-xs">
                                        Servicio Entregado *
                                    </Label>
                                    <Input
                                        id="delivery-service-name"
                                        value={data.service_name}
                                        disabled={isLocked}
                                        onChange={(e) =>
                                            updateField('service_name', e.target.value)
                                        }
                                        className="h-8 text-xs"
                                    />
                                </div>

                                <div className="space-y-1">
                                    <Label htmlFor="delivery-dimensions" className="text-xs">
                                        Dimensiones / Cantidad (m², pozos, etc.)
                                    </Label>
                                    <Input
                                        id="delivery-dimensions"
                                        value={data.dimensions_text}
                                        disabled={isLocked}
                                        onChange={(e) =>
                                            updateField('dimensions_text', e.target.value)
                                        }
                                        placeholder="Ej. 418.14 M2 o 6 POZOS"
                                        className="h-8 text-xs"
                                    />
                                </div>

                                <div className="grid grid-cols-3 gap-2">
                                    <div className="space-y-1 col-span-1">
                                        <Label htmlFor="delivery-treatment" className="text-xs">
                                            Tratamiento
                                        </Label>
                                        <Input
                                            id="delivery-treatment"
                                            value={data.client_treatment}
                                            disabled={isLocked}
                                            onChange={(e) =>
                                                updateField('client_treatment', e.target.value)
                                            }
                                            placeholder="a la señora"
                                            className="h-8 text-xs"
                                        />
                                    </div>
                                    <div className="space-y-1 col-span-2">
                                        <Label htmlFor="delivery-client-name" className="text-xs">
                                            Cliente(s) *
                                        </Label>
                                        <Input
                                            id="delivery-client-name"
                                            value={data.client_name}
                                            disabled={isLocked}
                                            onChange={(e) =>
                                                updateField('client_name', e.target.value)
                                            }
                                            className="h-8 text-xs"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-1">
                                    <Label htmlFor="delivery-deliverables" className="text-xs">
                                        Documentación adjunta / Entregables *
                                    </Label>
                                    <textarea
                                        id="delivery-deliverables"
                                        rows={5}
                                        value={data.deliverables_text}
                                        disabled={isLocked}
                                        onChange={(e) =>
                                            updateField('deliverables_text', e.target.value)
                                        }
                                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs leading-relaxed focus:outline-hidden focus:ring-2 focus:ring-primary/30"
                                    />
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
                                              ? 'Actualizar Acta de Entrega'
                                              : 'Guardar Acta de Entrega'}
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
                        </form>
                    </aside>
                </div>
            </main>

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
                            <td className="px-[2.2cm] align-top">{renderDocumentSheet(true)}</td>
                        </tr>
                    </tbody>
                    <tfoot className="table-footer-group">
                        <tr>
                            <td className="h-[1.6cm]" />
                        </tr>
                    </tfoot>
                </table>
            </div>
        </>
    );
}

DeliveryActPage.layout = {
    breadcrumbs,
};
