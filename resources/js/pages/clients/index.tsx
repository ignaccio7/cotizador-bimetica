import { Head, Link, router, usePage } from '@inertiajs/react';
import { Contact, Eye, Plus, Search, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import clientsRoute from '@/routes/clients';
import quotesRoute from '@/routes/quotes';
import type { Auth, BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Clientes',
        href: clientsRoute.index(),
    },
];

interface ClientListItem {
    id: number;
    code: string;
    full_name: string;
    ci: string | null;
    phone: string | null;
    address: string | null;
    quotes_count: number;
    created_at: string;
}

interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface PaginatedClients {
    data: ClientListItem[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links: PaginationLink[];
}

interface Props {
    clients: PaginatedClients;
    filters?: {
        search?: string;
    };
}

export default function ClientsIndex({ clients, filters }: Props) {
    const { auth } = usePage<{ auth: Auth }>().props;
    const isAdmin = auth?.user?.role === 'admin';
    const [searchTerm, setSearchTerm] = useState(filters?.search || '');

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            clientsRoute.index.url(),
            { search: searchTerm.trim() || undefined },
            { preserveState: true, replace: true }
        );
    };

    const handleClearSearch = () => {
        setSearchTerm('');
        router.get(clientsRoute.index.url(), {}, { preserveState: true, replace: true });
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
            <Head title="Clientes — Bimetica" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Cabecera Principal */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="flex items-center gap-2.5">
                            <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
                                <Contact className="size-5 text-secondary" />
                            </div>
                            <h1 className="text-xl font-bold tracking-tight text-foreground">
                                Clientes
                            </h1>
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {isAdmin
                                ? 'Directorio completo de clientes y copropietarios registrados.'
                                : 'Clientes y copropietarios vinculados a tus cotizaciones.'}
                        </p>
                    </div>

                    <Button asChild className="bg-primary hover:bg-primary/90 text-white shadow-sm">
                        <Link href={quotesRoute.create()}>
                            <Plus className="size-4 text-secondary" />
                            <span>Nueva Cotización</span>
                        </Link>
                    </Button>
                </div>

                {/* Buscador */}
                <form onSubmit={handleSearch} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <div className="relative flex-1 max-w-md">
                        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Buscar por nombre, C.I., celular o código..."
                            className="pl-9 pr-9"
                        />
                        {searchTerm && (
                            <button
                                type="button"
                                onClick={handleClearSearch}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                                title="Limpiar búsqueda"
                            >
                                <X className="size-4" />
                            </button>
                        )}
                    </div>
                    <Button type="submit" variant="secondary" className="shrink-0">
                        Buscar
                    </Button>
                    {filters?.search && (
                        <Button type="button" variant="ghost" onClick={handleClearSearch}>
                            Limpiar
                        </Button>
                    )}
                </form>

                {/* Tabla de Clientes */}
                <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-border bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
                                <tr>
                                    <th className="px-4 py-3 font-semibold">Código</th>
                                    <th className="px-4 py-3 font-semibold">Nombre Completo</th>
                                    <th className="px-4 py-3 font-semibold">C.I.</th>
                                    <th className="px-4 py-3 font-semibold">Celular / Teléfono</th>
                                    <th className="px-4 py-3 font-semibold text-center">Cotizaciones</th>
                                    <th className="px-4 py-3 font-semibold">Registro</th>
                                    <th className="px-4 py-3 font-semibold text-right">Acciones</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {clients.data.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={7}
                                            className="px-4 py-10 text-center text-sm text-muted-foreground"
                                        >
                                            {filters?.search
                                                ? 'No se encontraron clientes que coincidan con tu búsqueda.'
                                                : 'Aún no hay clientes registrados.'}
                                        </td>
                                    </tr>
                                ) : (
                                    clients.data.map((client) => (
                                        <tr
                                            key={client.id}
                                            className="hover:bg-muted/30 transition-colors"
                                        >
                                            <td className="px-4 py-3 font-mono text-xs font-bold text-primary whitespace-nowrap">
                                                {client.code}
                                            </td>
                                            <td className="px-4 py-3 font-semibold text-foreground">
                                                <div>{client.full_name}</div>
                                                {client.address && (
                                                    <div className="text-xs font-normal text-muted-foreground truncate max-w-xs">
                                                        {client.address}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 font-mono text-xs text-foreground whitespace-nowrap">
                                                {client.ci || (
                                                    <span className="font-sans text-muted-foreground">—</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 font-mono text-xs text-foreground whitespace-nowrap">
                                                {client.phone || (
                                                    <span className="font-sans text-muted-foreground">—</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-center whitespace-nowrap">
                                                <span className="inline-flex items-center rounded-full border border-[#2684a8]/30 bg-[#2684a8]/10 px-2.5 py-0.5 text-xs font-semibold text-[#2684a8]">
                                                    {client.quotes_count}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                                                {formatDate(client.created_at)}
                                            </td>
                                            <td className="px-4 py-3 text-right whitespace-nowrap">
                                                <Button asChild size="sm" variant="outline">
                                                    <Link href={clientsRoute.show({ client: client.id })}>
                                                        <Eye className="size-3.5" />
                                                        <span>Ver historial</span>
                                                    </Link>
                                                </Button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Paginación */}
                    {clients.last_page > 1 && (
                        <div className="flex flex-col gap-3 border-t border-border bg-muted/20 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                            <p className="text-xs text-muted-foreground">
                                Mostrando {clients.from ?? 0} a {clients.to ?? 0} de {clients.total} clientes
                            </p>
                            <div className="flex flex-wrap items-center gap-1">
                                {clients.links.map((link, idx) => (
                                    <Button
                                        key={idx}
                                        size="sm"
                                        variant={link.active ? 'default' : 'outline'}
                                        disabled={!link.url}
                                        onClick={() => {
                                            if (link.url) {
                                                router.get(link.url, {}, { preserveState: true });
                                            }
                                        }}
                                        className="h-8 px-2.5 text-xs"
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}

ClientsIndex.layout = {
    breadcrumbs,
};
