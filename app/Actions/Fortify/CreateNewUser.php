<?php

namespace App\Actions\Fortify;

use App\Concerns\PasswordValidationRules;
use App\Concerns\ProfileValidationRules;
use App\Models\User;
use Illuminate\Support\Facades\Validator;
use Laravel\Fortify\Contracts\CreatesNewUsers;

class CreateNewUser implements CreatesNewUsers
{
    use PasswordValidationRules, ProfileValidationRules;

    /**
     * Validate and create a newly registered user.
     *
     * @param  array<string, string>  $input
     */
    public function create(array $input): User
    {
        $normalized = [
            ...$input,
            'username' => strtolower(trim((string) ($input['username'] ?? ''))),
            'email' => trim((string) ($input['email'] ?? '')) !== ''
                ? strtolower(trim((string) $input['email']))
                : null,
        ];

        Validator::make($normalized, [
            ...$this->profileRules(),
            'password' => $this->passwordRules(),
        ])->validate();

        return User::create([
            'name' => $normalized['name'],
            'username' => $normalized['username'],
            'email' => $normalized['email'],
            'password' => $normalized['password'],
        ]);
    }
}
