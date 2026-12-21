<?php

namespace App\Http\Requests;

use App\Models\Client;
use App\Models\Quote;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class UpdateQuoteClientsRequest extends FormRequest
{
    /**
     * Determine if the authenticated user is allowed to manage clients for this quote.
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
     * Get the validation rules that apply to updating quote client/co-owners.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'full_name' => ['required', 'string', 'max:150'],
            'phone' => ['nullable', 'string', 'max:30'],
            'ci' => ['nullable', 'string', 'max:30'],
            'additional_clients' => ['nullable', 'array', 'max:10'],
            'additional_clients.*.id' => ['nullable', 'integer', 'exists:clients,id'],
            'additional_clients.*.full_name' => ['required', 'string', 'max:150'],
            'additional_clients.*.phone' => ['nullable', 'string', 'max:30'],
            'additional_clients.*.ci' => ['nullable', 'string', 'max:30'],
        ];
    }

    /**
     * Validate normalized C.I. uniqueness across all owners of this quote.
     */
    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            /** @var Quote|null $quote */
            $quote = $this->route('quote');
            if (! $quote instanceof Quote) {
                return;
            }

            $existingCoOwners = $quote->clients()
                ->where('clients.id', '!=', $quote->client_id)
                ->get()
                ->values();

            $seenCis = [];

            // 1. Verificar C.I. del propietario principal
            $primaryCi = Client::normalizeCi($this->input('ci'));
            if ($primaryCi !== null) {
                $seenCis[$primaryCi] = 'ci';
                $existsOther = Client::where('ci', $primaryCi)
                    ->where('id', '!=', $quote->client_id)
                    ->exists();
                if ($existsOther) {
                    $validator->errors()->add('ci', 'Ya existe otro cliente registrado con esa Cédula de Identidad.');
                }
            }

            // 2. Verificar C.I. de cada copropietario
            $extras = $this->input('additional_clients', []);
            if (! is_array($extras)) {
                return;
            }

            foreach ($extras as $idx => $extra) {
                if (! is_array($extra)) {
                    continue;
                }
                $extraCi = Client::normalizeCi($extra['ci'] ?? null);
                if ($extraCi === null) {
                    continue;
                }

                $field = "additional_clients.{$idx}.ci";
                if (isset($seenCis[$extraCi])) {
                    $validator->errors()->add($field, 'No puedes repetir el mismo C.I. en dos propietarios de la misma cotización.');
                    continue;
                }
                $seenCis[$extraCi] = $field;

                $ownId = (int) ($extra['id'] ?? ($existingCoOwners->get($idx)?->id ?? 0));
                $existsOther = Client::where('ci', $extraCi)
                    ->when($ownId > 0, fn ($q) => $q->where('id', '!=', $ownId))
                    ->exists();

                if ($existsOther) {
                    $validator->errors()->add($field, 'Ya existe otro cliente registrado con esa Cédula de Identidad.');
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
            'full_name' => 'nombre del propietario principal',
            'phone' => 'celular del propietario principal',
            'ci' => 'C.I. del propietario principal',
            'additional_clients' => 'clientes adicionales',
            'additional_clients.*.full_name' => 'nombre del cliente adicional',
            'additional_clients.*.phone' => 'celular del cliente adicional',
            'additional_clients.*.ci' => 'C.I. del cliente adicional',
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
            'full_name.required' => 'El nombre del propietario principal es obligatorio.',
            'additional_clients.*.full_name.required' => 'Cada cliente adicional debe tener su nombre completo.',
        ];
    }
}
