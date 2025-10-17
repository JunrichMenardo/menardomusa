<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AcademicYear extends Model
{
    use HasFactory;
    
    // Allow mass assignment for year and active
    protected $fillable = ['year', 'active'];

    // Cast active to boolean
    protected $casts = [
        'active' => 'boolean',
    ];
}
