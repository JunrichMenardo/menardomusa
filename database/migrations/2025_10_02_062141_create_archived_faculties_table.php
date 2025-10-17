<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateArchivedFacultiesTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('archived_faculties', function (Blueprint $table) {
            $table->id();
            $table->string('faculty_id')->nullable();             // Faculty unique ID
            $table->string('name');                               // Full name
            $table->string('email');                              // Email
            $table->enum('gender', ['Male','Female','Other']);    // Gender
            $table->string('department');                         // Department
            $table->string('position');                           // Position
            $table->string('phone')->nullable();                  // Optional phone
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
        Schema::dropIfExists('archived_faculties');
    }
}
