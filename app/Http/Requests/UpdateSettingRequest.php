<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateSettingRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        if ($this->route('key') === 'quote_total_formula') {
            return [
                'value' => ['required', 'string', 'max:500'],
            ];
        }

        return [
            'value' => ['nullable', 'string', 'max:255'],
        ];
    }

    /**
     * Get custom attributes for validator errors.
     *
     * @return array<string, string>
     */
    public function attributes(): array
    {
        if ($this->route('key') === 'quote_total_formula') {
            return [
                'value' => 'fórmula del total',
            ];
        }

        return [
            'value' => 'valor de configuración',
        ];
    }

    /**
     * Get the error messages for the defined validation rules.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        if ($this->route('key') === 'quote_total_formula') {
            return [
                'value.required' => 'La expresión de la fórmula es obligatoria.',
                'value.string' => 'La fórmula debe ser una cadena de texto válida.',
                'value.max' => 'La fórmula no puede exceder los 500 caracteres.',
            ];
        }

        return [
            'value.string' => 'El valor de configuración debe ser una cadena de texto válida.',
            'value.max' => 'El valor de configuración no puede exceder los 255 caracteres.',
        ];
    }
}
