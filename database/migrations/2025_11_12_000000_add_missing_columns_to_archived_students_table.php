<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class AddMissingColumnsToArchivedStudentsTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::table('archived_students', function (Blueprint $table) {
            if (!Schema::hasColumn('archived_students', 'department_id')) {
                $table->unsignedBigInteger('department_id')->nullable()->after('course');
            }
            if (!Schema::hasColumn('archived_students', 'birthdate')) {
                $table->date('birthdate')->nullable()->after('department_id');
            }
            if (!Schema::hasColumn('archived_students', 'academic_year_id')) {
                $table->unsignedBigInteger('academic_year_id')->nullable()->after('birthdate');
            }
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::table('archived_students', function (Blueprint $table) {
            if (Schema::hasColumn('archived_students', 'academic_year_id')) {
                $table->dropColumn('academic_year_id');
            }
            if (Schema::hasColumn('archived_students', 'birthdate')) {
                $table->dropColumn('birthdate');
            }
            if (Schema::hasColumn('archived_students', 'department_id')) {
                $table->dropColumn('department_id');
            }
        });
    }
}
