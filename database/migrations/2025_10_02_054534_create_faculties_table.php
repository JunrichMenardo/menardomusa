<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateFacultiesTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('faculties', function (Blueprint $table) {
            $table->id();
            $table->string('faculty_id')->unique()->nullable();   // Faculty unique ID
            $table->string('name');                               // Full name
            $table->string('email')->unique();                    // Email address
            $table->enum('gender', ['Male','Female','Other']);    // Gender
            $table->string('department');                         // Department
            $table->string('position');                           // Position
            $table->string('phone')->nullable();                  // Optional phone number
            $table->timestamps();                                 // Created_at & Updated_at
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('faculties');
    }
}
