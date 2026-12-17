<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class DesignationService extends Model
{
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'designation_id',
        'initial_form_service_id',
        'service_id',
        'project_type',
    ];

    /**
     * Get the parent designation sheet.
     */
    public function designation(): BelongsTo
    {
        return $this->belongsTo(Designation::class);
    }

    /**
     * Get the formalized initial form service record.
     */
    public function initialFormService(): BelongsTo
    {
        return $this->belongsTo(InitialFormService::class);
    }

    /**
     * Get the service catalog definition.
     */
    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    /**
     * Get the contract service row referencing this designated service, if any.
     */
    public function contractService(): HasOne
    {
        return $this->hasOne(ContractService::class);
    }
}
