<?php

namespace App\Http\Requests;

use App\Models\Contract;
use App\Models\ContractService;
use App\Models\InitialFormService;
use App\Models\Quote;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreContractRequest extends FormRequest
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
        /** @var Contract|null $currentContract */
        $currentContract = $this->route('contract');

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

            $alreadyContractedIds = ContractService::whereHas('contract', function ($query) use ($quote, $currentContract) {
                $query->whereHas('initialForm', fn ($inner) => $inner->where('quote_id', $quote->id))
                    ->when($currentContract instanceof Contract, fn ($inner) => $inner->where('id', '!=', $currentContract->id));
            })
                ->pluck('service_id')
                ->map(fn ($id) => (int) $id)
                ->unique()
                ->values()
                ->all();

            $eligibleServiceIds = array_values(array_diff($formalizedServiceIds, $alreadyContractedIds));
        }

        return [
            'initial_form_id' => $currentContract instanceof Contract
                ? ['sometimes', 'integer', $quote ? Rule::exists('initial_forms', 'id')->where('quote_id', $quote->id) : 'integer']
                : ['required', 'integer', $quote ? Rule::exists('initial_forms', 'id')->where('quote_id', $quote->id) : 'required'],
            'designation_id' => [
                'nullable',
                'integer',
                $quote ? Rule::exists('designations', 'id')->where('quote_id', $quote->id) : 'nullable',
            ],
            'issue_date' => ['required', 'date'],
            'service_ids' => ['required', 'array', 'min:1'],
            'service_ids.*' => ['required', 'integer', 'distinct', Rule::in($eligibleServiceIds)],
            'contract_data' => ['required', 'array'],
            'contract_data.client_name' => ['required', 'string', 'max:255'],
            'contract_data.client_ci' => ['required', 'string', 'max:60'],
            'contract_data.client_address' => ['required', 'string', 'max:500'],
            'contract_data.client_email' => ['nullable', 'email', 'max:150'],
            'contract_data.client_whatsapp' => ['required', 'string', 'max:100'],
            'contract_data.project_focus' => ['nullable', 'array'],
            'contract_data.project_focus.*' => ['string', 'max:80'],
            'contract_data.price_text' => ['required', 'string', 'max:500'],
            'contract_data.area_text' => ['nullable', 'string', 'max:255'],
            'contract_data.tariff_text' => ['nullable', 'string', 'max:255'],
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
            'designation_id' => 'hoja de designación',
            'issue_date' => 'fecha de emisión',
            'service_ids' => 'servicios del contrato',
            'service_ids.*' => 'servicio',
            'contract_data.client_name' => 'nombre del cliente',
            'contract_data.client_ci' => 'cédula de identidad',
            'contract_data.client_address' => 'domicilio del cliente',
            'contract_data.client_email' => 'correo del cliente',
            'contract_data.client_whatsapp' => 'WhatsApp del cliente',
            'contract_data.price_text' => 'precio total del contrato',
            'contract_data.area_text' => 'base de cálculo',
            'contract_data.tariff_text' => 'arancel',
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
            'service_ids.required' => 'Debes seleccionar al menos un servicio para el contrato.',
            'service_ids.min' => 'Debes seleccionar al menos un servicio para el contrato.',
            'service_ids.*.in' => 'Uno de los servicios no está formalizado en esta cotización o ya fue incluido en otro contrato.',
            'service_ids.*.distinct' => 'No puedes repetir el mismo servicio en el contrato.',
            'issue_date.required' => 'La fecha de emisión/firma del contrato es obligatoria.',
        ];
    }
}
