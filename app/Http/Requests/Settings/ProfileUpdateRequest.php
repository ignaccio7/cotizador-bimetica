<?php

namespace App\Http\Requests\Settings;

use App\Concerns\ProfileValidationRules;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class ProfileUpdateRequest extends FormRequest
{
    use ProfileValidationRules;

    /**
     * Normalize username to lowercase and blank email to null.
     */
    protected function prepareForValidation(): void
    {
        if ($this->has('name') && is_string($this->input('name'))) {
            $this->merge(['name' => trim($this->input('name'))]);
        }

        if ($this->has('username') && is_string($this->input('username'))) {
            $this->merge(['username' => strtolower(trim($this->input('username')))]);
        }

        if ($this->has('email')) {
            $email = is_string($this->input('email')) ? strtolower(trim($this->input('email'))) : '';
            $this->merge(['email' => $email !== '' ? $email : null]);
        }

        if ($this->has('phone')) {
            $phone = is_string($this->input('phone')) ? trim($this->input('phone')) : '';
            $this->merge(['phone' => $phone !== '' ? $phone : null]);
        }
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return $this->profileRules($this->user()->id);
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'username.required' => 'El nombre de usuario es obligatorio.',
            'username.min' => 'El usuario debe tener al menos 3 caracteres.',
            'username.max' => 'El usuario no puede superar los 50 caracteres.',
            'username.regex' => 'El usuario solo puede contener letras minúsculas, números, puntos, guiones y guion bajo (sin espacios).',
            'username.unique' => 'Este nombre de usuario ya se encuentra registrado.',
            'email.email' => 'Debes ingresar un correo electrónico válido.',
            'email.unique' => 'Este correo electrónico ya se encuentra registrado.',
            'phone.max' => 'El número de celular no puede superar los 30 caracteres.',
        ];
    }
}
