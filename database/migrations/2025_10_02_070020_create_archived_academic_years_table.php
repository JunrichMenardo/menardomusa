<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateArchivedAcademicYearsTable extends Migration
{
    public function up()
    {
        Schema::create('archived_academic_years', function (Blueprint $table) {
            $table->id();
            $table->string('year');
            $table->boolean('active')->default(false);
            $table->string('start_year')->nullable();
            $table->string('end_year')->nullable();
            $table->timestamps();
        });
    }

    public function down()
    {
        Schema::dropIfExists('archived_academic_years');
    }
}
