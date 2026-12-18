<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Client extends Model
{
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'code',
        'full_name',
        'ci',
        'phone',
        'address',
        'additional_clients',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'additional_clients' => 'array',
        ];
    }

    /**
     * Normalize and filter additional co-owner entries before persisting.
     *
     * @return list<array{full_name: string, phone: string|null, ci: string|null}>
     */
    public static function sanitizeAdditionalClients(mixed $items): array
    {
        if (! is_array($items)) {
            return [];
        }

        $clean = [];
        foreach ($items as $item) {
            if (! is_array($item)) {
                continue;
            }
            $name = trim((string) ($item['full_name'] ?? ''));
            if ($name === '') {
                continue;
            }
            $phone = trim((string) ($item['phone'] ?? ''));
            $ci = trim((string) ($item['ci'] ?? ''));
            $clean[] = [
                'full_name' => $name,
                'phone' => $phone !== '' ? $phone : null,
                'ci' => $ci !== '' ? $ci : null,
            ];
        }

        return $clean;
    }

    /**
     * Get the quotes for this client.
     */
    public function quotes(): HasMany
    {
        return $this->hasMany(Quote::class);
    }

    /**
     * Generate the next annual correlative client code (e.g. 001/2026).
     */
    public static function generateNextCode(): string
    {
        $year = date('Y');
        $suffix = '/'.$year;

        $lastSequence = static::where('code', 'like', '%'.$suffix)
            ->pluck('code')
            ->map(fn (string $code) => (int) explode('/', $code)[0])
            ->max() ?? 0;

        return sprintf('%03d/%s', $lastSequence + 1, $year);
    }
}
