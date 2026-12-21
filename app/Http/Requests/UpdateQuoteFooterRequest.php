<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateQuoteFooterRequest extends FormRequest
{
    /**
     * Only administrators can update global quote footer settings.
     */
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() === true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'bank_holder' => ['required', 'string', 'max:120'],
            'bank_accounts' => ['nullable', 'array', 'max:10'],
            'bank_accounts.*.bank' => ['required', 'string', 'max:80'],
            'bank_accounts.*.number' => ['required', 'string', 'max:100'],
            'qr_title' => ['required', 'string', 'max:80'],
            'qr_subtitle' => ['nullable', 'string', 'max:120'],
            'qr_image' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:512'],
            'remove_qr_image' => ['nullable', 'boolean'],
            'signature_title' => ['required', 'string', 'max:80'],
            'signature_phone' => ['nullable', 'string', 'max:30'],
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
            'bank_holder' => 'titular de las cuentas',
            'bank_accounts.*.bank' => 'nombre del banco',
            'bank_accounts.*.number' => 'número / tipo de cuenta',
            'qr_title' => 'título del QR',
            'qr_subtitle' => 'subtítulo del QR',
            'qr_image' => 'imagen del código QR',
            'signature_title' => 'título de firma',
            'signature_phone' => 'celular corporativo',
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
            'bank_holder.required' => 'El titular de las cuentas bancarias es obligatorio.',
            'bank_accounts.*.bank.required' => 'Cada cuenta debe tener el nombre del banco.',
            'bank_accounts.*.number.required' => 'Cada cuenta debe tener su número o detalle.',
            'qr_title.required' => 'El título del bloque QR es obligatorio.',
            'qr_image.image' => 'El archivo del QR debe ser una imagen válida.',
            'qr_image.mimes' => 'La imagen del QR debe estar en formato PNG, JPG o WEBP.',
            'qr_image.max' => 'La imagen del QR no debe superar los 512 KB (recomendado 300×300 a 500×500 px).',
            'signature_title.required' => 'El título de la firma es obligatorio.',
        ];
    }
}
