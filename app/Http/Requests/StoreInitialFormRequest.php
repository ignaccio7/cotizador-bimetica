<?php

namespace App\Http\Requests;

use App\Models\Client;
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
            'services.*.discount_applied' => ['required', 'integer', 'min:0', 'max:100'],
            'services.*.payment_method' => ['required', 'string', 'max:100'],
            'services.*.invoice_type' => ['required', 'string', Rule::in(self::INVOICE_TYPES)],
            'client_ci' => ['nullable', 'string', 'max:30'],
            'additional_client_cis' => ['nullable', 'array', 'max:10'],
            'additional_client_cis.*' => ['nullable', 'string', 'max:30'],
            'project_address' => ['required', 'string', 'max:500'],
            'advertising_channel' => ['required', 'string', Rule::in(self::ADVERTISING_CHANNELS)],
            'attention_type' => ['required', 'string', Rule::in(self::ATTENTION_TYPES)],
            'form_date' => ['required', 'date'],
            'project_condition' => ['required', 'string', Rule::in(self::PROJECT_CONDITIONS)],
        ];
    }

    /**
     * Validaciones extra que se ejecutan automáticamente al actualizar un Formulario Inicial:
     * 1) Impide quitar un servicio si ya tiene Hoja de Designación.
     * 2) Impide modificar sus campos (código, descuento, modalidad o emisión) si ya tiene Contrato.
     */
    public function withValidator(Validator $validator): void
    {
        /** @var Quote|null $quote */
        $quote = $this->route('quote');
        /** @var InitialForm|null $currentForm */
        $currentForm = $this->route('initialForm');

        $validator->after(function (Validator $validator) use ($quote, $currentForm) {
            // A. Validar unicidad de C.I. (principal y copropietarios) contra la tabla clients
            if ($quote instanceof Quote) {
                $orderedClients = $quote->clients()->get()->values();
                $primaryClientId = (int) ($orderedClients->get(0)?->id ?? $quote->client_id ?? 0);
                $seenCis = [];

                $primaryCi = Client::normalizeCi($this->input('client_ci'));
                if ($primaryCi !== null) {
                    $seenCis[$primaryCi] = 'client_ci';
                    $existsOther = Client::where('ci', $primaryCi)
                        ->when($primaryClientId > 0, fn ($q) => $q->where('id', '!=', $primaryClientId))
                        ->exists();
                    if ($existsOther) {
                        $validator->errors()->add('client_ci', 'Ya existe otro cliente registrado con esa Cédula de Identidad.');
                    }
                }

                $extraCis = $this->input('additional_client_cis', []);
                if (is_array($extraCis)) {
                    foreach ($extraCis as $idx => $rawCi) {
                        $normalized = Client::normalizeCi(is_string($rawCi) ? $rawCi : null);
                        if ($normalized === null) {
                            continue;
                        }
                        $field = "additional_client_cis.{$idx}";
                        if (isset($seenCis[$normalized])) {
                            $validator->errors()->add($field, 'No puedes repetir el mismo C.I. en dos propietarios.');
                            continue;
                        }
                        $seenCis[$normalized] = $field;

                        $coOwnerId = (int) ($orderedClients->get($idx + 1)?->id ?? 0);
                        $existsOther = Client::where('ci', $normalized)
                            ->when($coOwnerId > 0, fn ($q) => $q->where('id', '!=', $coOwnerId))
                            ->exists();
                        if ($existsOther) {
                            $validator->errors()->add($field, 'Ya existe otro cliente registrado con esa Cédula de Identidad.');
                        }
                    }
                }
            }

            if (! $currentForm instanceof InitialForm) {
                return;
            }

            // B. Traer solo los servicios de este Formulario Inicial que ya tienen Designación,
            //    cargando el nombre del servicio y (si existe) su fila hija en contract_services.
            $designatedServices = $currentForm->services()
                ->whereHas('designationService')
                ->with(['service:id,name', 'designationService.contractService:id,designation_service_id'])
                ->get();

            if ($designatedServices->isEmpty()) {
                return;
            }

            // 2. Indexar por service_id lo que envió el usuario desde el formulario para buscarlo rápido.
            $submittedByServiceId = collect($this->input('services', []))
                ->keyBy(fn ($item) => (int) ($item['service_id'] ?? 0));

            foreach ($designatedServices as $row) {
                $serviceId = (int) $row->service_id;
                $name = $row->service?->name ?? "Servicio #{$serviceId}";
                $submitted = $submittedByServiceId->get($serviceId);

                // 3. Si el servicio ya designado NO vino en el envío, el usuario intentó quitarlo -> bloquear.
                if (! $submitted) {
                    $validator->errors()->add(
                        'services',
                        "No puedes quitar «{$name}» porque ya está incluido en una Hoja de Designación."
                    );
                    continue;
                }

                // 4. Si además esa Designación ya tiene Contrato emitido, comparar cada campo contra BD;
                //    si alguno cambió, rechazar la edición de esa fila para no desfasar el Contrato.
                if ($row->designationService?->contractService !== null) {
                    $hasModifiedContractedRow =
                        trim((string) ($submitted['service_code'] ?? '')) !== (string) $row->service_code
                        || (int) ($submitted['discount_applied'] ?? 0) !== (int) round((float) $row->discount_applied)
                        || trim((string) ($submitted['payment_method'] ?? '')) !== (string) $row->payment_method
                        || (string) ($submitted['invoice_type'] ?? '') !== (string) $row->invoice_type;

                    if ($hasModifiedContractedRow) {
                        $validator->errors()->add(
                            'services',
                            "No puedes modificar los datos de «{$name}» porque ya cuenta con un Contrato emitido."
                        );
                    }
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
            'additional_client_cis.*' => 'carnet de identidad del cliente',
            'project_address' => 'ubicación del proyecto',
            'advertising_channel' => 'canal de publicidad',
            'attention_type' => 'tipo de atención',
            'form_date' => 'fecha del formulario',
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
            'services.*.discount_applied.integer' => 'El descuento debe ser un número entero sin decimales (0 a 100%).',
            'services.*.discount_applied.min' => 'El descuento no puede ser menor a 0%.',
            'services.*.discount_applied.max' => 'El descuento no puede superar el 100%.',
            'services.*.payment_method.required' => 'Debe indicar la modalidad de pago en cada servicio.',
            'services.*.payment_method.max' => 'La modalidad de pago no debe superar los 100 caracteres.',
            'services.*.invoice_type.required' => 'Debe seleccionar el tipo de emisión en cada servicio.',
            'services.*.invoice_type.in' => 'El tipo de emisión debe ser Factura o Recibo.',
            'client_ci.max' => 'El carnet de identidad no debe superar los 30 caracteres.',
            'project_address.required' => 'La ubicación del proyecto es obligatoria.',
            'advertising_channel.required' => 'Debe seleccionar el canal de publicidad.',
            'advertising_channel.in' => 'El canal de publicidad seleccionado no es válido.',
            'attention_type.required' => 'Debe seleccionar el tipo de atención.',
            'attention_type.in' => 'El tipo de atención seleccionado no es válido.',
            'form_date.required' => 'La fecha del formulario es obligatoria.',
            'form_date.date' => 'La fecha del formulario no tiene un formato válido.',
            'project_condition.required' => 'Debe seleccionar la condición del proyecto.',
            'project_condition.in' => 'La condición del proyecto debe ser Dentro de Norma o Fuera de Norma.',
        ];
    }
}
