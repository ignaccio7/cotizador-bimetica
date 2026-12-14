<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Contract extends Model
{
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'initial_form_id',
        'designation_id',
        'contract_template_id',
        'contract_number',
        'issue_date',
        'contract_data',
        'template_snapshot',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'issue_date' => 'date:Y-m-d',
            'contract_data' => 'array',
            'template_snapshot' => 'array',
        ];
    }

    /**
     * Get the parent initial form that owns this contract.
     */
    public function initialForm(): BelongsTo
    {
        return $this->belongsTo(InitialForm::class);
    }

    /**
     * Get the originating designation sheet from which this contract was launched, if any.
     */
    public function designation(): BelongsTo
    {
        return $this->belongsTo(Designation::class);
    }

    /**
     * Get the template used to initialize this contract, if still present.
     */
    public function template(): BelongsTo
    {
        return $this->belongsTo(ContractTemplate::class, 'contract_template_id');
    }

    /**
     * Get the services included in this contract.
     */
    public function services(): HasMany
    {
        return $this->hasMany(ContractService::class)->orderBy('id');
    }

    /**
     * Generate the next annual correlative contract number (e.g. 001/2026).
     */
    public static function generateNextNumber(): string
    {
        $year = date('Y');
        $suffix = '/'.$year;

        $lastSequence = static::where('contract_number', 'like', '%'.$suffix)
            ->pluck('contract_number')
            ->map(fn (string $number) => (int) explode('/', $number)[0])
            ->max() ?? 0;

        return sprintf('%03d/%s', $lastSequence + 1, $year);
    }
}
