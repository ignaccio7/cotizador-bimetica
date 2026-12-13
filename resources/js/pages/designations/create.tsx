import { Head } from '@inertiajs/react';
import { DesignationEditor } from '@/components/designations/designation-editor';
import type { DesignationPageProps } from '@/lib/designations';
import quotesRoute from '@/routes/quotes';

export default function DesignationCreate(props: DesignationPageProps) {
    const editorKey = `create-${props.quote.id}-${props.sourceInitialForm?.id ?? 'none'}`;

    return (
        <>
            <Head title={`Hoja de Designación — ${props.quote.code} — BIMETICA`} />
            <DesignationEditor key={editorKey} mode="create" {...props} />
        </>
    );
}

DesignationCreate.layout = {
    breadcrumbs: [
        { title: 'Cotizaciones', href: quotesRoute.index() },
        { title: 'Nueva Hoja de Designación', href: '#' },
    ],
};
