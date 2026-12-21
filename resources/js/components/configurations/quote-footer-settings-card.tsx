import { router } from '@inertiajs/react';
import { Landmark, Plus, QrCode, Save, Trash2, Upload, X } from 'lucide-react';
import { useRef, useState } from 'react';
import InputError from '@/components/input-error';
import { BimeticaPaymentQr } from '@/components/quotes/bimetica-payment-qr';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import quoteFooterRoute from '@/routes/configurations/quote-footer';

export interface QuoteBankAccount {
    bank: string;
    number: string;
}

export interface QuoteFooterConfig {
    bank_holder: string;
    bank_accounts: QuoteBankAccount[];
    qr_title: string;
    qr_subtitle: string;
    qr_image_base64: string | null;
    signature_title: string;
    signature_phone: string;
}

interface QuoteFooterSettingsCardProps {
    initialConfig: QuoteFooterConfig;
}

export function QuoteFooterSettingsCard({ initialConfig }: QuoteFooterSettingsCardProps) {
    const [bankHolder, setBankHolder] = useState(initialConfig.bank_holder);
    const [accounts, setAccounts] = useState<QuoteBankAccount[]>(
        initialConfig.bank_accounts.length > 0
            ? initialConfig.bank_accounts
            : [{ bank: '', number: '' }]
    );

    const [qrTitle, setQrTitle] = useState(initialConfig.qr_title);
    const [qrSubtitle, setQrSubtitle] = useState(initialConfig.qr_subtitle);
    const [qrFile, setQrFile] = useState<File | null>(null);
    const [qrPreview, setQrPreview] = useState<string | null>(initialConfig.qr_image_base64);
    const [removeQr, setRemoveQr] = useState(false);

    const [signatureTitle, setSignatureTitle] = useState(initialConfig.signature_title);
    const [signaturePhone, setSignaturePhone] = useState(initialConfig.signature_phone);

    const [processing, setProcessing] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleAddAccount = () => {
        if (accounts.length >= 10) return;
        setAccounts((prev) => [...prev, { bank: '', number: '' }]);
    };

    const handleUpdateAccount = (index: number, field: keyof QuoteBankAccount, value: string) => {
        setAccounts((prev) =>
            prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
        );
    };

    const handleRemoveAccount = (index: number) => {
        setAccounts((prev) => prev.filter((_, idx) => idx !== index));
    };

    const handleSelectQrFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] ?? null;
        if (!file) return;

        setQrFile(file);
        setRemoveQr(false);

        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === 'string') {
                setQrPreview(reader.result);
            }
        };
        reader.readAsDataURL(file);
    };

    const handleClearQr = () => {
        setQrFile(null);
        setQrPreview(null);
        setRemoveQr(true);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (processing) return;

        const formData = new FormData();
        formData.append('bank_holder', bankHolder);
        accounts.forEach((acc, idx) => {
            formData.append(`bank_accounts[${idx}][bank]`, acc.bank);
            formData.append(`bank_accounts[${idx}][number]`, acc.number);
        });
        formData.append('qr_title', qrTitle);
        formData.append('qr_subtitle', qrSubtitle);
        formData.append('remove_qr_image', removeQr ? '1' : '0');
        if (qrFile) {
            formData.append('qr_image', qrFile);
        }
        formData.append('signature_title', signatureTitle);
        formData.append('signature_phone', signaturePhone);

        setProcessing(true);
        setErrors({});

        router.post(quoteFooterRoute.update.url(), formData, {
            preserveScroll: true,
            onError: (backendErrors) => setErrors(backendErrors),
            onSuccess: () => {
                setQrFile(null);
                setRemoveQr(false);
                if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                }
            },
            onFinish: () => setProcessing(false),
        });
    };

    return (
        <Card className="border-border shadow-xs">
            <CardHeader className="border-b border-border/60 bg-muted/20 pb-4">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                        <Landmark className="size-4 text-primary" />
                        <CardTitle className="text-base font-bold text-foreground">
                            Pie de Cotización (Cuentas Bancarias, QR y Firma)
                        </CardTitle>
                    </div>
                    <Badge
                        variant="outline"
                        className="text-[10px] font-mono tracking-wider border-primary/40 text-primary"
                    >
                        Base64 Privado · Settings
                    </Badge>
                </div>
                <CardDescription className="text-xs text-muted-foreground mt-1">
                    Personaliza las cuentas bancarias habilitadas, la imagen privada del código QR y
                    los datos de firma comercial que aparecen en el pie de todas las cotizaciones.
                </CardDescription>
            </CardHeader>

            <CardContent className="pt-6">
                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* 1. Cuentas Bancarias */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                                1. Cuentas Bancarias Habilitadas
                            </h3>
                            {accounts.length < 10 && (
                                <button
                                    type="button"
                                    onClick={handleAddAccount}
                                    className="inline-flex items-center gap-1 rounded-md border border-dashed border-primary/40 bg-primary/5 px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary/10 cursor-pointer"
                                >
                                    <Plus className="size-3.5" />
                                    <span>Agregar cuenta</span>
                                </button>
                            )}
                        </div>

                        <div className="max-w-md space-y-1.5">
                            <Label htmlFor="footer-bank-holder" className="text-xs">
                                Titular *
                            </Label>
                            <Input
                                id="footer-bank-holder"
                                value={bankHolder}
                                onChange={(e) => setBankHolder(e.target.value)}
                                placeholder="Ej. BIMETICA S.R.L."
                                className="h-9 text-xs"
                            />
                            <InputError message={errors.bank_holder} />
                        </div>

                        <div className="space-y-2">
                            {accounts.map((acc, idx) => (
                                <div
                                    key={idx}
                                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-start rounded-lg border border-border bg-muted/20 p-2.5"
                                >
                                    <div className="sm:col-span-5 space-y-1">
                                        <Label className="text-[11px] text-muted-foreground">
                                            Banco / Moneda *
                                        </Label>
                                        <Input
                                            value={acc.bank}
                                            onChange={(e) =>
                                                handleUpdateAccount(idx, 'bank', e.target.value)
                                            }
                                            placeholder="Ej. Banco Unión (Bs.):"
                                            className="h-8 text-xs bg-background"
                                        />
                                        <InputError message={errors[`bank_accounts.${idx}.bank`]} />
                                    </div>
                                    <div className="sm:col-span-6 space-y-1">
                                        <Label className="text-[11px] text-muted-foreground">
                                            Número y tipo de cuenta *
                                        </Label>
                                        <Input
                                            value={acc.number}
                                            onChange={(e) =>
                                                handleUpdateAccount(idx, 'number', e.target.value)
                                            }
                                            placeholder="Ej. 100000458921 (Cta. Cte.)"
                                            className="h-8 text-xs font-mono bg-background"
                                        />
                                        <InputError
                                            message={errors[`bank_accounts.${idx}.number`]}
                                        />
                                    </div>
                                    <div className="sm:col-span-1 flex sm:justify-end sm:pt-5">
                                        <button
                                            type="button"
                                            onClick={() => handleRemoveAccount(idx)}
                                            className="inline-flex items-center justify-center p-1.5 rounded-md text-muted-foreground hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                            title="Quitar cuenta"
                                        >
                                            <Trash2 className="size-4" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                            {accounts.length === 0 && (
                                <p className="text-xs text-muted-foreground italic">
                                    Sin cuentas bancarias cargadas. Pulsa “Agregar cuenta” para
                                    añadir una.
                                </p>
                            )}
                        </div>
                    </div>

                    {/* 2. Pago QR / Transferencia */}
                    <div className="border-t border-border pt-5 space-y-3">
                        <div className="flex items-center gap-2">
                            <QrCode className="size-4 text-primary" />
                            <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                                2. Pago QR / Transferencia
                            </h3>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                            <div className="md:col-span-7 space-y-3">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="footer-qr-title" className="text-xs">
                                            Título del QR *
                                        </Label>
                                        <Input
                                            id="footer-qr-title"
                                            value={qrTitle}
                                            onChange={(e) => setQrTitle(e.target.value)}
                                            placeholder="Ej. QR SIMPLE"
                                            className="h-9 text-xs"
                                        />
                                        <InputError message={errors.qr_title} />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="footer-qr-subtitle" className="text-xs">
                                            Subtítulo / Razón social
                                        </Label>
                                        <Input
                                            id="footer-qr-subtitle"
                                            value={qrSubtitle}
                                            onChange={(e) => setQrSubtitle(e.target.value)}
                                            placeholder="Ej. Bimetica S.R.L."
                                            className="h-9 text-xs"
                                        />
                                        <InputError message={errors.qr_subtitle} />
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="footer-qr-file" className="text-xs">
                                        Imagen del Código QR (privada, guardada en BD)
                                    </Label>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <input
                                            ref={fileInputRef}
                                            id="footer-qr-file"
                                            type="file"
                                            accept="image/png,image/jpeg,image/webp"
                                            onChange={handleSelectQrFile}
                                            className="hidden"
                                        />
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => fileInputRef.current?.click()}
                                            className="cursor-pointer"
                                        >
                                            <Upload className="size-3.5" />
                                            <span>
                                                {qrPreview ? 'Reemplazar imagen QR' : 'Subir imagen QR'}
                                            </span>
                                        </Button>
                                        {qrPreview && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={handleClearQr}
                                                className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                                            >
                                                <X className="size-3.5" />
                                                <span>Quitar imagen</span>
                                            </Button>
                                        )}
                                    </div>
                                    <p className="text-[11px] text-muted-foreground">
                                        Formato PNG, JPG o WEBP · Máx. 512 KB (recomendado cuadrado
                                        300×300 a 500×500 px). Si no subes imagen, se muestra el QR
                                        ilustrativo por defecto.
                                    </p>
                                    <InputError message={errors.qr_image} />
                                </div>
                            </div>

                            {/* Vista previa del bloque QR */}
                            <div className="md:col-span-5">
                                <div className="rounded-lg border border-border bg-white text-slate-900 overflow-hidden shadow-2xs">
                                    <div className="bg-[#002845] text-white text-[10px] font-black uppercase tracking-wider px-3 py-1">
                                        VISTA PREVIA QR
                                    </div>
                                    <div className="p-3 flex items-center gap-3">
                                        {qrPreview ? (
                                            <img
                                                src={qrPreview}
                                                alt="Vista previa QR"
                                                className="size-16 object-contain rounded border border-slate-200 bg-white shrink-0"
                                            />
                                        ) : (
                                            <BimeticaPaymentQr size={56} />
                                        )}
                                        <div className="text-xs leading-tight min-w-0">
                                            <div className="font-black text-[#002845] truncate">
                                                {qrTitle || 'QR SIMPLE'}
                                            </div>
                                            <div className="text-slate-600 font-medium truncate">
                                                {qrSubtitle || 'Bimetica S.R.L.'}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* 3. Firma Asesor Comercial */}
                    <div className="border-t border-border pt-5 space-y-3">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                            3. Firma Asesor Comercial
                        </h3>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="footer-sig-title" className="text-xs">
                                    Título de Firma *
                                </Label>
                                <Input
                                    id="footer-sig-title"
                                    value={signatureTitle}
                                    onChange={(e) => setSignatureTitle(e.target.value)}
                                    placeholder="FIRMA ASESOR COMERCIAL"
                                    className="h-9 text-xs"
                                />
                                <InputError message={errors.signature_title} />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="footer-sig-phone" className="text-xs">
                                    Celular Corporativo
                                </Label>
                                <Input
                                    id="footer-sig-phone"
                                    value={signaturePhone}
                                    onChange={(e) => setSignaturePhone(e.target.value)}
                                    placeholder="Ej. 71212168"
                                    className="h-9 text-xs font-mono"
                                />
                                <InputError message={errors.signature_phone} />
                            </div>
                        </div>
                    </div>

                    <div className="flex justify-end border-t border-border pt-4">
                        <Button
                            type="submit"
                            disabled={processing}
                            className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-6 cursor-pointer"
                        >
                            <Save className="size-4 text-secondary" />
                            <span>
                                {processing ? 'Guardando...' : 'Guardar Pie de Cotización'}
                            </span>
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}
