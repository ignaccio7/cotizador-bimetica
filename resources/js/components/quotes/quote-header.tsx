interface QuoteHeaderProps {
    quoteCode: string;
    quoteDate?: string;
}

export function QuoteHeader({ quoteCode, quoteDate }: QuoteHeaderProps) {
    const displayDate =
        quoteDate ||
        new Date().toLocaleDateString('es-BO', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
        });

    return (
        <header className="bg-gradient-to-r from-[#071526] via-[#002845] to-[#003e65] text-white px-5 sm:px-7 py-4 border-b-4 border-[#fbad03]">
            <div className="w-full flex items-center justify-between gap-4">
                <div className="flex items-center">
                    <img
                        src="/bimetica_logo_blanco.png"
                        alt="Bimetica — Diseño y Construcción"
                        className="h-10 sm:h-12 w-auto object-contain"
                    />
                </div>
                <div className="text-right leading-tight">
                    <h1 className="text-xl sm:text-2xl font-black tracking-wider uppercase text-white">
                        COTIZACIÓN
                    </h1>
                    <div className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-white/95 font-mono mt-0.5">
                        {quoteCode}
                    </div>
                    <div className="text-[10px] text-white/80 font-medium mt-0.5">
                        La Paz, Bolivia - Fecha: {displayDate} | Vigencia: 7 días calendario
                    </div>
                </div>
            </div>
        </header>
    );
}
