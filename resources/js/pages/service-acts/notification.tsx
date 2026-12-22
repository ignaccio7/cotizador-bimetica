import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowLeft,
    BellRing,
    CheckCircle2,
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
        title: 'Notificación de Resolución',
        href: quotesRoute.index(),
    },
];

const SPANISH_MONTHS = [
    'Enero',
    'Febrero',
    'Marzo',
    'Abril',
    'Mayo',
    'Junio',
    'Julio',
    'Agosto',
    'Septiembre',
    'Octubre',
    'Noviembre',
    'Diciembre',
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

export interface NotificationActData {
    city: string;
    client_treatment: string;
    client_name: string;
    contract_number: string;
    contract_date_text: string;
    service_name: string;
    followup_detail: string;
    company_name: string;
    deadline_text: string;
    office_address: string;
    presentation_stage: string;
    signer_name: string;
    signer_ci: string;
    signer_company: string;
}

interface NotificationActPageProps {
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
        act_data: Partial<NotificationActData>;
    } | null;
    defaultActDate: string;
    defaultActData: NotificationActData;
}

export default function NotificationActPage({
    quote,
    contract,
    contractService,
    act,
    defaultActDate,
    defaultActData,
}: NotificationActPageProps) {
    const { flash } = usePage<{ flash?: { success?: string; error?: string } }>().props;
    const isLocked = quote.status === 'cancelled';

    const [actDate, setActDate] = useState<string>(act?.act_date || defaultActDate);
    const [data, setData] = useState<NotificationActData>({
        ...defaultActData,
        ...(act?.act_data ?? {}),
    });
    const [processing, setProcessing] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const updateField = <K extends keyof NotificationActData>(
        key: K,
        value: NotificationActData[K]
    ) => {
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
                type: 'notification',
            }),
            {
                act_date: actDate,
                act_data: {
                    city: data.city,
                    client_treatment: data.client_treatment,
                    client_name: data.client_name,
                    contract_number: data.contract_number,
                    contract_date_text: data.contract_date_text,
                    service_name: data.service_name,
                    followup_detail: data.followup_detail,
                    company_name: data.company_name,
                    deadline_text: data.deadline_text,
                    office_address: data.office_address,
                    presentation_stage: data.presentation_stage,
                    signer_name: data.signer_name,
                    signer_ci: data.signer_ci,
                    signer_company: data.signer_company,
                },
            },
            {
                preserveScroll: true,
                onError: (backendErrors) => setErrors(backendErrors),
                onFinish: () => setProcessing(false),
            }
        );
    };

    const trimmedFollowup = data.followup_detail.trim();

    const renderDocumentSheet = (isPrint: boolean) => (
        <article
            className={
                isPrint
                    ? 'bg-white text-black font-sans text-[10.5pt] leading-[1.48] space-y-3.5'
                    : 'bg-white text-slate-950 font-sans text-[13px] leading-[1.55] px-8 sm:px-14 py-10 sm:py-12 space-y-4'
            }
        >
            {/* Lugar y Fecha alineados a la derecha */}
            <div className="text-right font-medium">
                {data.city || 'La Paz'}, {formatSpanishDate(actDate)}
            </div>

            {/* Destinatario */}
            <div className="leading-snug pt-1">
                <div className="font-bold">{data.client_treatment || 'Señor Cliente'}</div>
                <div>{data.client_name || '—'}</div>
                <div className="font-semibold">PRESENTE. -</div>
            </div>

            {/* Referencia alineada a la derecha */}
            <div className="text-right pt-1">
                <strong className="font-bold">Ref.:</strong> Notificación de Resolución de Contrato
            </div>

            {/* Saludo */}
            <p className="text-justify">
                De mi mayor consideración, mediante la presente me dirijo a usted con el debido
                respeto que se merece.
            </p>

            {/* Antecedente + seguimiento editable */}
            <p className="text-justify">
                Como antecedente se tiene que su persona firmó el Contrato{' '}
                <span>Privado N°{data.contract_number || '___/____'}</span> de fecha{' '}
                <span>{data.contract_date_text || '___'}</span>, por Prestación de Servicios,
                específicamente de un servicio de{' '}
                <span>{data.service_name || 'diseño arquitectónico'}</span>, haciendo el seguimiento
                correspondiente en{' '}
                <span>
                    {trimmedFollowup ||
                        '[detalle de fechas y seguimiento de contacto con el cliente]'}
                </span>
                {trimmedFollowup && !/[.!?]$/.test(trimmedFollowup) ? '.' : ''}
            </p>

            {/* Causal legal */}
            <p className="text-justify">
                Ahora bien, en esta ocasión se le hace conocer que su persona abandonó el proyecto
                solicitado, incurriendo en una causal de RESOLUCIÓN DE CONTRATO, para dicho extremo
                me amparo al tenor de la cláusula Décima Sexta, numeral 16.2.2. mismo que señalo
                textualmente a continuación:
            </p>

            {/* Cita cursiva */}
            <p className="text-justify italic">
                “Décima Sexta, en su numeral 17.2.2. Resolución a requerimiento de la EMPRESA por
                causales atribuibles al CLIENTE.”
            </p>

            {/* Numeral 17.2.1 */}
            <div className="space-y-1 break-inside-avoid">
                <p className="font-bold">
                    17.2.1. Resolución a requerimiento del CLIENTE, por causales atribuibles a la
                    EMPRESA
                </p>
                <div className="space-y-0.5 pl-1">
                    <div className="flex gap-4">
                        <span className="font-bold shrink-0 w-4">a.</span>
                        <span>Por incumplimiento de la CLÁUSULA DÉCIMA.</span>
                    </div>
                    <div className="flex gap-4">
                        <span className="font-bold shrink-0 w-4">b.</span>
                        <span>
                            Por disolución de la <strong className="font-bold">EMPRESA</strong>.
                        </span>
                    </div>
                    <div className="flex gap-4">
                        <span className="font-bold shrink-0 w-4">c.</span>
                        <span>Por causales de imposibilidad sobreviniente.</span>
                    </div>
                </div>
            </div>

            {/* Numeral 17.2.2 */}
            <div className="space-y-1 break-inside-avoid">
                <p className="font-bold">
                    17.2.2. Resolución a requerimiento de la EMPRESA por causas atribuibles al
                    CLIENTE
                </p>
                <div className="space-y-0.5 pl-1">
                    <div className="flex gap-4">
                        <span className="font-bold shrink-0 w-4">a.</span>
                        <span className="text-justify">
                            Por{' '}
                            <strong className="font-bold">
                                abandono o desistimiento unilateral
                            </strong>{' '}
                            del servicio (s), sea de forma expresa o tácita, por el lapso de
                            cuarenta y ocho <strong className="font-bold">(48)</strong> horas, en
                            cualquier etapa.
                        </span>
                    </div>
                    <div className="flex gap-4">
                        <span className="font-bold shrink-0 w-4">b.</span>
                        <span>Por incumplimiento de la CLÁUSULA NOVENA.</span>
                    </div>
                    <div className="flex gap-4">
                        <span className="font-bold shrink-0 w-4">c.</span>
                        <span>Por causal de imposibilidad sobreviniente.</span>
                    </div>
                </div>
            </div>

            {/* Plazo y apersonamiento */}
            <p className="text-justify">
                En ese entendido, la empresa {data.company_name || 'DISEÑO Y CONSTRUCCIÓN BIMETICA SRL.'}{' '}
                le otorga un plazo no mayor a {data.deadline_text || '3 días hábiles'} a efectos de
                que se apersone a oficinas de BIMETICA, ubicado en la zona{' '}
                <em className="italic">
                    {data.office_address ||
                        'Central, Av. 16 de Julio Nro. 1479, Edificio San Pablo – Piso 5 – Oficina Nro. 506'}
                </em>
                , para concretar la fecha de su{' '}
                {data.presentation_stage || 'PRIMERA PRESENTACIÓN DE PROYECTO'}.
            </p>

            {/* Efectos de omisión */}
            <p className="text-justify">
                En caso de omitir la presente notificación se procederá con la Resolución de
                Contrato ARCHIVANDO SU FILE y como efectos de ello, su persona No podrá pedir
                Devolución de dinero bajo ninguna circunstancia.
            </p>

            {/* Despedida */}
            <p className="text-justify">Sin otro particular, reciba un cordial saludo.</p>

            {/* Firma de la Empresa */}
            <div className="pt-14 break-inside-avoid">
                <div className="flex flex-col items-center text-center text-[11.5px] leading-snug">
                    <div className="w-72 border-t border-black pt-1.5" />
                    <div className="font-semibold uppercase">{data.signer_name}</div>
                    {data.signer_ci && <div>C.I. Nro. {data.signer_ci}</div>}
                    <div className="uppercase">{data.signer_company}</div>
                    <div className="font-bold uppercase tracking-wide">LA EMPRESA</div>
                </div>
            </div>
        </article>
    );

    return (
        <>
            <Head
                title={`Notificación de Resolución — ${contractService.service_name} | BIMETICA`}
            />

            {/* Vista Interactiva (oculta al imprimir) */}
            <main className="w-full max-w-[1440px] flex-1 p-4 md:p-6 print:hidden space-y-4">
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
                            <BellRing className="size-4 text-sky-600" />
                            <h1 className="text-sm font-bold text-foreground">
                                Notificación de Resolución — {contractService.service_name}
                            </h1>
                            {act && (
                                <span className="inline-flex items-center rounded-full border border-sky-300 bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-800">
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
                    {/* Columna Izquierda: Vista Previa Real de la Carta (8 cols) */}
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
                                    Datos de la Notificación
                                </h2>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    Prellenados del Contrato N° {contract.contract_number}. Ingresa
                                    el seguimiento de fechas y ajusta cualquier dato necesario.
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

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <Label className="text-xs font-semibold">Ciudad</Label>
                                    <Input
                                        value={data.city}
                                        onChange={(e) => updateField('city', e.target.value)}
                                        disabled={isLocked}
                                        className="h-8 text-xs"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs font-semibold">
                                        Fecha de Notificación
                                    </Label>
                                    <Input
                                        type="date"
                                        value={actDate}
                                        onChange={(e) => setActDate(e.target.value)}
                                        disabled={isLocked}
                                        className="h-8 text-xs"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <Label className="text-xs font-semibold">Tratamiento</Label>
                                    <Input
                                        value={data.client_treatment}
                                        onChange={(e) =>
                                            updateField('client_treatment', e.target.value)
                                        }
                                        disabled={isLocked}
                                        placeholder="Señor Cliente"
                                        className="h-8 text-xs"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs font-semibold">N° de Contrato</Label>
                                    <Input
                                        value={data.contract_number}
                                        onChange={(e) =>
                                            updateField('contract_number', e.target.value)
                                        }
                                        disabled={isLocked}
                                        className="h-8 text-xs font-mono"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">Cliente(s)</Label>
                                <Input
                                    value={data.client_name}
                                    onChange={(e) => updateField('client_name', e.target.value)}
                                    disabled={isLocked}
                                    className="h-8 text-xs"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <Label className="text-xs font-semibold">
                                        Fecha del Contrato
                                    </Label>
                                    <Input
                                        value={data.contract_date_text}
                                        onChange={(e) =>
                                            updateField('contract_date_text', e.target.value)
                                        }
                                        disabled={isLocked}
                                        placeholder="21 de Agosto de 2026"
                                        className="h-8 text-xs"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs font-semibold">Servicio</Label>
                                    <Input
                                        value={data.service_name}
                                        onChange={(e) => updateField('service_name', e.target.value)}
                                        disabled={isLocked}
                                        placeholder="diseño arquitectónico"
                                        className="h-8 text-xs"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">
                                    Seguimiento y fechas de contacto{' '}
                                    <span className="text-rose-500">*</span>
                                </Label>
                                <textarea
                                    rows={5}
                                    value={data.followup_detail}
                                    onChange={(e) => updateField('followup_detail', e.target.value)}
                                    disabled={isLocked}
                                    placeholder="fechas 4/09/2026 quedando a confirmar, 23/09/2026 sin respuesta, 24/09/2026 Sin respuesta..."
                                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60"
                                    required
                                />
                                <p className="text-[11px] text-muted-foreground">
                                    Se inserta automáticamente después de{' '}
                                    <em>“haciendo el seguimiento correspondiente en ...”</em>.
                                </p>
                            </div>

                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">
                                    Etapa de presentación
                                </Label>
                                <Input
                                    value={data.presentation_stage}
                                    onChange={(e) =>
                                        updateField('presentation_stage', e.target.value)
                                    }
                                    disabled={isLocked}
                                    className="h-8 text-xs"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <Label className="text-xs font-semibold">Plazo otorgado</Label>
                                    <Input
                                        value={data.deadline_text}
                                        onChange={(e) =>
                                            updateField('deadline_text', e.target.value)
                                        }
                                        disabled={isLocked}
                                        className="h-8 text-xs"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs font-semibold">
                                        C.I. Representante
                                    </Label>
                                    <Input
                                        value={data.signer_ci}
                                        onChange={(e) => updateField('signer_ci', e.target.value)}
                                        disabled={isLocked}
                                        className="h-8 text-xs font-mono"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">
                                    Dirección de Oficina
                                </Label>
                                <Input
                                    value={data.office_address}
                                    onChange={(e) => updateField('office_address', e.target.value)}
                                    disabled={isLocked}
                                    className="h-8 text-xs"
                                />
                            </div>

                            <div className="space-y-2 pt-2 border-t border-border">
                                <Button
                                    type="submit"
                                    disabled={isLocked || processing}
                                    className="w-full bg-[#003e65] hover:bg-[#002d4a] text-white font-semibold cursor-pointer"
                                >
                                    <Save className="size-4" />
                                    <span>
                                        {processing
                                            ? 'Guardando...'
                                            : act
                                              ? 'Actualizar Notificación'
                                              : 'Guardar Notificación'}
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

NotificationActPage.layout = {
    breadcrumbs,
};
