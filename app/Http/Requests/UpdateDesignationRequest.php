<?php

namespace App\Http\Requests;

use App\Models\Designation;
use App\Models\Quote;

class UpdateDesignationRequest extends StoreDesignationRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        $user = $this->user();
        /** @var Quote|null $quote */
        $quote = $this->route('quote');
        /** @var Designation|null $designation */
        $designation = $this->route('designation');

        return $user !== null
            && $quote !== null
            && $designation instanceof Designation
            && (int) $designation->quote_id === (int) $quote->id
            && ($user->isAdmin() || $quote->seller_id === $user->id);
    }
}
