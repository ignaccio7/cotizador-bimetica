<?php

namespace App\Http\Requests;

use App\Models\Quote;
use Illuminate\Foundation\Http\FormRequest;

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
            'additional_clients.*.full_name' => ['required', 'string', 'max:150'],
            'additional_clients.*.phone' => ['nullable', 'string', 'max:30'],
            'additional_clients.*.ci' => ['nullable', 'string', 'max:30'],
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
