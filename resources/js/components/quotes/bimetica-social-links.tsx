import { Facebook, Globe, Instagram, Linkedin, Youtube } from 'lucide-react';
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
        name: 'Facebook',
        href: 'https://www.facebook.com/share/1HiFvpfjTn/?mibextid=wwXIfr',
        boxClass: 'bg-[#3b5998] text-white border-[#3b5998]',
        iconNode: Facebook,
    },
    {
        name: 'TikTok',
        href: 'https://www.tiktok.com/@bimetica.srl?_r=1&_t=ZS-94kTWT5M7d2',
        boxClass: 'bg-white text-black border-gray-300',
        iconNode: null,
    },
    {
        name: 'YouTube',
        href: 'https://www.youtube.com/channel/UC1FAxBYIbDxHRZV1esLxjjA',
        boxClass: 'bg-[#c4302b] text-white border-[#c4302b]',
        iconNode: Youtube,
    },
    {
        name: 'LinkedIn',
        href: 'https://www.linkedin.com/company/bimeticasrl/',
        boxClass: 'bg-[#0077b5] text-white border-[#0077b5]',
        iconNode: Linkedin,
    },
    {
        name: 'Instagram',
        href: 'https://www.instagram.com/bimetica_bol?igsh=dWJyaDJsbWQzcmx6',
        boxClass: 'bg-gradient-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white border-[#dd2a7b]',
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
            <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="text-[9px] font-semibold text-white/80">
                    Síguenos en nuestras redes:
                </span>
                <div className="flex items-center gap-1.5">
                    {SOCIAL_NETWORKS.map((net) => (
                        <a
                            key={net.name}
                            href={net.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={`Bimetica en ${net.name}`}
                            aria-label={net.name}
                            className={`inline-flex items-center justify-center size-4 rounded border shadow-2xs hover:opacity-90 transition-opacity ${net.boxClass}`}
                        >
                            {net.iconNode ? (
                                <Icon iconNode={net.iconNode} className="size-2.5" />
                            ) : (
                                <TikTokIcon className="size-2.5" />
                            )}
                        </a>
                    ))}
                </div>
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
            <div className="flex flex-wrap items-center gap-1.5">
                {SOCIAL_NETWORKS.map((net) => (
                    <a
                        key={net.name}
                        href={net.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`Bimetica en ${net.name}`}
                        aria-label={net.name}
                        className={`inline-flex items-center justify-center rounded border shadow-2xs hover:opacity-90 transition-opacity ${
                            compact ? 'size-5' : 'size-6'
                        } ${net.boxClass}`}
                    >
                        {net.iconNode ? (
                            <Icon
                                iconNode={net.iconNode}
                                className={compact ? 'size-3' : 'size-3.5'}
                            />
                        ) : (
                            <TikTokIcon className={compact ? 'size-3' : 'size-3.5'} />
                        )}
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
