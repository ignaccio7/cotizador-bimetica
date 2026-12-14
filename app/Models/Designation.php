<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Designation extends Model
{
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'quote_id',
        'initial_form_id',
        'contract_date',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'contract_date' => 'date:Y-m-d',
        ];
    }

    /**
     * Get the quote associated with this designation.
     */
    public function quote(): BelongsTo
    {
        return $this->belongsTo(Quote::class);
    }

    /**
     * Get the originating initial form from which this designation was launched, if any.
     */
    public function initialForm(): BelongsTo
    {
        return $this->belongsTo(InitialForm::class);
    }

    /**
     * Get the services assigned in this designation sheet.
     */
    public function services(): HasMany
    {
        return $this->hasMany(DesignationService::class)->orderBy('id');
    }

    /**
     * Get the contracts launched from this designation sheet.
     */
    public function contracts(): HasMany
    {
        return $this->hasMany(Contract::class)->orderBy('id');
    }
}
