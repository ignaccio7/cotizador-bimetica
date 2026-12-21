<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Setting extends Model
{
    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'key',
        'value',
        'type',
        'label',
        'description',
    ];

    /**
     * Retrieve a setting value by key with optional fallback default.
     */
    public static function get(string $key, ?string $default = null): ?string
    {
        return static::where('key', $key)->value('value') ?? $default;
    }

    /**
     * Set or update a setting value by key.
     */
    public static function set(string $key, ?string $value, ?string $label = null, ?string $type = 'string'): void
    {
        static::updateOrCreate(
            ['key' => $key],
            array_filter([
                'value' => $value,
                'label' => $label,
                'type' => $type,
            ], fn ($v) => $v !== null)
        );
    }

    /**
     * Retrieve the normalized configuration for the Quote footer (Bank Accounts, Private QR, Signature).
     *
     * @return array{
     *     bank_holder: string,
     *     bank_accounts: list<array{bank: string, number: string}>,
     *     qr_title: string,
     *     qr_subtitle: string,
     *     qr_image_base64: string|null,
     *     signature_title: string,
     *     signature_phone: string
     * }
     */
    public static function getQuoteFooterConfig(): array
    {
        $rows = static::whereIn('key', [
            'quote_bank_accounts',
            'quote_payment_qr',
            'quote_advisor_signature',
        ])->pluck('value', 'key');

        $banksRaw = json_decode((string) ($rows['quote_bank_accounts'] ?? ''), true);
        $qrRaw = json_decode((string) ($rows['quote_payment_qr'] ?? ''), true);
        $sigRaw = json_decode((string) ($rows['quote_advisor_signature'] ?? ''), true);

        $defaultAccounts = [
            ['bank' => 'Banco Unión (Bs.):', 'number' => '100000458921 (Cta. Cte.)'],
            ['bank' => 'Banco BCP (Bs.):', 'number' => '201-5098234-3-12 (Cta. Ahorros)'],
        ];

        $accounts = is_array($banksRaw) && array_key_exists('accounts', $banksRaw) && is_array($banksRaw['accounts'])
            ? array_values(array_map(fn ($item) => [
                'bank' => trim((string) ($item['bank'] ?? '')),
                'number' => trim((string) ($item['number'] ?? '')),
            ], array_filter($banksRaw['accounts'], fn ($item) => is_array($item))))
            : $defaultAccounts;

        $imageBase64 = is_array($qrRaw) && is_string($qrRaw['image_base64'] ?? null) && str_starts_with($qrRaw['image_base64'], 'data:image/')
            ? $qrRaw['image_base64']
            : null;

        return [
            'bank_holder' => is_array($banksRaw) && isset($banksRaw['holder'])
                ? (string) $banksRaw['holder']
                : 'BIMETICA S.R.L.',
            'bank_accounts' => $accounts,
            'qr_title' => is_array($qrRaw) && isset($qrRaw['title'])
                ? (string) $qrRaw['title']
                : 'QR SIMPLE',
            'qr_subtitle' => is_array($qrRaw) && isset($qrRaw['subtitle'])
                ? (string) $qrRaw['subtitle']
                : 'Bimetica S.R.L.',
            'qr_image_base64' => $imageBase64,
            'signature_title' => is_array($sigRaw) && isset($sigRaw['title'])
                ? (string) $sigRaw['title']
                : 'FIRMA ASESOR COMERCIAL',
            'signature_phone' => is_array($sigRaw) && isset($sigRaw['phone'])
                ? (string) $sigRaw['phone']
                : '71212168',
        ];
    }
}

