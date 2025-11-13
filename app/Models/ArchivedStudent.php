<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ArchivedStudent extends Model
{
    use HasFactory;

    protected $fillable = [
        'student_id', 'name', 'email', 'gender', 'course', 'year_level', 'phone', 'department_id', 'birthdate', 'academic_year_id', 'created_at', 'updated_at'
    ];
}
