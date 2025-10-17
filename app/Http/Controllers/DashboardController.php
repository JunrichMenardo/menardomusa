<?php

namespace App\Http\Controllers;

use App\Models\Student;
use App\Models\Faculty;
use App\Models\Department;
use App\Models\Course;
use App\Models\AcademicYear;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index()
    {
        return response()->json([
            'students'       => Student::count(),
            'faculties'      => Faculty::count(),
            'departments'    => Department::count(),
            'courses'        => Course::count(),
            'academic_years' => AcademicYear::count(),

            // full lists for interactive chart (selected fields)
            // include the student's stored 'course' string so the frontend can map enrollments
            'students_list'    => Student::orderBy('id')->get(['id','name','email','course','created_at']),
            'faculties_list'   => Faculty::orderBy('id')->get(['id','name','position','email','created_at']),
            'departments_list' => Department::orderBy('id')->get(['id','name','code','created_at']),
            'courses_list'     => Course::orderBy('id')->with('department:id,name,code')->get(['id','name','code','department_id','created_at']),

            // recent records so the dashboard can display actual DB rows
            'recent_students' => Student::latest()->take(8)->get(['id','name','email','created_at']),
            'recent_faculties' => Faculty::latest()->take(8)->get(['id','name','position','email','created_at']),
            'recent_departments' => Department::latest()->take(8)->get(['id','name','code','created_at']),
            'recent_courses' => Course::latest()->take(8)->with('department:id,name,code')->get(['id','name','code','department_id','created_at']),
            // academic_years table only has 'id','year','active','created_at' per migration
            'recent_academic_years' => AcademicYear::latest()->take(8)->get(['id','year','active','created_at']),
        ]);
    }
}
