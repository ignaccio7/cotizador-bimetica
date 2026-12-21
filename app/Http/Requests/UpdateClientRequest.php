<?php

namespace App\Http\Requests;

use App\Models\Client;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateClientRequest extends FormRequest
{
    /**
     * Determine if the authenticated user is allowed to update this client.
     */
    public function authorize(): bool
    {
        $user = $this->user();
        /** @var Client|null $client */
        $client = $this->route('client');

        if (! $user || ! $client instanceof Client) {
            return false;
        }

        return $user->isAdmin()
            || $client->quotes()->where('seller_id', $user->id)->exists();
    }

    /**
     * Normalize C.I. before validation so extensions/spaces are consistent and empty becomes null.
     */
    protected function prepareForValidation(): void
    {
        if ($this->has('ci')) {
            $this->merge([
                'ci' => Client::normalizeCi($this->input('ci')),
            ]);
        }
    }

    /**
     * Get the validation rules that apply to updating a client.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        /** @var Client|null $client */
        $client = $this->route('client');

        return [
            'full_name' => ['required', 'string', 'max:150'],
            'ci' => ['nullable', 'string', 'max:30', Rule::unique('clients', 'ci')->ignore($client?->id)],
            'phone' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:255'],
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
            'full_name' => 'nombre completo',
            'ci' => 'cédula de identidad',
            'phone' => 'celular / teléfono',
            'address' => 'dirección',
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
            'full_name.required' => 'El nombre completo del cliente es obligatorio.',
            'ci.unique' => 'Ya existe otro cliente registrado con esa Cédula de Identidad.',
            'ci.max' => 'La Cédula de Identidad no debe superar los 30 caracteres.',
            'phone.max' => 'El número de teléfono no debe superar los 30 caracteres.',
        ];
    }
}
