import type { ReactNode } from 'react';

const DEFAULT_ACT_FOOTER =
    'Av. 16 de Julio (el prado), Edificio San Pablo #1479, piso 5, Of. 506 - La Paz. Celular: 71212168';

interface ServiceActLetterheadProps {
    children: ReactNode;
    isPrint?: boolean;
    footerText?: string;
}

/**
 * Hoja corporativa oficial con membrete lateral vertical Bimetica (`bimetica_logo_vertical.png`)
 * y pie de dirección en azul cursivo para las 3 Actas de Servicio (Entrega, Notificación y Desistimiento).
 * En modo impresión (`isPrint`) fija el logo vertical y el pie en TODAS las páginas sin encimar texto.
 */
export function ServiceActLetterhead({
    children,
    isPrint = false,
    footerText,
}: ServiceActLetterheadProps) {
    const resolvedFooter = (footerText ?? '').trim() || DEFAULT_ACT_FOOTER;

    if (isPrint) {
        return (
            <div className="relative w-full bg-white text-black">
                {/* Logo vertical fijo a la izquierda en todas las páginas impresas */}
                <div className="print:fixed print:top-[1.5cm] print:bottom-[2.1cm] print:left-[0.55cm] print:w-[2.45cm] flex items-center justify-center pointer-events-none">
                    <img
                        src="/bimetica_logo_vertical.png"
                        alt="Bimetica — Diseño y Construcción"
                        className="max-h-full w-full object-contain"
                    />
                </div>

                {/* Pie de página azul cursivo fijo al fondo en todas las páginas impresas */}
                <div className="print:fixed print:bottom-[0.8cm] print:left-[1.2cm] print:right-[1.2cm] text-center text-[9.5pt] italic text-[#003e65]">
                    {resolvedFooter}
                </div>

                {/* Contenido paginable con márgenes reservados para logo lateral y pie */}
                <table className="w-full border-collapse">
                    <thead className="table-header-group">
                        <tr>
                            <td className="h-[1.6cm]" />
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td className="pl-[3.5cm] pr-[1.8cm] align-top">{children}</td>
                        </tr>
                    </tbody>
                    <tfoot className="table-footer-group">
                        <tr>
                            <td className="h-[2.2cm]" />
                        </tr>
                    </tfoot>
                </table>
            </div>
        );
    }

    return (
        <div className="max-w-[820px] mx-auto rounded-xl border border-border bg-white shadow-sm overflow-hidden flex flex-col justify-between min-h-[860px]">
            <div className="flex-1 flex items-stretch">
                {/* Banda izquierda con logo vertical Bimetica */}
                <div className="w-20 sm:w-24 shrink-0 pl-2.5 sm:pl-4 py-8 flex items-center justify-center select-none">
                    <img
                        src="/bimetica_logo_vertical.png"
                        alt="Bimetica — Diseño y Construcción"
                        className="w-full max-h-[700px] object-contain"
                    />
                </div>

                {/* Cuerpo del documento */}
                <div className="flex-1 min-w-0 pl-3 sm:pl-6 pr-6 sm:pr-10 py-8 sm:py-10">
                    {children}
                </div>
            </div>

            {/* Pie de página corporativo en azul cursivo */}
            <footer className="px-6 pb-6 pt-3 text-center text-[11px] italic text-[#003e65]">
                {resolvedFooter}
            </footer>
        </div>
    );
}
