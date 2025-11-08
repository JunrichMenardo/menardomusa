<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class AddAcademicYearIdToStudentsAndFaculties extends Migration
{
    public function up()
    {
        Schema::table('students', function (Blueprint $table) {
            if (!Schema::hasColumn('students', 'academic_year_id')) {
                $table->unsignedBigInteger('academic_year_id')->nullable()->after('year_level');
                $table->foreign('academic_year_id')->references('id')->on('academic_years')->onDelete('set null');
            }
        });

        Schema::table('faculties', function (Blueprint $table) {
            if (!Schema::hasColumn('faculties', 'academic_year_id')) {
                $table->unsignedBigInteger('academic_year_id')->nullable()->after('position');
                $table->foreign('academic_year_id')->references('id')->on('academic_years')->onDelete('set null');
            }
        });
    }

    public function down()
    {
        Schema::table('students', function (Blueprint $table) {
            if (Schema::hasColumn('students', 'academic_year_id')) {
                $table->dropForeign(['academic_year_id']);
                $table->dropColumn('academic_year_id');
            }
        });

        Schema::table('faculties', function (Blueprint $table) {
            if (Schema::hasColumn('faculties', 'academic_year_id')) {
                $table->dropForeign(['academic_year_id']);
                $table->dropColumn('academic_year_id');
            }
        });
    }
}
