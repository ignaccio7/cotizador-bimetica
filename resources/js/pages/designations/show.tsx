import { Head } from '@inertiajs/react';
import { DesignationEditor } from '@/components/designations/designation-editor';
import type { DesignationPageProps } from '@/lib/designations';
import quotesRoute from '@/routes/quotes';

export default function DesignationShow(props: DesignationPageProps) {
    const editorKey = `edit-${props.quote.id}-${props.activeDesignation?.id ?? 'none'}`;

    return (
        <>
            <Head title={`Hoja de Designación — ${props.quote.code} — BIMETICA`} />
            <DesignationEditor key={editorKey} mode="edit" {...props} />
        </>
    );
}

DesignationShow.layout = {
    breadcrumbs: [
        { title: 'Cotizaciones', href: quotesRoute.index() },
        { title: 'Hoja de Designación', href: '#' },
    ],
};
