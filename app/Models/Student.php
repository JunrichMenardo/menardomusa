<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Student extends Model
{
    use HasFactory;

    protected $fillable = [
        'student_id', 'name', 'email', 'gender', 'course', 'year_level', 'phone', 'department_id', 'birthdate'
    ];

    public function department()
    {
        return $this->belongsTo(Department::class, 'department_id');
    }
}
