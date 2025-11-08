<?php
namespace App\Http\Controllers;

use App\Models\Student;
use App\Models\Department;
use Illuminate\Http\Request;

class StudentController extends Controller
{
    public function index(Request $request)
    {
        $query = Student::with('department');

        // Filters
        if ($request->has('course')) {
            $query->where('course', $request->course);
        }
        if ($request->has('year_level')) {
            $query->where('year_level', $request->year_level);
        }

        return response()->json($query->orderBy('name')->get());
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'student_id' => 'nullable|string|unique:students,student_id',
            'name' => 'required|string',
            'email' => 'required|email|unique:students,email',
            'gender' => 'required|in:Male,Female,Other',
            'course' => 'required|string',
            'birthdate' => 'nullable|date',
            'department_id' => 'nullable|exists:departments,id',
            'year_level' => 'required|integer',
            'academic_year_id' => 'nullable|integer|exists:academic_years,id',
            'phone' => 'nullable|string',
        ]);

    $student = new Student($data);
        if ($request->has('department_id')) {
            $student->department_id = $request->department_id;
        }
        if ($request->has('academic_year_id')) {
            $student->academic_year_id = $request->academic_year_id;
        }
            $student->save();
            $student->load('department', 'academicYears');
        return response()->json($student, 201);
    }

    public function show($id)
    {
        $student = Student::with('department')->findOrFail($id);
        return response()->json($student);
    }

    public function update(Request $request, $id)
    {
    $student = Student::findOrFail($id);

        $data = $request->validate([
            'name' => 'required|string',
            'email' => 'required|email|unique:students,email,' . $id,
            'gender' => 'required|in:Male,Female,Other',
            'course' => 'required|string',
            'birthdate' => 'nullable|date',
            'department_id' => 'nullable|exists:departments,id',
            'year_level' => 'required|integer',
            'academic_year_id' => 'nullable|integer|exists:academic_years,id',
            'phone' => 'nullable|string',
        ]);

        $student->update($data);
        if ($request->has('department_id')) {
            $student->department_id = $request->department_id;
            $student->save();
        }
        if ($request->has('academic_year_id')) {
            $student->academic_year_id = $request->academic_year_id;
            $student->save();
        }
            $student->load('department', 'academicYears');
        return response()->json($student);
    }

    public function destroy($id)
    {
        Student::findOrFail($id)->delete();
        return response()->json(null, 204);
    }
}
