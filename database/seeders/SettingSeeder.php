<?php

namespace Database\Seeders;

use App\Models\Setting;
use Illuminate\Database\Seeder;

class SettingSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        Setting::updateOrCreate(
            ['key' => 'quote_total_formula'],
            [
                'value' => 'services_subtotal - (services_subtotal * (discount / 100))',
                'type' => 'formula',
                'label' => 'Fórmula del Total de Cotización',
                'description' => 'Expresión matemática para calcular el monto final acordado de la cotización.',
            ]
        );

        Setting::updateOrCreate(
            ['key' => 'quote_client_parameter_group'],
            [
                'value' => 'viatico',
                'type' => 'string',
                'label' => 'Parámetro Obligatorio en Ficha del Cliente',
                'description' => 'Grupo de parámetro global que se muestra como campo obligatorio dentro de la Ficha del Cliente (ej. Lugar del Proyecto).',
            ]
        );

        Setting::updateOrCreate(
            ['key' => 'quote_service_info_parameter_group'],
            [
                'value' => 'modalidad_pago',
                'type' => 'string',
                'label' => 'Columna Informativa al Final de Servicios',
                'description' => 'Grupo de parámetro de servicio mostrado como columna comercial al final de cada servicio sin alterar su subtotal (ej. Modalidad de Pago).',
            ]
        );

        Setting::updateOrCreate(
            ['key' => 'quote_project_type_parameter_group'],
            [
                'value' => 'project_category',
                'type' => 'string',
                'label' => 'Parámetro de Tipo / Categoría del Proyecto',
                'description' => 'Grupo de parámetro global usado para prellenar y listar las opciones de Tipo de Proyecto en la Hoja de Designación (ej. Categoría del Proyecto).',
            ]
        );

        Setting::firstOrCreate(
            ['key' => 'quote_bank_accounts'],
            [
                'value' => json_encode([
                    'holder' => 'BIMETICA S.R.L.',
                    'accounts' => [
                        ['bank' => 'Banco Unión (Bs.):', 'number' => '100000458921 (Cta. Cte.)'],
                        ['bank' => 'Banco BCP (Bs.):', 'number' => '201-5098234-3-12 (Cta. Ahorros)'],
                    ],
                ], JSON_UNESCAPED_UNICODE),
                'type' => 'json',
                'label' => 'Cuentas Bancarias Habilitadas',
                'description' => 'Titular y cuentas bancarias mostradas en el pie de las cotizaciones.',
            ]
        );

        Setting::firstOrCreate(
            ['key' => 'quote_payment_qr'],
            [
                'value' => json_encode([
                    'title' => 'QR SIMPLE',
                    'subtitle' => 'Bimetica S.R.L.',
                    'image_base64' => null,
                ], JSON_UNESCAPED_UNICODE),
                'type' => 'json',
                'label' => 'Pago QR / Transferencia',
                'description' => 'Imagen privada del código QR (Base64) y textos mostrados en la cotización.',
            ]
        );

        Setting::firstOrCreate(
            ['key' => 'quote_advisor_signature'],
            [
                'value' => json_encode([
                    'title' => 'FIRMA ASESOR COMERCIAL',
                    'phone' => '71212168',
                ], JSON_UNESCAPED_UNICODE),
                'type' => 'json',
                'label' => 'Firma de Asesor Comercial',
                'description' => 'Título de firma y celular corporativo del pie de cotización.',
            ]
        );
    }
}

