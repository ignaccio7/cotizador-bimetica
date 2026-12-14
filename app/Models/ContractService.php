<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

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
        'initial_form_service_id',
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
     * Get the matching initial form service record, if still present.
     */
    public function initialFormService(): BelongsTo
    {
        return $this->belongsTo(InitialFormService::class);
    }

    /**
     * Get the matching designation service record, if still present.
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
}
