<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;

class Quote extends Model
{
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'code',
        'client_id',
        'seller_id',
        'status',
        'filled_parameters',
        'filled_settings',
        'total_amount',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'filled_parameters' => 'array',
            'filled_settings' => 'array',
            'total_amount' => 'decimal:2',
        ];
    }

    /**
     * Get the client for this quote.
     */
    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    /**
     * Get the seller (user) for this quote.
     */
    public function seller(): BelongsTo
    {
        return $this->belongsTo(User::class, 'seller_id');
    }

    /**
     * Get the floor groups (tables) for this quote.
     */
    public function floorGroups(): HasMany
    {
        return $this->hasMany(QuoteFloorGroup::class);
    }

    /**
     * Get the active services in this quote.
     */
    public function quoteServices(): HasMany
    {
        return $this->hasMany(QuoteService::class);
    }

    /**
     * Get all initial closing forms associated with this quote.
     */
    public function initialForms(): HasMany
    {
        return $this->hasMany(InitialForm::class)->orderBy('id');
    }

    /**
     * Get all designation sheets associated with this quote through its initial forms.
     */
    public function designations(): HasManyThrough
    {
        return $this->hasManyThrough(Designation::class, InitialForm::class)->orderBy('designations.id');
    }

    /**
     * Build a query for all contracts associated with this quote through initial forms and designations.
     */
    public function contractsQuery(): Builder
    {
        return Contract::whereHas('designation.initialForm', function (Builder $query) {
            $query->where('quote_id', $this->id);
        })->orderBy('contracts.id');
    }

    /**
     * Determine the workflow status implied by the quote's existing downstream documents.
     */
    public function resolveWorkflowStatus(): string
    {
        if ($this->contractsQuery()->exists()) {
            return 'signed';
        }

        if ($this->designations()->exists()) {
            return 'designated';
        }

        if ($this->initialForms()->exists()) {
            return 'formalized';
        }

        return 'draft';
    }

    /**
     * Synchronize the quote status from its downstream documents unless cancelled.
     */
    public function syncWorkflowStatus(bool $forceReactivate = false): string
    {
        if ($this->status === 'cancelled' && ! $forceReactivate) {
            return $this->status;
        }

        $nextStatus = $this->resolveWorkflowStatus();

        if ($this->status !== $nextStatus) {
            $this->update(['status' => $nextStatus]);
        }

        return $nextStatus;
    }

    /**
     * Generate the next annual correlative quote code (e.g. COT-2026-00001).
     */
    public static function generateNextCode(): string
    {
        $year = date('Y');
        $prefix = 'COT-'.$year.'-';

        $lastSequence = static::where('code', 'like', $prefix.'%')
            ->pluck('code')
            ->map(fn (string $code) => (int) substr($code, strlen($prefix)))
            ->max() ?? 0;

        return sprintf('%s%05d', $prefix, $lastSequence + 1);
    }
}
