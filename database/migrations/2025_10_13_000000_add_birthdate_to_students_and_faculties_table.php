<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class AddBirthdateToStudentsAndFacultiesTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        if (Schema::hasTable('students') && !Schema::hasColumn('students', 'birthdate')) {
            Schema::table('students', function (Blueprint $table) {
                $table->date('birthdate')->nullable()->after('gender');
            });
        }

        if (Schema::hasTable('faculties') && !Schema::hasColumn('faculties', 'birthdate')) {
            Schema::table('faculties', function (Blueprint $table) {
                $table->date('birthdate')->nullable()->after('gender');
            });
        }
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        if (Schema::hasTable('students') && Schema::hasColumn('students', 'birthdate')) {
            Schema::table('students', function (Blueprint $table) {
                $table->dropColumn('birthdate');
            });
        }

        if (Schema::hasTable('faculties') && Schema::hasColumn('faculties', 'birthdate')) {
            Schema::table('faculties', function (Blueprint $table) {
                $table->dropColumn('birthdate');
            });
        }
    }
}
