<?php

namespace App\Http\Requests;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateUserRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation(): void
    {
        if ($this->has('username') && is_string($this->input('username'))) {
            $this->merge([
                'username' => strtolower(trim($this->input('username'))),
            ]);
        }

        if ($this->has('email')) {
            $email = is_string($this->input('email')) ? strtolower(trim($this->input('email'))) : '';
            $this->merge([
                'email' => $email !== '' ? $email : null,
            ]);
        }

        if ($this->has('phone')) {
            $phone = is_string($this->input('phone')) ? trim($this->input('phone')) : '';
            $this->merge([
                'phone' => $phone !== '' ? $phone : null,
            ]);
        }

        if ($this->has('name') && is_string($this->input('name'))) {
            $this->merge([
                'name' => trim($this->input('name')),
            ]);
        }
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $user = $this->route('user');
        $userId = $user instanceof User ? $user->id : ($user ?? $this->route('id') ?? $this->id);

        return [
            'name' => ['required', 'string', 'max:255'],
            'username' => [
                'required',
                'string',
                'min:3',
                'max:50',
                'regex:/^[a-z0-9._-]+$/',
                Rule::unique('users', 'username')->ignore($userId),
            ],
            'email' => [
                'nullable',
                'string',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($userId),
            ],
            'phone' => ['nullable', 'string', 'max:30'],
            'role' => ['required', 'string', Rule::in([User::ROLE_ADMIN, User::ROLE_SELLER])],
            'password' => ['nullable', 'string', 'min:8'],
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
            'name.required' => 'El nombre del usuario es obligatorio.',
            'name.max' => 'El nombre no puede superar los 255 caracteres.',
            'username.required' => 'El nombre de usuario es obligatorio.',
            'username.min' => 'El usuario debe tener al menos 3 caracteres.',
            'username.max' => 'El usuario no puede superar los 50 caracteres.',
            'username.regex' => 'El usuario solo permite minúsculas, números, puntos, guiones y guion bajo (sin espacios).',
            'username.unique' => 'Este nombre de usuario ya se encuentra registrado por otro usuario.',
            'email.email' => 'Debes ingresar un correo electrónico válido.',
            'email.unique' => 'Este correo electrónico ya se encuentra registrado por otro usuario.',
            'phone.max' => 'El número de celular no puede superar los 30 caracteres.',
            'role.required' => 'Debes seleccionar un rol para el usuario.',
            'role.in' => 'El rol seleccionado no es válido. Solo se permite Administrador o Vendedor.',
            'password.min' => 'La contraseña debe tener al menos 8 caracteres.',
        ];
    }
}
