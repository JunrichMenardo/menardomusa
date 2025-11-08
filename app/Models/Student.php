<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Student extends Model
{
    use HasFactory;

    protected $fillable = [
        'student_id', 'name', 'email', 'gender', 'course', 'year_level', 'phone', 'department_id', 'birthdate', 'academic_year_id'
    ];

    public function department()
    {
        return $this->belongsTo(Department::class, 'department_id');
    }

    public function academicYear()
    {
        return $this->belongsTo(AcademicYear::class, 'academic_year_id');
    }

    // Many-to-many for history: a student may be enrolled in multiple academic years
    public function academicYears()
    {
        return $this->belongsToMany(AcademicYear::class, 'academic_year_student');
    }
}
