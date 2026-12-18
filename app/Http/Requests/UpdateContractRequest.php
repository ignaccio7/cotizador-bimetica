<?php

namespace App\Http\Requests;

use App\Models\Contract;
use App\Models\Quote;
use Illuminate\Validation\Rule;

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

        $contract->loadMissing('designation.initialForm:id,quote_id');

        return (int) $contract->designation?->initialForm?->quote_id === (int) $quote->id
            && ($user->isAdmin() || $quote->seller_id === $user->id);
    }

    /**
     * Get the validation rules for updating an existing Contract.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        /** @var Contract|null $contract */
        $contract = $this->route('contract');
        $eligibleServiceIds = $this->resolveEligibleServiceIds($contract?->designation, $contract);

        return array_merge([
            'contract_number' => [
                'required',
                'string',
                'max:30',
                Rule::unique('contracts', 'contract_number')->ignore($contract?->id),
            ],
            'form_date' => ['required', 'date'],
            'service_ids' => ['required', 'array', 'min:1'],
            'service_ids.*' => ['required', 'integer', 'distinct', Rule::in($eligibleServiceIds)],
        ], $this->contractDataRules());
    }
}
