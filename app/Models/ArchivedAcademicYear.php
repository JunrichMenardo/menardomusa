<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ArchivedAcademicYear extends Model
{
    use HasFactory;

    protected $fillable = [
        'year', 'active', 'start_year', 'end_year'
    ];
}
