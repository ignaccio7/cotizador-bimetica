<?php

use App\Http\Controllers\ClientController;
use App\Http\Controllers\ContractController;
use App\Http\Controllers\ContractTemplateController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DesignationController;
use App\Http\Controllers\FormulaController;
use App\Http\Controllers\InitialFormController;
use App\Http\Controllers\ParameterController;
use App\Http\Controllers\QuoteController;
use App\Http\Controllers\ServiceActController;
use App\Http\Controllers\ServiceController;
use App\Http\Controllers\SettingController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\VariableController;
use Illuminate\Support\Facades\Route;

Route::redirect('/', '/login')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    // Rutas compartidas (Admin y Vendedor)
    Route::get('clients/search', [ClientController::class, 'search'])->name('clients.search');
    Route::get('clients', [ClientController::class, 'index'])->name('clients.index');
    Route::get('clients/{client}', [ClientController::class, 'show'])->name('clients.show');
    Route::put('clients/{client}', [ClientController::class, 'update'])->name('clients.update');
    Route::get('quotes', [QuoteController::class, 'index'])->name('quotes.index');
    Route::get('quotes/create', [QuoteController::class, 'create'])->name('quotes.create');
    Route::post('quotes', [QuoteController::class, 'store'])->name('quotes.store');
    Route::get('quotes/{quote}', [QuoteController::class, 'show'])->name('quotes.show');
    Route::get('quotes/{quote}/edit', [QuoteController::class, 'edit'])->name('quotes.edit');
    Route::put('quotes/{quote}', [QuoteController::class, 'update'])->name('quotes.update');
    Route::patch('quotes/{quote}/clients', [QuoteController::class, 'updateClients'])->name('quotes.clients.update');
    Route::patch('quotes/{quote}/cancel', [QuoteController::class, 'cancel'])->name('quotes.cancel');
    Route::delete('quotes/{quote}', [QuoteController::class, 'destroy'])->name('quotes.destroy');
    Route::get('quotes/{quote}/initial-forms/create', [InitialFormController::class, 'create'])->name('quotes.initial-forms.create');
    Route::post('quotes/{quote}/initial-forms', [InitialFormController::class, 'store'])->name('quotes.initial-forms.store');
    Route::get('quotes/{quote}/initial-forms/{initialForm}', [InitialFormController::class, 'show'])->name('quotes.initial-forms.show');
    Route::put('quotes/{quote}/initial-forms/{initialForm}', [InitialFormController::class, 'update'])->name('quotes.initial-forms.update');
    Route::delete('quotes/{quote}/initial-forms/{initialForm}', [InitialFormController::class, 'destroy'])->name('quotes.initial-forms.destroy');
    Route::get('quotes/{quote}/initial-forms/{initialForm}/designations/create', [DesignationController::class, 'create'])->name('quotes.initial-forms.designations.create');
    Route::post('quotes/{quote}/designations', [DesignationController::class, 'store'])->name('quotes.designations.store');
    Route::get('quotes/{quote}/designations/{designation}', [DesignationController::class, 'show'])->name('quotes.designations.show');
    Route::put('quotes/{quote}/designations/{designation}', [DesignationController::class, 'update'])->name('quotes.designations.update');
    Route::delete('quotes/{quote}/designations/{designation}', [DesignationController::class, 'destroy'])->name('quotes.designations.destroy');
    Route::get('quotes/{quote}/designations/{designation}/contracts/create', [ContractController::class, 'create'])->name('quotes.designations.contracts.create');
    Route::post('quotes/{quote}/contracts', [ContractController::class, 'store'])->name('quotes.contracts.store');
    Route::get('quotes/{quote}/contracts/{contract}', [ContractController::class, 'show'])->name('quotes.contracts.show');
    Route::put('quotes/{quote}/contracts/{contract}', [ContractController::class, 'update'])->name('quotes.contracts.update');
    Route::get('quotes/{quote}/contracts/{contract}/pdf', [ContractController::class, 'printPdf'])->name('quotes.contracts.pdf');
    Route::get('quotes/{quote}/contracts/{contract}/services/{contractService}/acts/{type}', [ServiceActController::class, 'show'])
        ->whereIn('type', ['delivery', 'notification', 'withdrawal'])
        ->name('quotes.contracts.acts.show');
    Route::put('quotes/{quote}/contracts/{contract}/services/{contractService}/acts/{type}', [ServiceActController::class, 'save'])
        ->whereIn('type', ['delivery', 'notification', 'withdrawal'])
        ->name('quotes.contracts.acts.save');

    // Rutas exclusivas para Administradores
    Route::middleware(['role:admin'])->group(function () {
        Route::patch('quotes/{quote}/reactivate', [QuoteController::class, 'reactivate'])->name('quotes.reactivate');
        Route::delete('quotes/{quote}/contracts/{contract}', [ContractController::class, 'destroy'])->name('quotes.contracts.destroy');
        Route::resource('users', UserController::class)->only(['index', 'store', 'update', 'destroy']);
        Route::resource('services', ServiceController::class)->only(['index', 'store', 'update', 'destroy']);
        Route::resource('services.formulas', FormulaController::class)->only(['store', 'update', 'destroy']);
        Route::resource('variables', VariableController::class)->only(['index', 'store', 'update', 'destroy']);
        Route::patch('parameters/groups/{group}/toggle', [ParameterController::class, 'toggleGroup'])->name('parameters.groups.toggle');
        Route::resource('parameters', ParameterController::class)->only(['index', 'store', 'update', 'destroy']);
        Route::get('configurations', [SettingController::class, 'index'])->name('configurations.index');
        Route::post('configurations/quote-footer', [SettingController::class, 'updateQuoteFooter'])->name('configurations.quote-footer.update');
        Route::put('configurations/{key}', [SettingController::class, 'update'])->name('configurations.update');
        Route::get('contract-templates', [ContractTemplateController::class, 'index'])->name('contract-templates.index');
        Route::put('contract-templates/{contractTemplate}', [ContractTemplateController::class, 'update'])->name('contract-templates.update');
    });
});

require __DIR__.'/settings.php';
