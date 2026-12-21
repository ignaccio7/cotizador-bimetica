import { Head, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    Building2,
    CheckCircle2,
    FileSignature,
    FileText,
    Info,
    Save,
} from 'lucide-react';
import { useState } from 'react';
import { ContractClausesEditor } from '@/components/contract-templates/contract-clauses-editor';
import { ContractHeaderForm } from '@/components/contract-templates/contract-header-form';
import type {
    ContractClause,
    ContractHeaderData,
    ContractTemplatePayload,
} from '@/lib/contracts';
import contractTemplatesRoute from '@/routes/contract-templates';
import type { BreadcrumbItem } from '@/types';

export interface ContractTemplatePlaceholder {
    token: string;
    label: string;
    kind: 'inline' | 'block';
}

interface ContractTemplateIndexProps {
    template: ContractTemplatePayload;
    placeholders: ContractTemplatePlaceholder[];
}

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Plantilla de Contrato',
        href: contractTemplatesRoute.index(),
    },
];

export default function ContractTemplateIndex({
    template,
    placeholders,
}: ContractTemplateIndexProps) {
    const { props } = usePage<{
        flash?: { success?: string; error?: string };
        errors?: Record<string, string>;
    }>();
    const flash = props.flash;
    const errors = props.errors ?? {};
    const errorMessages = Object.values(errors);

    const [activeTab, setActiveTab] = useState<'header' | 'clauses'>('header');
    const [processing, setProcessing] = useState<boolean>(false);

    const [headerData, setHeaderData] = useState<ContractHeaderData>(() => ({
        title: template.header_data?.title ?? '',
        intro_paragraph: template.header_data?.intro_paragraph ?? '',
        project_focus_options: Array.isArray(template.header_data?.project_focus_options)
            ? template.header_data.project_focus_options
            : [],
        company_email: template.header_data?.company_email ?? '',
        company_whatsapp: template.header_data?.company_whatsapp ?? '',
        signature_city: template.header_data?.signature_city ?? '',
        signer_name: template.header_data?.signer_name ?? '',
        signer_ci: template.header_data?.signer_ci ?? '',
        signer_company: template.header_data?.signer_company ?? '',
        signer_role: template.header_data?.signer_role ?? '',
    }));
    const [clauses, setClauses] = useState<ContractClause[]>(() =>
        Array.isArray(template.clauses) ? template.clauses : []
    );

    const activeClausesCount = clauses.filter((c) => c.is_active).length;

    const handleChangeHeaderField = <K extends keyof ContractHeaderData>(
        field: K,
        value: ContractHeaderData[K]
    ) => {
        setHeaderData((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (processing) return;

        setProcessing(true);
        router.put(
            contractTemplatesRoute.update.url({ contractTemplate: template.id }),
            {
                name: template.name,
                header_data: {
                    title: headerData.title,
                    intro_paragraph: headerData.intro_paragraph,
                    project_focus_options: [...headerData.project_focus_options],
                    company_email: headerData.company_email,
                    company_whatsapp: headerData.company_whatsapp,
                    signature_city: headerData.signature_city,
                    signer_name: headerData.signer_name,
                    signer_ci: headerData.signer_ci,
                    signer_company: headerData.signer_company,
                    signer_role: headerData.signer_role,
                },
                clauses: clauses.map((c) => ({
                    order: c.order,
                    key: c.key,
                    heading: c.heading,
                    body: c.body,
                    is_active: c.is_active,
                })),
            },
            {
                preserveScroll: true,
                onFinish: () => setProcessing(false),
            }
        );
    };

    return (
        <>
            <Head title="Plantilla de Contrato | BIMETICA" />

            <form
                onSubmit={handleSubmit}
                className="flex flex-1 flex-col gap-5 p-4 md:p-6 max-w-[1440px] mx-auto w-full"
            >
                {/* BARRA SUPERIOR */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
                    <div>
                        <h1 className="text-xl font-bold tracking-tight text-foreground inline-flex items-center gap-2">
                            <FileSignature className="size-5 text-secondary" />
                            <span>Plantilla de Contrato</span>
                        </h1>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            Edita el encabezado, los datos legales de la empresa y las cláusulas del contrato oficial.
                        </p>
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="bg-primary hover:bg-primary/90 disabled:opacity-50 text-primary-foreground font-bold h-9.5 px-4 text-xs rounded-lg shadow-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
                    >
                        <Save className="size-4 text-secondary" />
                        <span>{processing ? 'Guardando cambios...' : 'Guardar Plantilla'}</span>
                    </button>
                </div>

                {/* AVISO DE SEGURIDAD HISTÓRICA */}
                <div className="flex items-start gap-2.5 rounded-lg border border-sky-200 bg-sky-50/70 px-4 py-3 text-xs text-sky-900 dark:border-sky-800/60 dark:bg-sky-950/30 dark:text-sky-200">
                    <Info className="size-4 shrink-0 text-[#2684a8] mt-0.5" />
                    <span>
                        Los cambios guardados aquí se aplicarán únicamente a los{' '}
                        <strong>nuevos contratos</strong>. Los contratos ya emitidos conservan su copia congelada intacta.
                    </span>
                </div>

                {/* MENSAJES FLASH Y ERRORES */}
                {flash?.success && (
                    <div className="flex items-center gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                        <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                        <span>{flash.success}</span>
                    </div>
                )}

                {flash?.error && (
                    <div className="flex items-center gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300">
                        <AlertCircle className="size-4 shrink-0 text-red-600" />
                        <span>{flash.error}</span>
                    </div>
                )}

                {errorMessages.length > 0 && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300 space-y-1">
                        <div className="flex items-center gap-2 font-bold">
                            <AlertCircle className="size-4 shrink-0 text-red-600" />
                            <span>Revisa los siguientes campos antes de guardar:</span>
                        </div>
                        <ul className="list-disc pl-6 space-y-0.5">
                            {errorMessages.map((msg, idx) => (
                                <li key={idx}>{msg}</li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* SELECTOR DE 2 PESTAÑAS */}
                <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
                    <button
                        type="button"
                        onClick={() => setActiveTab('header')}
                        className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${activeTab === 'header'
                            ? 'bg-primary text-primary-foreground shadow-2xs'
                            : 'bg-card text-muted-foreground border border-border hover:bg-muted hover:text-foreground'
                            }`}
                    >
                        <Building2 className="size-4" />
                        <span>Datos de Empresa y Encabezado</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('clauses')}
                        className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${activeTab === 'clauses'
                            ? 'bg-primary text-primary-foreground shadow-2xs'
                            : 'bg-card text-muted-foreground border border-border hover:bg-muted hover:text-foreground'
                            }`}
                    >
                        <FileText className="size-4" />
                        <span>
                            Cláusulas del Contrato ({activeClausesCount}/{clauses.length})
                        </span>
                    </button>
                </div>

                {/* CONTENIDO DE PESTAÑAS */}
                {activeTab === 'header' ? (
                    <ContractHeaderForm
                        headerData={headerData}
                        errors={errors}
                        onChangeField={handleChangeHeaderField}
                    />
                ) : (
                    <ContractClausesEditor
                        clauses={clauses}
                        placeholders={placeholders}
                        errors={errors}
                        onChangeClauses={setClauses}
                    />
                )}
            </form>
        </>
    );
}

ContractTemplateIndex.layout = {
    breadcrumbs,
};
