<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('initial_form_services', function (Blueprint $table) {
            $table->id();
            $table->foreignId('initial_form_id')->constrained()->cascadeOnDelete();
            $table->foreignId('quote_service_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('service_id')->constrained()->cascadeOnDelete();
            $table->string('service_code', 30);
            $table->decimal('real_amount', 15, 2)->default(0);
            $table->decimal('agreed_amount', 15, 2);
            $table->decimal('discount_applied', 15, 2)->default(0);
            $table->string('payment_method', 100);
            $table->string('invoice_type', 20);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('initial_form_services');
    }
};
