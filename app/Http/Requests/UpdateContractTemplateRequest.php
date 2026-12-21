<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateContractTemplateRequest extends FormRequest
{
    /**
     * Only administrators are allowed to update the company contract template.
     */
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() === true;
    }

    /**
     * Get the validation rules that apply to updating the contract template.
     *
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],

            'header_data' => ['required', 'array'],
            'header_data.title' => ['required', 'string', 'max:255'],
            'header_data.intro_paragraph' => ['required', 'string', 'max:3000'],
            'header_data.project_focus_options' => ['required', 'array', 'min:1', 'max:15'],
            'header_data.project_focus_options.*' => ['required', 'string', 'max:80', 'distinct'],
            'header_data.company_email' => ['required', 'email', 'max:150'],
            'header_data.company_whatsapp' => ['required', 'string', 'max:100'],
            'header_data.signature_city' => ['required', 'string', 'max:100'],
            'header_data.signer_name' => ['required', 'string', 'max:255'],
            'header_data.signer_ci' => ['required', 'string', 'max:100'],
            'header_data.signer_company' => ['required', 'string', 'max:255'],
            'header_data.signer_role' => ['required', 'string', 'max:100'],

            'clauses' => ['required', 'array', 'min:1'],
            'clauses.*.order' => ['required', 'integer', 'min:1'],
            'clauses.*.key' => ['required', 'string', 'max:60', 'distinct'],
            'clauses.*.heading' => ['required', 'string', 'max:255'],
            'clauses.*.body' => ['required', 'string', 'max:15000'],
            'clauses.*.is_active' => ['required', 'boolean'],
        ];
    }

    /**
     * Get custom attributes for validator errors.
     *
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'name' => 'nombre de la plantilla',
            'header_data.title' => 'título del contrato',
            'header_data.intro_paragraph' => 'párrafo introductorio',
            'header_data.project_focus_options' => 'opciones de enfoque del proyecto',
            'header_data.project_focus_options.*' => 'opción de enfoque del proyecto',
            'header_data.company_email' => 'correo electrónico de la empresa',
            'header_data.company_whatsapp' => 'WhatsApp de la empresa',
            'header_data.signature_city' => 'ciudad de firma',
            'header_data.signer_name' => 'nombre del representante legal',
            'header_data.signer_ci' => 'C.I. del representante legal',
            'header_data.signer_company' => 'razón social de la empresa',
            'header_data.signer_role' => 'etiqueta del firmante',
            'clauses' => 'cláusulas del contrato',
            'clauses.*.order' => 'orden de la cláusula',
            'clauses.*.key' => 'identificador de la cláusula',
            'clauses.*.heading' => 'título de la cláusula',
            'clauses.*.body' => 'contenido de la cláusula',
            'clauses.*.is_active' => 'estado de la cláusula',
        ];
    }

    /**
     * Get custom messages for validator errors.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'header_data.project_focus_options.min' => 'Debes configurar al menos una opción de enfoque del proyecto (ej. Vivienda).',
            'header_data.project_focus_options.*.distinct' => 'No puedes repetir la misma opción de enfoque del proyecto.',
            'header_data.company_email.email' => 'El correo electrónico de la empresa debe tener un formato válido.',
            'clauses.min' => 'La plantilla debe contener al menos una cláusula.',
            'clauses.*.key.distinct' => 'Existen cláusulas con un identificador duplicado.',
            'clauses.*.heading.required' => 'Todas las cláusulas deben tener un título.',
            'clauses.*.body.required' => 'Todas las cláusulas deben tener contenido.',
        ];
    }
}
