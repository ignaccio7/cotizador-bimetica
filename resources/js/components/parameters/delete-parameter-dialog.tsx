import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import type { ParameterItem } from './parameter-dialog';

interface DeleteParameterDialogProps {
    parameter: ParameterItem | null;
    isLastInGroup?: boolean;
    usages?: string[];
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onConfirm: () => void;
}

export function DeleteParameterDialog({
    parameter,
    isLastInGroup = false,
    usages = [],
    open,
    onOpenChange,
    onConfirm,
}: DeleteParameterDialogProps) {
    if (!parameter) return null;

    const isBlocked = isLastInGroup && usages.length > 0;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="text-base font-bold text-foreground">
                        Eliminar Parámetro
                    </DialogTitle>
                    <DialogDescription className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                        ¿Estás seguro de que deseas eliminar el parámetro{' '}
                        <strong className="text-foreground">"{parameter.name}"</strong> perteneciente al grupo{' '}
                        <span className="font-semibold text-primary">{parameter.group_label || parameter.group}</span>?
                        Esta acción no se puede deshacer.
                    </DialogDescription>
                </DialogHeader>

                {isBlocked && (
                    <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-700/70 dark:bg-amber-950/30 dark:text-amber-300 space-y-1.5">
                        <div className="flex items-center gap-1.5 font-semibold">
                            <AlertTriangle className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                            <span>Último parámetro del grupo en uso</span>
                        </div>
                        <p className="leading-relaxed">
                            Este es el último registro de <code className="font-mono font-semibold">{parameter.group}</code> y sigue referenciado en:
                        </p>
                        <ul className="list-disc pl-4 space-y-0.5">
                            {usages.map((usage) => (
                                <li key={usage}>{usage}</li>
                            ))}
                        </ul>
                        <p className="leading-relaxed pt-0.5">
                            Usa <strong>Inactivar grupo</strong> o quita primero esa referencia antes de eliminarlo.
                        </p>
                    </div>
                )}

                <DialogFooter className="gap-2 pt-3 border-t">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onOpenChange(false)}
                    >
                        Cancelar
                    </Button>
                    <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        disabled={isBlocked}
                        onClick={onConfirm}
                    >
                        Eliminar Parámetro
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
