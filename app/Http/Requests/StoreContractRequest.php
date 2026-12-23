<?php

namespace App\Http\Requests;

use App\Models\Contract;
use App\Models\ContractService;
use App\Models\ContractTemplate;
use App\Models\Designation;
use App\Models\Quote;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreContractRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to create a contract for this quote.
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
     * Resolve the parent Designation and verify it belongs to the current quote.
     */
    protected function resolveDesignation(): ?Designation
    {
        /** @var Quote|null $quote */
        $quote = $this->route('quote');
        $designationId = (int) $this->input('designation_id');

        if (! $quote || $designationId <= 0) {
            return null;
        }

        $designation = Designation::with('initialForm:id,quote_id')->find($designationId);

        if (! $designation || (int) $designation->initialForm?->quote_id !== (int) $quote->id) {
            return null;
        }

        return $designation;
    }

    /**
     * Compute the service IDs eligible to be contracted inside the parent Designation.
     *
     * @return list<int>
     */
    protected function resolveEligibleServiceIds(?Designation $designation, ?Contract $excludeContract = null): array
    {
        if (! $designation) {
            return [];
        }

        $designationServiceIds = $designation->services()
            ->pluck('service_id')
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values()
            ->all();

        // 1. Obtener los IDs de los otros Contratos de esta misma Hoja de Designación
        $contractsQuery = $designation->contracts();
        if ($excludeContract instanceof Contract) {
            $contractsQuery->where('id', '!=', $excludeContract->id);
        }
        $otherContractIds = $contractsQuery->pluck('id');

        // 2. Obtener qué servicios ya están ocupados en esos otros Contratos
        $alreadyContractedIds = ContractService::whereIn('contract_id', $otherContractIds)
            ->pluck('service_id')
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values()
            ->all();

        return array_values(array_diff($designationServiceIds, $alreadyContractedIds));
    }

    /**
     * Collect the concatenated text of all active clauses in the current contract template/snapshot.
     */
    protected function resolveActiveClausesText(): string
    {
        /** @var Contract|null $contract */
        $contract = $this->route('contract');
        $clauses = $contract instanceof Contract
            ? ($contract->template_snapshot['clauses'] ?? [])
            : (ContractTemplate::active()->first()?->clauses ?? []);

        return collect($clauses)
            ->filter(fn (array $clause): bool => ! empty($clause['is_active']))
            ->pluck('body')
            ->implode("\n");
    }

    /**
     * Shared validation rules for editable legal contract fields.
     * Client fields become required or nullable dynamically depending on active template placeholders.
     *
     * @return array<string, array<int, string>>
     */
    protected function contractDataRules(): array
    {
        $clausesText = $this->resolveActiveClausesText();
        $hasTemplate = $clausesText !== '';

        $requireName = ! $hasTemplate || str_contains($clausesText, '{{cliente_nombre}}');
        $requireCi = ! $hasTemplate || str_contains($clausesText, '{{cliente_ci}}');
        $requireAddress = ! $hasTemplate || str_contains($clausesText, '{{cliente_domicilio}}');
        $requireWhatsapp = ! $hasTemplate || str_contains($clausesText, '{{cliente_whatsapp}}');
        $requirePrice = ! $hasTemplate
            || str_contains($clausesText, '{{detalle_precio_servicios}}')
            || str_contains($clausesText, '{{precio_total}}');

        return [
            'contract_data' => ['required', 'array'],
            'contract_data.client_name' => [$requireName ? 'required' : 'nullable', 'string', 'max:500'],
            'contract_data.client_ci' => [$requireCi ? 'required' : 'nullable', 'string', 'max:255'],
            'contract_data.client_address' => [$requireAddress ? 'required' : 'nullable', 'string', 'max:500'],
            'contract_data.additional_clients' => ['nullable', 'array', 'max:10'],
            'contract_data.additional_clients.*.name' => [$requireName ? 'required' : 'nullable', 'string', 'max:255'],
            'contract_data.additional_clients.*.ci' => [$requireCi ? 'required' : 'nullable', 'string', 'max:100'],
            'contract_data.additional_clients.*.address' => [$requireAddress ? 'required' : 'nullable', 'string', 'max:500'],
            'contract_data.client_email' => ['nullable', 'email', 'max:150'],
            'contract_data.client_whatsapp' => [$requireWhatsapp ? 'required' : 'nullable', 'string', 'max:255'],
            'contract_data.project_focus' => ['nullable', 'array'],
            'contract_data.project_focus.*' => ['string', 'max:80'],
            'contract_data.price_text' => [$requirePrice ? 'required' : 'nullable', 'string', 'max:1000'],
            'contract_data.area_text' => ['nullable', 'string', 'max:1000'],
            'contract_data.tariff_text' => ['nullable', 'string', 'max:5000'],
            'contract_data.legal_date' => ['nullable', 'string', 'max:255'],
        ];
    }

    /**
     * Get the validation rules that apply to creating a new Contract.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $designation = $this->resolveDesignation();
        $eligibleServiceIds = $this->resolveEligibleServiceIds($designation);

        return array_merge([
            'designation_id' => ['required', 'integer', Rule::in($designation ? [$designation->id] : [])],
            'contract_number' => ['required', 'string', 'max:30', Rule::unique('contracts', 'contract_number')],
            'form_date' => ['required', 'date'],
            'service_ids' => ['required', 'array', 'min:1'],
            'service_ids.*' => ['required', 'integer', 'distinct', Rule::in($eligibleServiceIds)],
        ], $this->contractDataRules());
    }

    /**
     * Get custom attributes for validator errors.
     *
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'designation_id' => 'hoja de designación',
            'contract_number' => 'número de contrato',
            'form_date' => 'fecha del contrato',
            'service_ids' => 'servicios del contrato',
            'service_ids.*' => 'servicio',
            'contract_data.client_name' => 'nombre del cliente',
            'contract_data.client_ci' => 'cédula de identidad',
            'contract_data.client_address' => 'domicilio del cliente',
            'contract_data.additional_clients.*.name' => 'nombre del cliente adicional',
            'contract_data.additional_clients.*.ci' => 'cédula de identidad del cliente adicional',
            'contract_data.additional_clients.*.address' => 'domicilio del cliente adicional',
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
            'designation_id.required' => 'Debes indicar la Hoja de Designación de origen.',
            'designation_id.in' => 'La Hoja de Designación indicada no pertenece a esta cotización.',
            'contract_number.required' => 'El número de contrato es obligatorio.',
            'contract_number.unique' => 'Ya existe otro contrato registrado con ese número.',
            'contract_number.max' => 'El número de contrato no debe superar los 30 caracteres.',
            'contract_data.client_address.required' => 'El domicilio del cliente (según C.I.) es obligatorio.',
            'contract_data.additional_clients.*.name.required' => 'El nombre de cada cliente en la Cláusula 1.1 es obligatorio.',
            'contract_data.additional_clients.*.ci.required' => 'La Cédula de Identidad de cada cliente en la Cláusula 1.1 es obligatoria.',
            'contract_data.additional_clients.*.address.required' => 'El domicilio personal (según C.I.) de cada cliente en la Cláusula 1.1 es obligatorio.',
            'service_ids.required' => 'Debes seleccionar al menos un servicio para el contrato.',
            'service_ids.min' => 'Debes seleccionar al menos un servicio para el contrato.',
            'service_ids.*.in' => 'Uno de los servicios no pertenece a esta Hoja de Designación o ya fue incluido en otro contrato.',
            'service_ids.*.distinct' => 'No puedes repetir el mismo servicio en el contrato.',
            'form_date.required' => 'La fecha del contrato es obligatoria.',
            'form_date.date' => 'La fecha del contrato no tiene un formato válido.',
        ];
    }
}
