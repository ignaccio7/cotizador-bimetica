import { Globe, MapPin, Phone } from 'lucide-react';
import type { QuoteFooterConfig } from '@/components/configurations/quote-footer-settings-card';
import { BimeticaPaymentQr } from '@/components/quotes/bimetica-payment-qr';
import { BimeticaSocialLinks } from '@/components/quotes/bimetica-social-links';

const DEFAULT_BANK_ACCOUNTS = [
    { bank: 'Banco Unión (Bs.):', number: '100000458921 (Cta. Cte.)' },
    { bank: 'Banco BCP (Bs.):', number: '201-5098234-3-12 (Cta. Ahorros)' },
];

interface QuoteSheetFooterProps {
    advisorName?: string;
    advisorPhone?: string;
    quoteFooter?: QuoteFooterConfig;
}

export function QuoteSheetFooter({
    advisorName = 'Asesor Bimetica',
    advisorPhone = '71212168',
    quoteFooter,
}: QuoteSheetFooterProps) {
    const bankHolder = quoteFooter?.bank_holder || 'BIMETICA S.R.L.';
    const bankAccounts = quoteFooter?.bank_accounts ?? DEFAULT_BANK_ACCOUNTS;
    const qrTitle = quoteFooter?.qr_title || 'QR SIMPLE';
    const qrSubtitle = quoteFooter?.qr_subtitle ?? 'Bimetica S.R.L.';
    const qrImage = quoteFooter?.qr_image_base64 || null;
    const signatureTitle = quoteFooter?.signature_title || 'FIRMA ASESOR COMERCIAL';
    const effectivePhone = quoteFooter?.signature_phone || advisorPhone;

    return (
        <footer className="print-break-inside-avoid">
            {/* Sección de cierre: Cuentas Bancarias, QR y Firma */}
            <div className="px-5 sm:px-6 pb-5 pt-2 bg-gradient-to-b from-white to-slate-50/50 text-slate-900">
                <div className="pt-3 border-t border-slate-200">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
                        {/* Cuentas Bancarias Habilitadas */}
                        <div className="md:col-span-5 rounded-lg border border-slate-300 bg-white overflow-hidden shadow-2xs">
                            <div className="bg-[#002845] text-white text-[9.5px] font-black uppercase tracking-wider px-3 py-1">
                                CUENTAS BANCARIAS HABILITADAS
                            </div>
                            <div className="px-3 py-2 text-[9.5px] space-y-0.5 text-slate-700 leading-snug">
                                {bankAccounts.map((acc, idx) => (
                                    <div key={idx} className="flex justify-between gap-2">
                                        <span className="font-bold text-slate-900">{acc.bank}</span>
                                        <span className="font-mono text-right">{acc.number}</span>
                                    </div>
                                ))}
                                <div className="flex justify-between gap-2 pt-0.5">
                                    <span className="font-bold text-slate-900">Titular:</span>
                                    <span className="font-bold text-[#002845]">{bankHolder}</span>
                                </div>
                            </div>
                        </div>

                        {/* Pago QR / Transferencia */}
                        <div className="md:col-span-4 rounded-lg border border-slate-300 bg-white overflow-hidden shadow-2xs">
                            <div className="bg-[#002845] text-white text-[9.5px] font-black uppercase tracking-wider px-3 py-1">
                                PAGO QR / TRANSFERENCIA
                            </div>
                            <div className="px-3 py-1.5 flex items-center gap-2.5">
                                {qrImage ? (
                                    <img
                                        src={qrImage}
                                        alt={qrTitle}
                                        className="size-12 object-contain shrink-0 rounded bg-white"
                                    />
                                ) : (
                                    <BimeticaPaymentQr size={44} />
                                )}
                                <div className="text-[9.5px] leading-tight">
                                    <div className="font-black text-[#002845]">{qrTitle}</div>
                                    {qrSubtitle && (
                                        <div className="text-slate-600 font-medium">
                                            {qrSubtitle}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Firma Asesor Comercial */}
                        <div className="md:col-span-3 text-center px-2 pb-1">
                            <div className="border-t border-slate-500 pt-1.5 text-[9.5px] leading-tight">
                                <div className="font-black uppercase text-[#002845]">
                                    {signatureTitle}
                                </div>
                                <div className="font-bold text-slate-900 mt-0.5">{advisorName}</div>
                                {effectivePhone && (
                                    <div className="text-slate-600 font-mono">
                                        Cel: {effectivePhone}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Franja inferior corporativa oscura con contacto y redes */}
            <div className="bg-[#071526] text-white/90 border-t-[3px] border-[#fbad03] px-5 py-2.5 text-[9.5px] text-center space-y-1">
                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-0.5">
                    <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3 text-[#fbad03]" />
                        <span>
                            Dirección: Av. 16 de Julio, Edif. San Pablo, Piso 5, Of. 506, La Paz,
                            Bolivia
                        </span>
                    </span>
                    <a
                        href="https://bimetica.com.bo/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:underline"
                    >
                        <Globe className="size-3 text-[#fbad03]" />
                        <span>bimetica.com.bo</span>
                    </a>
                    {effectivePhone && (
                        <span className="inline-flex items-center gap-1">
                            <Phone className="size-3 text-[#fbad03]" />
                            <span>
                                {effectivePhone.startsWith('+')
                                    ? effectivePhone
                                    : `+591 ${effectivePhone}`}
                            </span>
                        </span>
                    )}
                </div>
                <BimeticaSocialLinks variant="footer" />
            </div>
        </footer>
    );
}
