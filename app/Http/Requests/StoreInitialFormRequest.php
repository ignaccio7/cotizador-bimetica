<?php

namespace App\Http\Requests;

use App\Models\Quote;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreInitialFormRequest extends FormRequest
{
    public const ADVERTISING_CHANNELS = [
        'Facebook',
        'TikTok',
        'Instagram',
        'Página Web',
    ];

    public const ATTENTION_TYPES = [
        'Presencial',
        'Virtual',
        'Sin cita',
        'Visita en obra',
    ];

    public const PROJECT_CONDITIONS = [
        'Dentro de Norma',
        'Fuera de Norma',
    ];

    public const INVOICE_TYPES = [
        'Factura',
        'Recibo',
    ];

    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        $user = $this->user();
        /** @var Quote|null $quote */
        $quote = $this->route('quote');

        return $user !== null
            && $quote !== null
            && ($user->isAdmin() || $quote->seller_id === $user->id);
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        /** @var Quote|null $quote */
        $quote = $this->route('quote');
        $quotedServiceIds = $quote
            ? $quote->quoteServices()->pluck('service_id')->map(fn ($id) => (int) $id)->all()
            : [];

        return [
            'selected_service_ids' => ['required', 'array', 'min:1'],
            'selected_service_ids.*' => ['required', 'integer', 'distinct', Rule::in($quotedServiceIds)],
            'client_ci' => ['nullable', 'string', 'max:20'],
            'project_address' => ['required', 'string', 'max:500'],
            'payment_method' => ['required', 'string', 'max:100'],
            'agreed_amount' => ['required', 'numeric', 'min:0'],
            'advertising_channel' => ['required', 'string', Rule::in(self::ADVERTISING_CHANNELS)],
            'attention_type' => ['required', 'string', Rule::in(self::ATTENTION_TYPES)],
            'contract_date' => ['required', 'date'],
            'project_condition' => ['required', 'string', Rule::in(self::PROJECT_CONDITIONS)],
            'invoice_type' => ['required', 'string', Rule::in(self::INVOICE_TYPES)],
            'service_agreed_amounts' => ['nullable', 'array'],
            'service_agreed_amounts.*' => ['nullable', 'numeric', 'min:0'],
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
            'selected_service_ids' => 'servicios tomados',
            'selected_service_ids.*' => 'servicio tomado',
            'client_ci' => 'carnet de identidad',
            'project_address' => 'ubicación del proyecto',
            'payment_method' => 'modalidad de pago',
            'agreed_amount' => 'monto acordado',
            'advertising_channel' => 'canal de publicidad',
            'attention_type' => 'tipo de atención',
            'contract_date' => 'fecha de contrato',
            'project_condition' => 'condición del proyecto',
            'invoice_type' => 'tipo de emisión',
            'service_agreed_amounts' => 'montos acordados por servicio',
            'service_agreed_amounts.*' => 'monto acordado del servicio',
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
            'selected_service_ids.required' => 'Debe seleccionar al menos un servicio tomado para el Formulario Inicial.',
            'selected_service_ids.min' => 'Debe seleccionar al menos un servicio tomado para el Formulario Inicial.',
            'selected_service_ids.*.in' => 'Uno de los servicios seleccionados no pertenece a esta cotización.',
            'client_ci.max' => 'El carnet de identidad no debe superar los 20 caracteres.',
            'project_address.required' => 'La ubicación del proyecto es obligatoria.',
            'payment_method.required' => 'Debe indicar la modalidad de pago.',
            'agreed_amount.required' => 'El monto acordado es obligatorio.',
            'agreed_amount.numeric' => 'El monto acordado debe ser un valor numérico válido.',
            'agreed_amount.min' => 'El monto acordado no puede ser negativo.',
            'advertising_channel.required' => 'Debe seleccionar el canal de publicidad.',
            'advertising_channel.in' => 'El canal de publicidad seleccionado no es válido.',
            'attention_type.required' => 'Debe seleccionar el tipo de atención.',
            'attention_type.in' => 'El tipo de atención seleccionado no es válido.',
            'contract_date.required' => 'La fecha de contrato es obligatoria.',
            'contract_date.date' => 'La fecha de contrato no tiene un formato válido.',
            'project_condition.required' => 'Debe seleccionar la condición del proyecto.',
            'project_condition.in' => 'La condición del proyecto debe ser Dentro de Norma o Fuera de Norma.',
            'invoice_type.required' => 'Debe seleccionar el tipo de emisión.',
            'invoice_type.in' => 'El tipo de emisión debe ser Factura o Recibo.',
        ];
    }
}
