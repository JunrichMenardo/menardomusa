<?php

namespace App\Http\Controllers;

use App\Models\Student;
use App\Models\Faculty;
use App\Models\Course;
use App\Models\Department;
use App\Models\AcademicYear;
use App\Models\ArchivedStudent;
use App\Models\ArchivedFaculty;
use App\Models\ArchivedCourse;
use App\Models\ArchivedDepartment;
use App\Models\ArchivedAcademicYear;
use Illuminate\Http\Request;

class ArchiveController extends Controller
{
    // Archive student
    public function archiveStudent($id)
    {
        $student = Student::findOrFail($id);
        // Create archived copy preserving all fields (including nullable ones)
        $data = $student->toArray();
        // Ensure timestamps are included in the archived record
        $data['created_at'] = $student->created_at;
        $data['updated_at'] = $student->updated_at;

        $archived = ArchivedStudent::create($data);

        // remove the original student
        $student->delete();

        return response()->json($archived, 201);
    }

    // Archive faculty
    public function archiveFaculty($id)
    {
        $faculty = Faculty::findOrFail($id);
        $archived = ArchivedFaculty::create($faculty->toArray());
        $faculty->delete();

        return response()->json($archived, 201);
    }

    // List archived students
    public function archivedStudents()
    {
        return response()->json(ArchivedStudent::all());
    }

    // List archived courses
    public function archivedCourses()
    {
        return response()->json(ArchivedCourse::all());
    }

    // List archived departments
    public function archivedDepartments()
    {
        return response()->json(ArchivedDepartment::all());
    }

    // List archived academic years
    public function archivedAcademicYears()
    {
        return response()->json(ArchivedAcademicYear::all());
    }

    // List archived faculties
    public function archivedFaculties()
    {
        return response()->json(ArchivedFaculty::all());
    }

    // Restore student/faculty
    public function restoreStudent($id)
    {
        $archived = ArchivedStudent::findOrFail($id);
        $data = $archived->toArray();
        // remove archived table's primary key so a new student id will be generated
        unset($data['id']);

        // create the student preserving all columns present on the archived record
        $student = Student::create($data);

        // restore original timestamps if present
        if (isset($archived->created_at)) $student->created_at = $archived->created_at;
        if (isset($archived->updated_at)) $student->updated_at = $archived->updated_at;
        $student->save();

        // remove the archived record after restoring
        $archived->delete();

        // eager-load relations that the frontend expects (if present)
        try { $student->load('department', 'academicYears'); } catch (\Throwable $e) { /* ignore if relations missing */ }

        return response()->json($student);
    }

    public function restoreFaculty($id)
    {
        $archived = ArchivedFaculty::findOrFail($id);
        Faculty::create($archived->toArray());
        $archived->delete();

        return response()->json(['message' => 'Faculty restored']);
    }

    // Restore course
    public function restoreCourse($id)
    {
        $archived = ArchivedCourse::findOrFail($id);
        Course::create($archived->toArray());
        $archived->delete();

        return response()->json(['message' => 'Course restored']);
    }

    // Restore department
    public function restoreDepartment($id)
    {
        $archived = ArchivedDepartment::findOrFail($id);
        Department::create($archived->toArray());
        $archived->delete();

        return response()->json(['message' => 'Department restored']);
    }

    // Restore academic year
    public function restoreAcademicYear($id)
    {
        $archived = ArchivedAcademicYear::findOrFail($id);
        AcademicYear::create($archived->toArray());
        $archived->delete();

        return response()->json(['message' => 'Academic year restored']);
    }

    // Archive course
    public function archiveCourse($id)
    {
        $course = Course::findOrFail($id);
        $archived = ArchivedCourse::create($course->toArray());
        $course->delete();

        return response()->json($archived, 201);
    }

    // Archive department
    public function archiveDepartment($id)
    {
        $dept = Department::findOrFail($id);
        $archived = ArchivedDepartment::create($dept->toArray());
        $dept->delete();

        return response()->json($archived, 201);
    }

    // Archive academic year
    public function archiveAcademicYear($id)
    {
        $year = AcademicYear::findOrFail($id);
        $archived = ArchivedAcademicYear::create($year->toArray());
        $year->delete();

        return response()->json($archived, 201);
    }
}
