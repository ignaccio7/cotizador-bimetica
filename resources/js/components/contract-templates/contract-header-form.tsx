import { Building2, FileText, PenTool, Plus, Tag, X } from 'lucide-react';
import { useState } from 'react';
import type { ContractHeaderData } from '@/lib/contracts';

interface ContractHeaderFormProps {
    headerData: ContractHeaderData;
    errors?: Record<string, string>;
    onChangeField: <K extends keyof ContractHeaderData>(
        field: K,
        value: ContractHeaderData[K]
    ) => void;
}

export function ContractHeaderForm({
    headerData,
    errors = {},
    onChangeField,
}: ContractHeaderFormProps) {
    const [newFocusOption, setNewFocusOption] = useState<string>('');

    const handleAddFocusOption = () => {
        const clean = newFocusOption.trim();
        if (!clean) return;

        const alreadyExists = headerData.project_focus_options.some(
            (opt) => opt.trim().toLowerCase() === clean.toLowerCase()
        );
        if (alreadyExists) {
            setNewFocusOption('');
            return;
        }

        onChangeField('project_focus_options', [...headerData.project_focus_options, clean]);
        setNewFocusOption('');
    };

    const handleRemoveFocusOption = (index: number) => {
        onChangeField(
            'project_focus_options',
            headerData.project_focus_options.filter((_, idx) => idx !== index)
        );
    };

    const inputClass = (errorKey: string) =>
        `w-full rounded-lg border px-3 py-2 text-xs bg-background text-foreground focus:outline-hidden focus:ring-2 transition-colors ${
            errors[errorKey]
                ? 'border-red-500 focus:ring-red-500/20'
                : 'border-input focus:ring-primary/25 focus:border-primary'
        }`;

    return (
        <div className="space-y-5">
            {/* BLOQUE 1: ENCABEZADO DEL DOCUMENTO */}
            <section className="rounded-xl border border-border bg-card p-5 shadow-2xs space-y-4">
                <div className="flex items-center gap-2 border-b border-border/60 pb-2.5">
                    <FileText className="size-4 text-secondary" />
                    <h2 className="text-sm font-bold text-foreground">
                        Encabezado del Contrato
                    </h2>
                </div>

                <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-foreground">
                        Título oficial del contrato *
                    </label>
                    <input
                        type="text"
                        value={headerData.title}
                        onChange={(e) => onChangeField('title', e.target.value)}
                        placeholder="CONTRATO PRIVADO DE PRESTACIÓN DE SERVICIOS"
                        className={inputClass('header_data.title')}
                    />
                    {errors['header_data.title'] && (
                        <p className="text-[11px] text-red-600">{errors['header_data.title']}</p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-foreground">
                        Párrafo introductorio *
                    </label>
                    <textarea
                        rows={4}
                        value={headerData.intro_paragraph}
                        onChange={(e) => onChangeField('intro_paragraph', e.target.value)}
                        placeholder="Conste por el presente, un contrato privado..."
                        className={`${inputClass('header_data.intro_paragraph')} leading-relaxed resize-y`}
                    />
                    {errors['header_data.intro_paragraph'] && (
                        <p className="text-[11px] text-red-600">
                            {errors['header_data.intro_paragraph']}
                        </p>
                    )}
                </div>
            </section>

            {/* BLOQUE 2: OPCIONES DE ENFOQUE DEL PROYECTO (CLÁUSULA 4.2) */}
            <section className="rounded-xl border border-border bg-card p-5 shadow-2xs space-y-3.5">
                <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2.5">
                    <div className="flex items-center gap-2">
                        <Tag className="size-4 text-secondary" />
                        <h2 className="text-sm font-bold text-foreground">
                            Enfoque del Proyecto (Cláusula 4.2)
                        </h2>
                    </div>
                    <span className="text-[11px] font-mono text-muted-foreground">
                        {'{{enfoque_proyecto}}'}
                    </span>
                </div>

                <p className="text-xs text-muted-foreground">
                    Casillas marcables que aparecerán en la Cláusula 4.2 (ej. Vivienda, Comercio, Salud).
                </p>

                <div className="flex flex-wrap gap-2">
                    {headerData.project_focus_options.map((option, idx) => (
                        <span
                            key={`${option}-${idx}`}
                            className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/5 px-3 py-1 text-xs font-semibold text-primary"
                        >
                            <span>{option}</span>
                            <button
                                type="button"
                                onClick={() => handleRemoveFocusOption(idx)}
                                className="rounded-full p-0.5 hover:bg-primary/15 transition-colors cursor-pointer"
                                title={`Quitar "${option}"`}
                            >
                                <X className="size-3" />
                            </button>
                        </span>
                    ))}

                    {headerData.project_focus_options.length === 0 && (
                        <span className="text-xs italic text-amber-600">
                            Agrega al menos una opción antes de guardar.
                        </span>
                    )}
                </div>

                <div className="flex items-center gap-2 max-w-md">
                    <input
                        type="text"
                        value={newFocusOption}
                        onChange={(e) => setNewFocusOption(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddFocusOption();
                            }
                        }}
                        placeholder="Ej. Industrial, Educación, Hotelería..."
                        className={inputClass('header_data.project_focus_options')}
                    />
                    <button
                        type="button"
                        onClick={handleAddFocusOption}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted hover:bg-muted/80 px-3 py-2 text-xs font-semibold text-foreground transition-colors cursor-pointer shrink-0"
                    >
                        <Plus className="size-3.5 text-primary" />
                        <span>Agregar</span>
                    </button>
                </div>

                {errors['header_data.project_focus_options'] && (
                    <p className="text-[11px] text-red-600">
                        {errors['header_data.project_focus_options']}
                    </p>
                )}
            </section>

            {/* BLOQUE 3: DATOS DE LA EMPRESA Y REPRESENTANTE LEGAL */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Notificaciones y ciudad */}
                <section className="rounded-xl border border-border bg-card p-5 shadow-2xs space-y-4">
                    <div className="flex items-center gap-2 border-b border-border/60 pb-2.5">
                        <Building2 className="size-4 text-secondary" />
                        <h2 className="text-sm font-bold text-foreground">
                            Contacto y Ciudad (Cláusulas 21 y 22)
                        </h2>
                    </div>

                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                            <label className="text-xs font-semibold text-foreground">
                                Correo electrónico de la empresa *
                            </label>
                            <span className="text-[10px] font-mono text-muted-foreground">
                                {'{{empresa_correo}}'}
                            </span>
                        </div>
                        <input
                            type="email"
                            value={headerData.company_email}
                            onChange={(e) => onChangeField('company_email', e.target.value)}
                            placeholder="bimeticasrl@gmail.com"
                            className={inputClass('header_data.company_email')}
                        />
                        {errors['header_data.company_email'] && (
                            <p className="text-[11px] text-red-600">
                                {errors['header_data.company_email']}
                            </p>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                            <label className="text-xs font-semibold text-foreground">
                                WhatsApp de la empresa *
                            </label>
                            <span className="text-[10px] font-mono text-muted-foreground">
                                {'{{empresa_whatsapp}}'}
                            </span>
                        </div>
                        <input
                            type="text"
                            value={headerData.company_whatsapp}
                            onChange={(e) => onChangeField('company_whatsapp', e.target.value)}
                            placeholder="71212168"
                            className={inputClass('header_data.company_whatsapp')}
                        />
                        {errors['header_data.company_whatsapp'] && (
                            <p className="text-[11px] text-red-600">
                                {errors['header_data.company_whatsapp']}
                            </p>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                            <label className="text-xs font-semibold text-foreground">
                                Ciudad de firma *
                            </label>
                            <span className="text-[10px] font-mono text-muted-foreground">
                                {'{{ciudad}}'}
                            </span>
                        </div>
                        <input
                            type="text"
                            value={headerData.signature_city}
                            onChange={(e) => onChangeField('signature_city', e.target.value)}
                            placeholder="La Paz"
                            className={inputClass('header_data.signature_city')}
                        />
                        {errors['header_data.signature_city'] && (
                            <p className="text-[11px] text-red-600">
                                {errors['header_data.signature_city']}
                            </p>
                        )}
                    </div>
                </section>

                {/* Firmante de la empresa */}
                <section className="rounded-xl border border-border bg-card p-5 shadow-2xs space-y-4">
                    <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2.5">
                        <div className="flex items-center gap-2">
                            <PenTool className="size-4 text-secondary" />
                            <h2 className="text-sm font-bold text-foreground">
                                Firmante de la Empresa
                            </h2>
                        </div>
                        <span className="text-[10px] font-mono text-muted-foreground">
                            {'{{firmas}}'}
                        </span>
                    </div>

                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-foreground">
                            Nombre del representante legal *
                        </label>
                        <input
                            type="text"
                            value={headerData.signer_name}
                            onChange={(e) => onChangeField('signer_name', e.target.value)}
                            placeholder="JOEL EDUARDO FRANCO RIVAS DELGADO"
                            className={inputClass('header_data.signer_name')}
                        />
                        {errors['header_data.signer_name'] && (
                            <p className="text-[11px] text-red-600">
                                {errors['header_data.signer_name']}
                            </p>
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-foreground">
                                C.I. del representante *
                            </label>
                            <input
                                type="text"
                                value={headerData.signer_ci}
                                onChange={(e) => onChangeField('signer_ci', e.target.value)}
                                placeholder="C.I. Nro. 12376082"
                                className={inputClass('header_data.signer_ci')}
                            />
                            {errors['header_data.signer_ci'] && (
                                <p className="text-[11px] text-red-600">
                                    {errors['header_data.signer_ci']}
                                </p>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-foreground">
                                Rol bajo la firma *
                            </label>
                            <input
                                type="text"
                                value={headerData.signer_role}
                                onChange={(e) => onChangeField('signer_role', e.target.value)}
                                placeholder="LA EMPRESA"
                                className={inputClass('header_data.signer_role')}
                            />
                            {errors['header_data.signer_role'] && (
                                <p className="text-[11px] text-red-600">
                                    {errors['header_data.signer_role']}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-foreground">
                            Razón social de la empresa *
                        </label>
                        <input
                            type="text"
                            value={headerData.signer_company}
                            onChange={(e) => onChangeField('signer_company', e.target.value)}
                            placeholder="DISEÑO Y CONSTRUCCIÓN BIMETICA S.R.L."
                            className={inputClass('header_data.signer_company')}
                        />
                        {errors['header_data.signer_company'] && (
                            <p className="text-[11px] text-red-600">
                                {errors['header_data.signer_company']}
                            </p>
                        )}
                    </div>
                </section>
            </div>
        </div>
    );
}
