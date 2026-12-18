import { router } from '@inertiajs/react';
import { Plus, Trash2, Users } from 'lucide-react';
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

export interface ClientAdditionalRecord {
    full_name: string;
    phone?: string | null;
    ci?: string | null;
}

interface QuoteClientsModalProps {
    quoteId: number;
    quoteCode: string;
    client?: {
        full_name: string;
        ci?: string | null;
        phone?: string | null;
        additional_clients?: ClientAdditionalRecord[] | null;
    } | null;
}

interface EditableExtraRow {
    full_name: string;
    ci: string;
    phone: string;
}

/**
 * Modal ligero para gestionar propietario principal y copropietarios de una cotización
 * sin desbloquear servicios, pisos ni montos (útil cuando ya existen Formularios Iniciales).
 */
export function QuoteClientsModal({ quoteId, quoteCode, client }: QuoteClientsModalProps) {
    const [open, setOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [fullName, setFullName] = useState('');
    const [ci, setCi] = useState('');
    const [phone, setPhone] = useState('');
    const [extras, setExtras] = useState<EditableExtraRow[]>([]);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const handleOpen = () => {
        setFullName(client?.full_name ?? '');
        setCi(client?.ci ?? '');
        setPhone(client?.phone ?? '');
        setExtras(
            (client?.additional_clients ?? []).map((item) => ({
                full_name: item.full_name ?? '',
                ci: item.ci ?? '',
                phone: item.phone ?? '',
            }))
        );
        setErrors({});
        setOpen(true);
    };

    const handleAddExtra = () => {
        if (extras.length >= 10) return;
        setExtras((prev) => [...prev, { full_name: '', ci: '', phone: '' }]);
    };

    const handleUpdateExtra = (index: number, field: keyof EditableExtraRow, value: string) => {
        setExtras((prev) =>
            prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
        );
    };

    const handleRemoveExtra = (index: number) => {
        setExtras((prev) => prev.filter((_, idx) => idx !== index));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (saving) return;

        router.patch(
            quotesRoute.clients.update.url({ quote: quoteId }),
            {
                full_name: fullName.trim(),
                ci: ci.trim() || null,
                phone: phone.trim() || null,
                additional_clients: extras.map((row) => ({
                    full_name: row.full_name.trim(),
                    ci: row.ci.trim() || null,
                    phone: row.phone.trim() || null,
                })),
            },
            {
                preserveScroll: true,
                onStart: () => setSaving(true),
                onFinish: () => setSaving(false),
                onError: (errs) => setErrors(errs),
                onSuccess: () => {
                    setErrors({});
                    setOpen(false);
                },
            }
        );
    };

    const totalClients = 1 + (client?.additional_clients?.length ?? 0);

    return (
        <>
            <button
                type="button"
                onClick={handleOpen}
                className="h-9 px-3 rounded-lg border border-border bg-card hover:bg-muted text-foreground font-semibold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                title="Gestionar clientes de esta cotización"
            >
                <Users className="size-3.5 text-primary" />
                <span>Clientes ({totalClients})</span>
            </button>

            <Dialog open={open} onOpenChange={(next) => !saving && setOpen(next)}>
                <DialogContent className="sm:max-w-xl max-h-[85vh] overflow-y-auto">
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <DialogHeader>
                            <DialogTitle>Clientes — {quoteCode}</DialogTitle>
                            <DialogDescription>
                                Actualiza o agrega clientes de esta cotización sin modificar los
                                servicios ni los montos acordados.
                            </DialogDescription>
                        </DialogHeader>

                        <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-3">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-primary">
                                Cliente #1
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="sm:col-span-2 space-y-1">
                                    <Label htmlFor="modal-client-name" className="text-xs">
                                        Nombre completo *
                                    </Label>
                                    <Input
                                        id="modal-client-name"
                                        value={fullName}
                                        onChange={(e) => setFullName(e.target.value)}
                                        placeholder="Nombre del propietario principal"
                                        required
                                    />
                                    {errors.full_name && (
                                        <p className="text-[11px] text-red-600">{errors.full_name}</p>
                                    )}
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="modal-client-ci" className="text-xs">
                                        Carnet de Identidad (C.I.)
                                    </Label>
                                    <Input
                                        id="modal-client-ci"
                                        value={ci}
                                        onChange={(e) => setCi(e.target.value)}
                                        placeholder="Ej. 8376153"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="modal-client-phone" className="text-xs">
                                        Nº Celular / WhatsApp
                                    </Label>
                                    <Input
                                        id="modal-client-phone"
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                        placeholder="Ej. 74914742"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="space-y-2.5">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-foreground">
                                    Clientes Adicionales ({extras.length})
                                </span>
                                {extras.length < 10 && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={handleAddExtra}
                                        className="h-7 text-xs gap-1"
                                    >
                                        <Plus className="size-3.5" />
                                        Agregar cliente
                                    </Button>
                                )}
                            </div>

                            {extras.length === 0 ? (
                                <p className="text-xs text-muted-foreground italic rounded-md border border-dashed border-border p-3 text-center">
                                    No hay clientes adicionales registrados en esta cotización.
                                </p>
                            ) : (
                                extras.map((row, idx) => (
                                    <div
                                        key={idx}
                                        className="rounded-lg border border-dashed border-primary/40 bg-primary/5 p-3 space-y-2.5"
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="text-[11px] font-bold uppercase text-primary">
                                                Cliente #{idx + 2}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveExtra(idx)}
                                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
                                            >
                                                <Trash2 className="size-3.5" />
                                                Quitar
                                            </button>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                            <div className="sm:col-span-2 space-y-1">
                                                <Label className="text-xs">Nombre completo *</Label>
                                                <Input
                                                    value={row.full_name}
                                                    onChange={(e) =>
                                                        handleUpdateExtra(
                                                            idx,
                                                            'full_name',
                                                            e.target.value
                                                        )
                                                    }
                                                    placeholder="Nombre completo del cliente"
                                                    required
                                                />
                                                {errors[`additional_clients.${idx}.full_name`] && (
                                                    <p className="text-[11px] text-red-600">
                                                        {
                                                            errors[
                                                                `additional_clients.${idx}.full_name`
                                                            ]
                                                        }
                                                    </p>
                                                )}
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-xs">C.I.</Label>
                                                <Input
                                                    value={row.ci}
                                                    onChange={(e) =>
                                                        handleUpdateExtra(idx, 'ci', e.target.value)
                                                    }
                                                    placeholder="Ej. 7654321"
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-xs">Celular / WhatsApp</Label>
                                                <Input
                                                    value={row.phone}
                                                    onChange={(e) =>
                                                        handleUpdateExtra(
                                                            idx,
                                                            'phone',
                                                            e.target.value
                                                        )
                                                    }
                                                    placeholder="Ej. 73025032"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        <DialogFooter className="gap-2 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                disabled={saving}
                                onClick={() => setOpen(false)}
                            >
                                Cancelar
                            </Button>
                            <Button type="submit" disabled={saving} className="bg-primary">
                                {saving ? 'Guardando...' : 'Guardar Clientes'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}
