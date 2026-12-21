<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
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
        'project_address',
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
     * Get the primary client for this quote.
     */
    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    /**
     * Get all clients (primary and co-owners) ordered by position in this quote.
     */
    public function clients(): BelongsToMany
    {
        return $this->belongsToMany(Client::class, 'client_quote')
            ->withPivot('position')
            ->orderByPivot('position')
            ->withTimestamps();
    }

    /**
     * Project real co-owner rows (position >= 1) onto client.additional_clients
     * so downstream views keep reading all owners in order without JSON storage.
     *
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        $array = parent::toArray();

        if ($this->relationLoaded('clients') && isset($array['client']) && is_array($array['client'])) {
            $primaryId = (int) ($this->client_id ?? 0);
            $array['client']['additional_clients'] = $this->clients
                ->filter(fn (Client $c) => (int) $c->id !== $primaryId)
                ->values()
                ->map(fn (Client $c) => [
                    'id' => $c->id,
                    'full_name' => $c->full_name,
                    'phone' => $c->phone,
                    'ci' => $c->ci,
                    'address' => $c->address,
                ])
                ->all();
        }

        return $array;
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
