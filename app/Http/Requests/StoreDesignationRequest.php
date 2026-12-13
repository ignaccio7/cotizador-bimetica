<?php

namespace App\Http\Requests;

use App\Models\Designation;
use App\Models\DesignationService;
use App\Models\InitialFormService;
use App\Models\Quote;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreDesignationRequest extends FormRequest
{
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
        /** @var Designation|null $currentDesignation */
        $currentDesignation = $this->route('designation');

        $eligibleServiceIds = [];
        if ($quote) {
            $formalizedServiceIds = InitialFormService::whereHas('initialForm', function ($query) use ($quote) {
                $query->where('quote_id', $quote->id);
            })
                ->pluck('service_id')
                ->map(fn ($id) => (int) $id)
                ->unique()
                ->values()
                ->all();

            $alreadyDesignatedIds = DesignationService::whereHas('designation', function ($query) use ($quote, $currentDesignation) {
                $query->where('quote_id', $quote->id)
                    ->when($currentDesignation instanceof Designation, fn ($inner) => $inner->where('id', '!=', $currentDesignation->id));
            })
                ->pluck('service_id')
                ->map(fn ($id) => (int) $id)
                ->unique()
                ->values()
                ->all();

            $eligibleServiceIds = array_values(array_diff($formalizedServiceIds, $alreadyDesignatedIds));
        }

        return [
            'initial_form_id' => [
                'nullable',
                'integer',
                $quote ? Rule::exists('initial_forms', 'id')->where('quote_id', $quote->id) : 'nullable',
            ],
            'contract_date' => ['required', 'date'],
            'services' => ['required', 'array', 'min:1'],
            'services.*.service_id' => ['required', 'integer', 'distinct', Rule::in($eligibleServiceIds)],
            'services.*.project_type' => ['required', 'string', 'max:255'],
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
            'initial_form_id' => 'formulario inicial de origen',
            'contract_date' => 'fecha de contrato',
            'services' => 'servicios designados',
            'services.*.service_id' => 'servicio',
            'services.*.project_type' => 'tipo de proyecto',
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
            'services.required' => 'Debes seleccionar al menos un servicio para la Hoja de Designación.',
            'services.min' => 'Debes seleccionar al menos un servicio para la Hoja de Designación.',
            'services.*.service_id.in' => 'Uno de los servicios no está formalizado en un Formulario Inicial o ya fue incluido en otra Hoja de Designación.',
            'services.*.service_id.distinct' => 'No puedes repetir el mismo servicio en la Hoja de Designación.',
            'services.*.project_type.required' => 'Debes indicar el tipo de proyecto para cada servicio designado.',
            'contract_date.required' => 'La fecha de contrato es obligatoria.',
        ];
    }
}
