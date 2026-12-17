<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;

class InitialForm extends Model
{
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'quote_id',
        'project_address',
        'form_date',
        'discount_applied',
        'agreed_amount',
        'extra_data',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'form_date' => 'date:Y-m-d',
            'discount_applied' => 'decimal:2',
            'agreed_amount' => 'decimal:2',
            'extra_data' => 'array',
        ];
    }

    /**
     * Get the quote associated with this initial form.
     */
    public function quote(): BelongsTo
    {
        return $this->belongsTo(Quote::class);
    }

    /**
     * Get the individual contracted services recorded in this initial form.
     */
    public function services(): HasMany
    {
        return $this->hasMany(InitialFormService::class)->orderBy('id');
    }

    /**
     * Get the designation sheets opened from this initial form.
     */
    public function designations(): HasMany
    {
        return $this->hasMany(Designation::class)->orderBy('id');
    }

    /**
     * Get all contracts generated through the designations of this initial form.
     */
    public function contracts(): HasManyThrough
    {
        return $this->hasManyThrough(Contract::class, Designation::class)->orderBy('contracts.id');
    }
}
