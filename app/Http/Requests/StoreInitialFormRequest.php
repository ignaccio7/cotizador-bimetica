<?php

namespace App\Http\Requests;

use App\Models\InitialForm;
use App\Models\InitialFormService;
use App\Models\Quote;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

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
        /** @var InitialForm|null $currentForm */
        $currentForm = $this->route('initialForm');

        $eligibleServiceIds = [];
        if ($quote) {
            $closedInOtherForms = InitialFormService::whereHas('initialForm', function ($query) use ($quote, $currentForm) {
                $query->where('quote_id', $quote->id)
                    ->when($currentForm instanceof InitialForm, fn($inner) => $inner->where('id', '!=', $currentForm->id));
            })
                ->pluck('service_id')
                ->map(fn($id) => (int) $id)
                ->all();

            $eligibleServiceIds = $quote->quoteServices()
                ->pluck('service_id')
                ->map(fn($id) => (int) $id)
                ->reject(fn($id) => in_array($id, $closedInOtherForms, true))
                ->values()
                ->all();
        }

        return [
            'services' => ['required', 'array', 'min:1'],
            'services.*.service_id' => ['required', 'integer', 'distinct', Rule::in($eligibleServiceIds)],
            'services.*.service_code' => ['required', 'string', 'max:30'],
            'services.*.discount_applied' => ['required', 'numeric', 'min:0', 'max:100'],
            'services.*.payment_method' => ['required', 'string', 'max:100'],
            'services.*.invoice_type' => ['required', 'string', Rule::in(self::INVOICE_TYPES)],
            'client_ci' => ['nullable', 'string', 'max:20'],
            'project_address' => ['required', 'string', 'max:500'],
            'advertising_channel' => ['required', 'string', Rule::in(self::ADVERTISING_CHANNELS)],
            'attention_type' => ['required', 'string', Rule::in(self::ATTENTION_TYPES)],
            'contract_date' => ['required', 'date'],
            'project_condition' => ['required', 'string', Rule::in(self::PROJECT_CONDITIONS)],
        ];
    }

    /**
     * Prevent removing services that are already linked to a Designation sheet when updating.
     */
    public function withValidator(Validator $validator): void
    {
        /** @var InitialForm|null $currentForm */
        $currentForm = $this->route('initialForm');
        if (!$currentForm instanceof InitialForm) {
            return;
        }

        $validator->after(function (Validator $validator) use ($currentForm) {
            $designatedServices = $currentForm->services()
                ->whereHas('designationService')
                ->with('service:id,name')
                ->get();

            if ($designatedServices->isEmpty()) {
                return;
            }

            $submittedIds = collect($this->input('services', []))
                ->pluck('service_id')
                ->map(fn ($id) => (int) $id)
                ->all();

            foreach ($designatedServices as $row) {
                if (!in_array((int) $row->service_id, $submittedIds, true)) {
                    $name = $row->service?->name ?? "Servicio #{$row->service_id}";
                    $validator->errors()->add(
                        'services',
                        "No puedes quitar «{$name}» porque ya está incluido en una Hoja de Designación."
                    );
                }
            }
        });
    }

    /**
     * Get custom attributes for validator errors.
     *
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'services' => 'servicios tomados',
            'services.*.service_id' => 'servicio tomado',
            'services.*.service_code' => 'código de servicio',
            'services.*.discount_applied' => 'descuento aplicado',
            'services.*.payment_method' => 'modalidad de pago',
            'services.*.invoice_type' => 'tipo de emisión',
            'client_ci' => 'carnet de identidad',
            'project_address' => 'ubicación del proyecto',
            'advertising_channel' => 'canal de publicidad',
            'attention_type' => 'tipo de atención',
            'contract_date' => 'fecha de contrato',
            'project_condition' => 'condición del proyecto',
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
            'services.required' => 'Debe seleccionar al menos un servicio tomado para el Formulario Inicial.',
            'services.min' => 'Debe seleccionar al menos un servicio tomado para el Formulario Inicial.',
            'services.*.service_id.in' => 'Uno de los servicios seleccionados no pertenece a esta cotización o ya fue cerrado en otro Formulario Inicial.',
            'services.*.service_id.distinct' => 'No puedes repetir el mismo servicio dentro del Formulario Inicial.',
            'services.*.service_code.required' => 'Cada servicio tomado debe tener un código asignado.',
            'services.*.service_code.max' => 'El código del servicio no debe superar los 30 caracteres.',
            'services.*.discount_applied.required' => 'Debe indicar el porcentaje de descuento del servicio.',
            'services.*.discount_applied.numeric' => 'El descuento debe ser un valor numérico válido.',
            'services.*.discount_applied.min' => 'El descuento no puede ser menor a 0%.',
            'services.*.discount_applied.max' => 'El descuento no puede superar el 100%.',
            'services.*.payment_method.required' => 'Debe indicar la modalidad de pago en cada servicio.',
            'services.*.payment_method.max' => 'La modalidad de pago no debe superar los 100 caracteres.',
            'services.*.invoice_type.required' => 'Debe seleccionar el tipo de emisión en cada servicio.',
            'services.*.invoice_type.in' => 'El tipo de emisión debe ser Factura o Recibo.',
            'client_ci.max' => 'El carnet de identidad no debe superar los 20 caracteres.',
            'project_address.required' => 'La ubicación del proyecto es obligatoria.',
            'advertising_channel.required' => 'Debe seleccionar el canal de publicidad.',
            'advertising_channel.in' => 'El canal de publicidad seleccionado no es válido.',
            'attention_type.required' => 'Debe seleccionar el tipo de atención.',
            'attention_type.in' => 'El tipo de atención seleccionado no es válido.',
            'contract_date.required' => 'La fecha de contrato es obligatoria.',
            'contract_date.date' => 'La fecha de contrato no tiene un formato válido.',
            'project_condition.required' => 'Debe seleccionar la condición del proyecto.',
            'project_condition.in' => 'La condición del proyecto debe ser Dentro de Norma o Fuera de Norma.',
        ];
    }
}
