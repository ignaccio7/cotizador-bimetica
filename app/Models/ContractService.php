<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ContractService extends Model
{
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'contract_id',
        'designation_service_id',
        'service_id',
    ];

    /**
     * Get the parent contract.
     */
    public function contract(): BelongsTo
    {
        return $this->belongsTo(Contract::class);
    }

    /**
     * Get the parent designation service record.
     */
    public function designationService(): BelongsTo
    {
        return $this->belongsTo(DesignationService::class);
    }

    /**
     * Get the service catalog definition.
     */
    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    /**
     * Get the delivery and/or withdrawal acts emitted for this contracted service.
     */
    public function acts(): HasMany
    {
        return $this->hasMany(ServiceAct::class)->orderBy('id');
    }
}
