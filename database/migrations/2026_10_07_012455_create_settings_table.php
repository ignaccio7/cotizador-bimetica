<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('settings', function (Blueprint $table) {
            $table->id();
            $table->string('key', 50)->unique(); // qr - bancos-nro-cuentas
            $table->longText('value')->nullable(); // json / base64 (LONGTEXT en MySQL para imágenes QR)
            $table->string('type', 20)->default('string'); // string, formula, number, json // imagen // cuenta
            $table->string('label', 100)->nullable(); //QR SIMPLE /n Bimetica S.R.L. // Banco Unión (Bs.):
            $table->text('description')->nullable(); // qr valido por 2 años // (Cta. Cte.) (Caja de Ahorros)            
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('settings');
    }
};

