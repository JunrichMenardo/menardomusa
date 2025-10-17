<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateStudentsTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('students', function (Blueprint $table) {
            $table->id();
            $table->string('student_id')->unique()->nullable();   // Student unique ID
            $table->string('name');                               // Full name
            $table->string('email')->unique();                    // Email
            $table->enum('gender', ['Male','Female','Other']);    // Gender
            $table->string('course');                             // Course
            $table->integer('year_level');                        // Year level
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
        Schema::dropIfExists('students');
    }
}
