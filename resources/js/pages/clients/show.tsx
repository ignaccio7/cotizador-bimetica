import { Form, Head, Link, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowLeft,
    CheckCircle2,
    Contact,
    Eye,
    FileSpreadsheet,
    Plus,
    Save,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import clientsRoute from '@/routes/clients';
import quotesRoute from '@/routes/quotes';
import type { Auth, BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Clientes',
        href: clientsRoute.index(),
    },
    {
        title: 'Historial del Cliente',
        href: clientsRoute.index(),
    },
];

interface ClientProfile {
    id: number;
    code: string;
    full_name: string;
    ci: string | null;
    phone: string | null;
    address: string | null;
    created_at: string;
}

interface ClientQuoteHistoryItem {
    id: number;
    code: string;
    status: 'draft' | 'formalized' | 'designated' | 'signed' | 'cancelled';
    total_amount: string | number;
    created_at: string;
    position: number;
    seller: { id: number; name: string } | null;
    services: string[];
    co_owners: Array<{ id: number; full_name: string }>;
    initial_forms_count: number;
    designations_count: number;
    contracts_count: number;
}

interface Props {
    client: ClientProfile;
    quotes: ClientQuoteHistoryItem[];
}

const STATUS_LABELS: Record<ClientQuoteHistoryItem['status'], { label: string; badgeClass: string }> = {
    draft: {
        label: 'Cotización',
        badgeClass: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
    },
    formalized: {
        label: 'Formalizado',
        badgeClass: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800',
    },
    designated: {
        label: 'Designado',
        badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800',
    },
    signed: {
        label: 'Firmado',
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
    },
    cancelled: {
        label: 'Anulado',
        badgeClass: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
    },
};

export default function ClientShow({ client, quotes }: Props) {
    const { auth, flash } = usePage<{
        auth: Auth;
        flash?: { success?: string; error?: string };
    }>().props;
    const isAdmin = auth?.user?.role === 'admin';

    const formatCurrency = (amount: number | string) => {
        const num = typeof amount === 'string' ? parseFloat(amount) : amount;
        if (isNaN(num)) return 'Bs. 0,00';
        return `Bs. ${num.toLocaleString('es-BO', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;
    };

    const formatDate = (dateStr: string) => {
        try {
            return new Intl.DateTimeFormat('es-BO', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
            }).format(new Date(dateStr));
        } catch {
            return dateStr;
        }
    };

    return (
        <>
            <Head title={`${client.full_name} — Clientes | Bimetica`} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Cabecera */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                        <Link
                            href={clientsRoute.index()}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                        >
                            <ArrowLeft className="size-3.5" />
                            <span>Volver a Clientes</span>
                        </Link>
                        <div className="flex items-center gap-2.5 flex-wrap">
                            <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
                                <Contact className="size-5 text-secondary" />
                            </div>
                            <h1 className="text-xl font-bold tracking-tight text-foreground">
                                {client.full_name}
                            </h1>
                            <span className="rounded-md border border-primary/25 bg-primary/10 px-2 py-0.5 font-mono text-xs font-bold text-primary">
                                {client.code}
                            </span>
                        </div>
                    </div>

                    <Button asChild className="bg-primary hover:bg-primary/90 text-white shadow-sm">
                        <Link href={quotesRoute.create({ query: { client_id: client.id } })}>
                            <Plus className="size-4 text-secondary" />
                            <span>Nueva Cotización</span>
                        </Link>
                    </Button>
                </div>

                {/* Mensajes Flash */}
                {flash?.success && (
                    <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                        <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                        <span>{flash.success}</span>
                    </div>
                )}
                {flash?.error && (
                    <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs font-semibold text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300">
                        <AlertCircle className="size-4 shrink-0 text-red-600" />
                        <span>{flash.error}</span>
                    </div>
                )}

                {/* Ficha Editable del Cliente */}
                <section className="rounded-xl border border-border bg-card p-5 shadow-xs">
                    <h2 className="text-sm font-bold text-foreground mb-4">
                        Datos del Cliente
                    </h2>

                    <Form
                        {...clientsRoute.update.form({ client: client.id })}
                        options={{ preserveScroll: true }}
                        className="space-y-4"
                    >
                        {({ errors, processing }) => (
                            <>
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="client-full-name">Nombre completo *</Label>
                                        <Input
                                            id="client-full-name"
                                            name="full_name"
                                            defaultValue={client.full_name}
                                            required
                                        />
                                        {errors.full_name && (
                                            <p className="text-xs text-red-600">{errors.full_name}</p>
                                        )}
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="client-ci">Cédula de Identidad</Label>
                                        <Input
                                            id="client-ci"
                                            name="ci"
                                            defaultValue={client.ci ?? ''}
                                            placeholder="Ej. 10918766 LP"
                                        />
                                        {errors.ci && (
                                            <p className="text-xs text-red-600">{errors.ci}</p>
                                        )}
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="client-phone">Celular / Teléfono</Label>
                                        <Input
                                            id="client-phone"
                                            name="phone"
                                            defaultValue={client.phone ?? ''}
                                            placeholder="Ej. 77123456 o +591..."
                                        />
                                        {errors.phone && (
                                            <p className="text-xs text-red-600">{errors.phone}</p>
                                        )}
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="client-address">
                                            Domicilio personal (según C.I.)
                                        </Label>
                                        <Input
                                            id="client-address"
                                            name="address"
                                            defaultValue={client.address ?? ''}
                                            placeholder="Domicilio registrado en C.I. / Contrato"
                                        />
                                        {errors.address && (
                                            <p className="text-xs text-red-600">{errors.address}</p>
                                        )}
                                    </div>
                                </div>

                                <div className="flex justify-end">
                                    <Button
                                        type="submit"
                                        disabled={processing}
                                        className="bg-primary hover:bg-primary/90 text-white"
                                    >
                                        <Save className="size-4 text-secondary" />
                                        <span>{processing ? 'Guardando...' : 'Guardar cambios'}</span>
                                    </Button>
                                </div>
                            </>
                        )}
                    </Form>
                </section>

                {/* Historial de Cotizaciones */}
                <section className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
                    <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
                        <div className="flex items-center gap-2">
                            <FileSpreadsheet className="size-4 text-[#2684a8]" />
                            <h2 className="text-sm font-bold text-foreground">
                                Historial de Cotizaciones ({quotes.length})
                            </h2>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-border bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
                                <tr>
                                    <th className="px-4 py-3 font-semibold">Cotización</th>
                                    <th className="px-4 py-3 font-semibold">Participación</th>
                                    <th className="px-4 py-3 font-semibold">Servicios</th>
                                    <th className="px-4 py-3 font-semibold">Documentos</th>
                                    <th className="px-4 py-3 font-semibold">Estado</th>
                                    <th className="px-4 py-3 font-semibold text-right">Monto Total</th>
                                    {isAdmin && <th className="px-4 py-3 font-semibold">Vendedor</th>}
                                    <th className="px-4 py-3 font-semibold text-right">Acción</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {quotes.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={isAdmin ? 8 : 7}
                                            className="px-4 py-10 text-center text-sm text-muted-foreground"
                                        >
                                            Este cliente aún no tiene cotizaciones registradas.
                                        </td>
                                    </tr>
                                ) : (
                                    quotes.map((quote) => {
                                        const statusMeta = STATUS_LABELS[quote.status] ?? STATUS_LABELS.draft;
                                        return (
                                            <tr
                                                key={quote.id}
                                                className="hover:bg-muted/30 transition-colors"
                                            >
                                                <td className="px-4 py-3 whitespace-nowrap">
                                                    <div className="font-mono text-xs font-bold text-primary">
                                                        {quote.code}
                                                    </div>
                                                    <div className="text-[11px] text-muted-foreground">
                                                        {formatDate(quote.created_at)}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <span
                                                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                                                            quote.position === 0
                                                                ? 'border-primary/25 bg-primary/10 text-primary'
                                                                : 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                                                        }`}
                                                    >
                                                        {quote.position === 0 ? 'Titular' : 'Copropietario'}
                                                    </span>
                                                    {quote.co_owners.length > 0 && (
                                                        <div className="mt-1 text-[11px] text-muted-foreground">
                                                            Con:{' '}
                                                            {quote.co_owners
                                                                .map((c) => c.full_name)
                                                                .join(', ')}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex flex-wrap gap-1 max-w-xs">
                                                        {quote.services.length > 0 ? (
                                                            quote.services.map((name, idx) => (
                                                                <span
                                                                    key={idx}
                                                                    className="inline-flex rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-foreground"
                                                                >
                                                                    {name}
                                                                </span>
                                                            ))
                                                        ) : (
                                                            <span className="text-xs text-muted-foreground">—</span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                                                    <div>FI: {quote.initial_forms_count}</div>
                                                    <div>Desig.: {quote.designations_count} · Contr.: {quote.contracts_count}</div>
                                                </td>
                                                <td className="px-4 py-3 whitespace-nowrap">
                                                    <span
                                                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.badgeClass}`}
                                                    >
                                                        {statusMeta.label}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono text-xs font-bold text-foreground whitespace-nowrap">
                                                    {formatCurrency(quote.total_amount)}
                                                </td>
                                                {isAdmin && (
                                                    <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                                                        {quote.seller?.name ?? '—'}
                                                    </td>
                                                )}
                                                <td className="px-4 py-3 text-right whitespace-nowrap">
                                                    <Button asChild size="sm" variant="outline">
                                                        <Link href={quotesRoute.show({ quote: quote.id })}>
                                                            <Eye className="size-3.5" />
                                                            <span>Ver cotización</span>
                                                        </Link>
                                                    </Button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </>
    );
}

ClientShow.layout = {
    breadcrumbs,
};
