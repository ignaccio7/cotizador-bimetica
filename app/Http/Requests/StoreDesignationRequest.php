<?php

namespace App\Http\Requests;

use App\Models\Designation;
use App\Models\DesignationService;
use App\Models\InitialForm;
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
     * Resolve the parent Initial Form scoped to the current quote.
     */
    protected function resolveInitialForm(): ?InitialForm
    {
        /** @var Quote|null $quote */
        $quote = $this->route('quote');
        $initialFormId = (int) $this->input('initial_form_id');

        if (! $quote || $initialFormId <= 0) {
            return null;
        }

        return InitialForm::where('id', $initialFormId)
            ->where('quote_id', $quote->id)
            ->first();
    }

    /**
     * Compute the service IDs eligible to be assigned inside the parent Initial Form.
     *
     * @return list<int>
     */
    protected function resolveEligibleServiceIds(?InitialForm $initialForm, ?Designation $excludeDesignation = null): array
    {
        if (! $initialForm) {
            return [];
        }

        $formServiceIds = $initialForm->services()
            ->pluck('service_id')
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values()
            ->all();

        // 1. Obtener los IDs de las otras Designaciones de este mismo Formulario Inicial
        $designationsQuery = $initialForm->designations();
        if ($excludeDesignation instanceof Designation) {
            $designationsQuery->where('id', '!=', $excludeDesignation->id);
        }
        $otherDesignationIds = $designationsQuery->pluck('id');

        // 2. Obtener qué servicios ya están ocupados en esas otras Designaciones
        $alreadyDesignatedIds = DesignationService::whereIn('designation_id', $otherDesignationIds)
            ->pluck('service_id')
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values()
            ->all();

        return array_values(array_diff($formServiceIds, $alreadyDesignatedIds));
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
        $initialForm = $this->resolveInitialForm();
        $eligibleServiceIds = $this->resolveEligibleServiceIds($initialForm);

        return [
            'initial_form_id' => [
                'required',
                'integer',
                $quote ? Rule::exists('initial_forms', 'id')->where('quote_id', $quote->id) : 'required',
            ],
            'form_date' => ['required', 'date'],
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
            'initial_form_id' => 'formulario inicial',
            'form_date' => 'fecha de designación',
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
            'initial_form_id.required' => 'Debes indicar el Formulario Inicial de origen.',
            'initial_form_id.exists' => 'El Formulario Inicial indicado no pertenece a esta cotización.',
            'services.required' => 'Debes seleccionar al menos un servicio para la Hoja de Designación.',
            'services.min' => 'Debes seleccionar al menos un servicio para la Hoja de Designación.',
            'services.*.service_id.in' => 'Uno de los servicios no pertenece a este Formulario Inicial o ya está asignado a otra Hoja de Designación.',
            'services.*.service_id.distinct' => 'No puedes repetir el mismo servicio en la Hoja de Designación.',
            'services.*.project_type.required' => 'Debes indicar el tipo de proyecto para cada servicio designado.',
            'form_date.required' => 'La fecha de designación es obligatoria.',
            'form_date.date' => 'La fecha de designación no tiene un formato válido.',
        ];
    }
}
