import { useEffect } from 'react';
import type { QuoteFooterConfig } from '@/components/configurations/quote-footer-settings-card';
import type { ExistingClientOption } from '@/components/quotes/quote-client-card';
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
    initialClient?: ExistingClientOption | null;
    quoteFooter?: QuoteFooterConfig;
}

export default function QuoteCreate({
    services = [],
    parameters = [],
    quoteCode: propQuoteCode,
    nextQuoteCode,
    totalFormula = 'services_subtotal',
    clientParameterGroup = '',
    serviceInfoParameterGroup = '',
    initialClient = null,
    quoteFooter,
}: QuoteCreateProps) {
    const resetQuoteStore = useQuoteStore((state) => state.resetQuoteStore);
    const selectExistingPrimaryClient = useQuoteStore((state) => state.selectExistingPrimaryClient);
    const quoteCode = propQuoteCode || nextQuoteCode || 'COT-2026-00001';

    // Al montar la página de creación, limpiar el store y (si viene ?client_id=...) precargar el propietario 1
    useEffect(() => {
        resetQuoteStore();
        if (initialClient) {
            selectExistingPrimaryClient(initialClient);
        }
    }, [resetQuoteStore, selectExistingPrimaryClient, initialClient]);

    return (
        <QuoteEditor
            mode="create"
            quoteCode={quoteCode}
            services={services}
            parameters={parameters}
            totalFormula={totalFormula}
            clientParameterGroup={clientParameterGroup}
            serviceInfoParameterGroup={serviceInfoParameterGroup}
            quoteFooter={quoteFooter}
        />
    );
}

QuoteCreate.layout = {
    breadcrumbs,
};
