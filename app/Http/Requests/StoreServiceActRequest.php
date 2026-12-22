<?php

namespace App\Http\Requests;

use App\Models\Quote;
use App\Models\ServiceAct;
use Illuminate\Foundation\Http\FormRequest;

class StoreServiceActRequest extends FormRequest
{
    /**
     * Determine if the authenticated user can emit or edit an act for this quote.
     */
    public function authorize(): bool
    {
        $user = $this->user();
        /** @var Quote|null $quote */
        $quote = $this->route('quote');

        return $user !== null
            && $quote instanceof Quote
            && ($user->isAdmin() || $quote->seller_id === $user->id);
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $type = (string) $this->route('type');

        if ($type === ServiceAct::TYPE_DELIVERY) {
            return [
                'act_date' => ['required', 'date'],
                'act_data' => ['required', 'array'],
                'act_data.contract_number' => ['required', 'string', 'max:50'],
                'act_data.contract_date_text' => ['required', 'string', 'max:100'],
                'act_data.service_name' => ['required', 'string', 'max:200'],
                'act_data.client_treatment' => ['required', 'string', 'max:60'],
                'act_data.client_name' => ['required', 'string', 'max:300'],
                'act_data.dimensions_text' => ['nullable', 'string', 'max:150'],
                'act_data.deliverables_text' => ['required', 'string', 'max:4000'],
                'act_data.city' => ['required', 'string', 'max:80'],
                'act_data.signer_name' => ['required', 'string', 'max:200'],
                'act_data.signer_ci' => ['nullable', 'string', 'max:50'],
                'act_data.signer_company' => ['required', 'string', 'max:200'],
                'act_data.footer_text' => ['nullable', 'string', 'max:300'],
            ];
        }

        if ($type === ServiceAct::TYPE_NOTIFICATION) {
            return [
                'act_date' => ['required', 'date'],
                'act_data' => ['required', 'array'],
                'act_data.city' => ['required', 'string', 'max:80'],
                'act_data.client_treatment' => ['required', 'string', 'max:60'],
                'act_data.client_name' => ['required', 'string', 'max:300'],
                'act_data.contract_number' => ['required', 'string', 'max:50'],
                'act_data.contract_date_text' => ['required', 'string', 'max:100'],
                'act_data.service_name' => ['required', 'string', 'max:200'],
                'act_data.followup_detail' => ['required', 'string', 'max:4000'],
                'act_data.company_name' => ['required', 'string', 'max:200'],
                'act_data.deadline_text' => ['required', 'string', 'max:100'],
                'act_data.office_address' => ['required', 'string', 'max:300'],
                'act_data.presentation_stage' => ['required', 'string', 'max:300'],
                'act_data.signer_name' => ['required', 'string', 'max:200'],
                'act_data.signer_ci' => ['nullable', 'string', 'max:50'],
                'act_data.signer_company' => ['required', 'string', 'max:200'],
            ];
        }

        return [
            'act_date' => ['required', 'date'],
            'act_data' => ['required', 'array'],
            'act_data.file_number' => ['required', 'string', 'max:50'],
            'act_data.company_name' => ['required', 'string', 'max:200'],
            'act_data.client_name' => ['required', 'string', 'max:300'],
            'act_data.contract_number' => ['required', 'string', 'max:50'],
            'act_data.contract_reference' => ['required', 'string', 'max:300'],
            'act_data.subscription_date_text' => ['required', 'string', 'max:100'],
            'act_data.office_address' => ['required', 'string', 'max:300'],
            'act_data.chronology' => ['required', 'array', 'min:1', 'max:20'],
            'act_data.chronology.*.label' => ['required', 'string', 'max:80'],
            'act_data.chronology.*.text' => ['required', 'string', 'max:1000'],
            'act_data.legal_clause_text' => ['required', 'string', 'max:2000'],
            'act_data.liberation_stage' => ['required', 'string', 'max:300'],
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
            'act_date' => 'fecha del acta',
            'act_data.contract_number' => 'número de contrato',
            'act_data.contract_date_text' => 'fecha del contrato',
            'act_data.service_name' => 'servicio',
            'act_data.client_treatment' => 'tratamiento del cliente',
            'act_data.client_name' => 'nombre del cliente',
            'act_data.dimensions_text' => 'dimensiones o cantidad',
            'act_data.deliverables_text' => 'documentación entregada',
            'act_data.city' => 'ciudad',
            'act_data.file_number' => 'número de archivo / file',
            'act_data.contract_reference' => 'contrato de referencia',
            'act_data.subscription_date_text' => 'fecha de suscripción',
            'act_data.chronology' => 'cronología de contacto',
            'act_data.chronology.*.label' => 'fecha o etiqueta del punto',
            'act_data.chronology.*.text' => 'detalle del punto',
            'act_data.legal_clause_text' => 'fundamentación legal',
            'act_data.liberation_stage' => 'etapa liberada',
            'act_data.followup_detail' => 'detalle de seguimiento y fechas',
            'act_data.deadline_text' => 'plazo otorgado',
            'act_data.presentation_stage' => 'etapa de presentación',
        ];
    }

    /**
     * Get custom error messages for validator errors.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'act_date.required' => 'La fecha del documento es obligatoria.',
            'act_data.deliverables_text.required' => 'Debe detallar la documentación que se entrega.',
            'act_data.followup_detail.required' => 'Debe ingresar el detalle de seguimiento y fechas de contacto.',
            'act_data.chronology.required' => 'Debe incluir al menos un punto en la cronología de contacto.',
            'act_data.chronology.min' => 'Debe incluir al menos un punto en la cronología de contacto.',
            'act_data.chronology.*.label.required' => 'Cada punto de la cronología debe tener una fecha o título.',
            'act_data.chronology.*.text.required' => 'Cada punto de la cronología debe tener una descripción.',
        ];
    }
}
