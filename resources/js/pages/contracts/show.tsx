import { Head } from '@inertiajs/react';
import { ContractEditor } from '@/components/contracts/contract-editor';
import type { ContractPageProps } from '@/lib/contracts';
import quotesRoute from '@/routes/quotes';

export default function ContractShow(props: ContractPageProps) {
    const editorKey = `edit-${props.quote.id}-${props.activeContract?.id ?? 'none'}`;

    return (
        <>
            <Head
                title={`Contrato ${props.activeContract?.contract_number ?? ''} — ${props.quote.code} — BIMETICA`}
            />
            <ContractEditor key={editorKey} mode="edit" {...props} />
        </>
    );
}

ContractShow.layout = {
    breadcrumbs: [
        { title: 'Cotizaciones', href: quotesRoute.index() },
        { title: 'Contrato', href: '#' },
    ],
};
