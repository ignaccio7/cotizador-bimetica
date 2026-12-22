<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ServiceAct extends Model
{
    use HasFactory;

    public const TYPE_DELIVERY = 'delivery';

    public const TYPE_NOTIFICATION = 'notification';

    public const TYPE_WITHDRAWAL = 'withdrawal';

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'contract_service_id',
        'type',
        'act_date',
        'act_data',
        'created_by',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'act_date' => 'date:Y-m-d',
            'act_data' => 'array',
        ];
    }

    /**
     * Get the contract service record this act belongs to.
     */
    public function contractService(): BelongsTo
    {
        return $this->belongsTo(ContractService::class);
    }

    /**
     * Get the user who created or last updated this act.
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
