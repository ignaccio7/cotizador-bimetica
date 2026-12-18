import { useEffect } from 'react';
import { QuoteEditor } from '@/components/quotes/quote-editor';
import type { ParameterItem, ServiceItem } from '@/lib/quote-services';
import quotesRoute from '@/routes/quotes';
import { useQuoteStore } from '@/stores/use-quote-store';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Cotizaciones',
        href: quotesRoute.index(),
    },
    {
        title: 'Nueva Cotización',
        href: quotesRoute.create(),
    },
];

interface QuoteCreateProps {
    services?: ServiceItem[];
    parameters?: ParameterItem[];
    quoteCode?: string;
    nextQuoteCode?: string;
    totalFormula?: string;
    clientParameterGroup?: string;
    serviceInfoParameterGroup?: string;
}

export default function QuoteCreate({
    services = [],
    parameters = [],
    quoteCode: propQuoteCode,
    nextQuoteCode,
    totalFormula = 'services_subtotal',
    clientParameterGroup = '',
    serviceInfoParameterGroup = '',
}: QuoteCreateProps) {
    const resetQuoteStore = useQuoteStore((state) => state.resetQuoteStore);
    const quoteCode = propQuoteCode || nextQuoteCode || 'COT-2026-00001';

    // Al montar la página de creación, limpiar el store para garantizar una cotización en blanco
    useEffect(() => {
        resetQuoteStore();
    }, [resetQuoteStore]);

    return (
        <QuoteEditor
            mode="create"
            quoteCode={quoteCode}
            services={services}
            parameters={parameters}
            totalFormula={totalFormula}
            clientParameterGroup={clientParameterGroup}
            serviceInfoParameterGroup={serviceInfoParameterGroup}
        />
    );
}

QuoteCreate.layout = {
    breadcrumbs,
};
