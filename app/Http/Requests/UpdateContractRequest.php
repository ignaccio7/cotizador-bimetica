<?php

namespace App\Http\Requests;

use App\Models\Contract;
use App\Models\Quote;

class UpdateContractRequest extends StoreContractRequest
{
    /**
     * Determine if the user is authorized to update this contract.
     */
    public function authorize(): bool
    {
        $user = $this->user();
        /** @var Quote|null $quote */
        $quote = $this->route('quote');
        /** @var Contract|null $contract */
        $contract = $this->route('contract');

        if (! $user || ! $quote || ! ($contract instanceof Contract)) {
            return false;
        }

        $contract->loadMissing('initialForm:id,quote_id');

        return (int) $contract->initialForm?->quote_id === (int) $quote->id
            && ($user->isAdmin() || $quote->seller_id === $user->id);
    }
}
