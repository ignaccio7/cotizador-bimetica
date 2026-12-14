import { Head } from '@inertiajs/react';
import { ContractEditor } from '@/components/contracts/contract-editor';
import type { ContractPageProps } from '@/lib/contracts';
import quotesRoute from '@/routes/quotes';

export default function ContractCreate(props: ContractPageProps) {
    const editorKey = `create-${props.quote.id}-${props.sourceDesignation?.id ?? 'none'}`;

    return (
        <>
            <Head
                title={`Generar Contrato ${props.nextContractNumber ?? ''} — ${props.quote.code} — BIMETICA`}
            />
            <ContractEditor key={editorKey} mode="create" {...props} />
        </>
    );
}

ContractCreate.layout = {
    breadcrumbs: [
        { title: 'Cotizaciones', href: quotesRoute.index() },
        { title: 'Generar Contrato', href: '#' },
    ],
};
