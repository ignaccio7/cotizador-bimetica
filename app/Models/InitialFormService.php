<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class InitialFormService extends Model
{
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'initial_form_id',
        'quote_service_id',
        'service_id',
        'service_code',
        'real_amount',
        'agreed_amount',
        'discount_applied',
        'payment_method',
        'invoice_type',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'real_amount' => 'decimal:2',
            'agreed_amount' => 'decimal:2',
            'discount_applied' => 'decimal:2',
        ];
    }

    /**
     * Get the parent InitialForm that owns this contracted service row.
     */
    public function initialForm(): BelongsTo
    {
        return $this->belongsTo(InitialForm::class);
    }

    /**
     * Get the original quoted service snapshot, if still present.
     */
    public function quoteService(): BelongsTo
    {
        return $this->belongsTo(QuoteService::class);
    }

    /**
     * Get the service catalog definition.
     */
    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    /**
     * Get the designation service row referencing this formalized service, if any.
     */
    public function designationService(): HasOne
    {
        return $this->hasOne(DesignationService::class);
    }

    /**
     * Generate the next annual correlative suggested service code (e.g. 0001/2026).
     */
    public static function generateNextCode(int $offset = 0): string
    {
        $year = date('Y');
        $suffix = '/'.$year;

        $lastSequence = static::where('service_code', 'like', '%'.$suffix)
            ->pluck('service_code')
            ->map(fn (string $code) => (int) explode('/', $code)[0])
            ->max() ?? 0;

        return sprintf('%04d/%s', $lastSequence + 1 + $offset, $year);
    }
}
