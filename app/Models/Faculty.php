<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Faculty extends Model
{
    use HasFactory;

    protected $fillable = [
        'faculty_id', 'name', 'email', 'gender', 'department', 'position', 'phone', 'birthdate', 'academic_year_id'
    ];

    public function academicYear()
    {
        return $this->belongsTo(AcademicYear::class, 'academic_year_id');
    }

    // Many-to-many for historical employments
    public function academicYears()
    {
        return $this->belongsToMany(AcademicYear::class, 'academic_year_faculty');
    }
}