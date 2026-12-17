<?php

namespace App\Http\Requests;

use App\Models\Designation;
use App\Models\Quote;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateDesignationRequest extends StoreDesignationRequest
{
    /**
     * Determine if the user is authorized to update this designation.
     */
    public function authorize(): bool
    {
        $user = $this->user();
        /** @var Quote|null $quote */
        $quote = $this->route('quote');
        /** @var Designation|null $designation */
        $designation = $this->route('designation');

        if (! $user || ! $quote || ! ($designation instanceof Designation)) {
            return false;
        }

        $designation->loadMissing('initialForm:id,quote_id');

        return (int) $designation->initialForm?->quote_id === (int) $quote->id
            && ($user->isAdmin() || $quote->seller_id === $user->id);
    }

    /**
     * Get the validation rules for updating an existing Designation.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        /** @var Designation|null $designation */
        $designation = $this->route('designation');
        $eligibleServiceIds = $this->resolveEligibleServiceIds($designation?->initialForm, $designation);

        return [
            'form_date' => ['required', 'date'],
            'services' => ['required', 'array', 'min:1'],
            'services.*.service_id' => ['required', 'integer', 'distinct', Rule::in($eligibleServiceIds)],
            'services.*.project_type' => ['required', 'string', 'max:255'],
        ];
    }

    /**
     * Validaciones extra exclusivas de edición:
     * 1) Impide quitar un servicio de la Designación si ya tiene Contrato emitido.
     * 2) Impide modificar su tipo de proyecto si ya tiene Contrato emitido.
     */
    public function withValidator(Validator $validator): void
    {
        /** @var Designation|null $designation */
        $designation = $this->route('designation');
        if (! ($designation instanceof Designation)) {
            return;
        }

        $validator->after(function (Validator $validator) use ($designation) {
            // 1. Traer solo los servicios de esta Designación que ya tienen fila en contract_services.
            $contractedServices = $designation->services()
                ->whereHas('contractService')
                ->with('service:id,name')
                ->get();

            if ($contractedServices->isEmpty()) {
                return;
            }

            // 2. Indexar por service_id lo enviado desde React para comparar en O(1).
            $submittedByServiceId = collect($this->input('services', []))
                ->keyBy(fn ($item) => (int) ($item['service_id'] ?? 0));

            foreach ($contractedServices as $row) {
                $serviceId = (int) $row->service_id;
                $name = $row->service?->name ?? "Servicio #{$serviceId}";
                $submitted = $submittedByServiceId->get($serviceId);

                // 3. Si el servicio contratado no vino en el envío, intentaron quitarlo -> bloquear.
                if (! $submitted) {
                    $validator->errors()->add(
                        'services',
                        "No puedes quitar «{$name}» porque ya cuenta con un Contrato emitido."
                    );
                    continue;
                }

                // 4. Si intentaron cambiar el tipo de proyecto de un servicio contratado -> bloquear.
                if (trim((string) ($submitted['project_type'] ?? '')) !== (string) $row->project_type) {
                    $validator->errors()->add(
                        'services',
                        "No puedes modificar el tipo de proyecto de «{$name}» porque ya cuenta con un Contrato emitido."
                    );
                }
            }
        });
    }
}
