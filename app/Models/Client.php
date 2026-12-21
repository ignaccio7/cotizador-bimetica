<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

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
    ];

    /**
     * Normalize a client C.I. value (collapse spaces, uppercase extensions like "10918766 LP", empty -> null).
     */
    public static function normalizeCi(?string $ci): ?string
    {
        $clean = preg_replace('/\s+/', ' ', trim((string) $ci));

        return ($clean !== null && $clean !== '') ? mb_strtoupper($clean, 'UTF-8') : null;
    }

    /**
     * Get all quotes in which this client participates (primary or co-owner).
     */
    public function quotes(): BelongsToMany
    {
        return $this->belongsToMany(Quote::class, 'client_quote')
            ->withPivot('position')
            ->withTimestamps();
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
