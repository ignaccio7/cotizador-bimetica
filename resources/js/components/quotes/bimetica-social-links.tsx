import { Facebook, Globe, Instagram } from 'lucide-react';
import { Fragment } from 'react';
import { Icon } from '@/components/ui/icon';

function TikTokIcon({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
            <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.298-.002.595.042.88.13V9.4a6.33 6.33 0 0 0-1-.08A6.34 6.34 0 0 0 3 15.66a6.34 6.34 0 0 0 10.82 4.49 6.29 6.29 0 0 0 1.85-4.48V8.81a8.18 8.18 0 0 0 4.77 1.52V6.88a4.82 4.82 0 0 1-.85-.19Z" />
        </svg>
    );
}

const SOCIAL_NETWORKS = [
    {
        name: 'TikTok',
        label: 'tiktok.com/@bimetica.srl',
        href: 'https://www.tiktok.com/@bimetica.srl',
        iconNode: null,
    },
    {
        name: 'Facebook',
        label: 'facebook.com/BimeticaBolivia',
        href: 'https://www.facebook.com/BimeticaBolivia',
        iconNode: Facebook,
    },
    {
        name: 'Instagram',
        label: 'instagram.com/bimetica_bol/',
        href: 'https://www.instagram.com/bimetica_bol/',
        iconNode: Instagram,
    },
] as const;

interface BimeticaSocialLinksProps {
    compact?: boolean;
    variant?: 'default' | 'footer';
}

/**
 * Barra oficial de redes sociales y web de Bimetica para el pie de cotización e impresión PDF.
 */
export function BimeticaSocialLinks({
    compact = false,
    variant = 'default',
}: BimeticaSocialLinksProps) {
    if (variant === 'footer') {
        return (
            <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[9.5px] font-medium text-white">
                {SOCIAL_NETWORKS.map((net, index) => (
                    <Fragment key={net.name}>
                        {index > 0 && (
                            <span className="text-white/40 select-none" aria-hidden="true">
                                |
                            </span>
                        )}
                        <a
                            href={net.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={`Bimetica en ${net.name}`}
                            className="inline-flex items-center gap-1 text-white hover:underline transition-opacity"
                        >
                            {net.iconNode ? (
                                <Icon
                                    iconNode={net.iconNode}
                                    className="size-3 text-[#fbad03] shrink-0"
                                />
                            ) : (
                                <TikTokIcon className="size-3 text-[#fbad03] shrink-0" />
                            )}
                            <span>{net.label}</span>
                        </a>
                    </Fragment>
                ))}
            </div>
        );
    }

    return (
        <div className="space-y-1.5 pt-0.5">
            <p
                className={
                    compact
                        ? 'font-bold text-[#003e65] text-[10.5px]'
                        : 'font-bold text-primary text-xs tracking-tight'
                }
            >
                Síguenos en nuestras redes:
            </p>
            <div className="flex flex-wrap items-center gap-2">
                {SOCIAL_NETWORKS.map((net) => (
                    <a
                        key={net.name}
                        href={net.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`Bimetica en ${net.name}`}
                        aria-label={net.name}
                        className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-700 hover:underline"
                    >
                        {net.iconNode ? (
                            <Icon
                                iconNode={net.iconNode}
                                className={compact ? 'size-3 text-[#fbad03]' : 'size-3.5 text-[#fbad03]'}
                            />
                        ) : (
                            <TikTokIcon className={compact ? 'size-3 text-[#fbad03]' : 'size-3.5 text-[#fbad03]'} />
                        )}
                        <span>{net.label}</span>
                    </a>
                ))}
            </div>
            <a
                href="https://bimetica.com.bo/"
                target="_blank"
                rel="noopener noreferrer"
                className={
                    compact
                        ? 'inline-flex items-center gap-1 text-[9.5px] font-semibold text-[#003e65] hover:underline'
                        : 'inline-flex items-center gap-1.5 text-[11px] font-semibold text-primary hover:underline'
                }
            >
                <Icon iconNode={Globe} className={compact ? 'size-3' : 'size-3.5'} />
                <span>https://bimetica.com.bo/</span>
            </a>
        </div>
    );
}
