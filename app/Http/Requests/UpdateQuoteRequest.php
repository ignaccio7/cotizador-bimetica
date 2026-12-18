<?php

namespace App\Http\Requests;

use App\Models\Quote;

class UpdateQuoteRequest extends StoreQuoteRequest
{
    /**
     * Determine if the user is authorized to update this quote.
     */
    public function authorize(): bool
    {
        $user = $this->user();
        /** @var Quote|null $quote */
        $quote = $this->route('quote');

        return $user !== null
            && $quote instanceof Quote
            && ($user->isAdmin() || $quote->seller_id === $user->id);
    }
}
