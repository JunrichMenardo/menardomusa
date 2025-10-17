<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

use App\Models\Department;

class Course extends Model
{
    use HasFactory;
    
    // Allow name, code and department_id to be mass assigned
    protected $fillable = ['name', 'code', 'department_id'];

    // A course belongs to a department
    public function department()
    {
        return $this->belongsTo(Department::class);
    }
}
