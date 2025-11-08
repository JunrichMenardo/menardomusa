<?php

namespace App\Http\Controllers;

use App\Models\AcademicYear;
use Illuminate\Http\Request;

class AcademicYearController extends Controller
{
    // GET /api/academic-years
    public function index()
    {
        $years = AcademicYear::all();

        // If there is exactly one academic year in the system, ensure existing
        // students and faculties without an academic_year_id are assigned to it.
        // This is a one-time idempotent convenience so older data is associated
        // with the only available academic year.
        if ($years->count() === 1) {
            $year = $years->first();
            \App\Models\Student::whereNull('academic_year_id')->update(['academic_year_id' => $year->id]);
            \App\Models\Faculty::whereNull('academic_year_id')->update(['academic_year_id' => $year->id]);
        }

        return response()->json($years);
    }

    // POST /api/academic-years
    public function store(Request $request)
    {
        $data = $request->validate([
            'year' => 'required|string|unique:academic_years',
            'active' => 'boolean',
        ]);

        // If setting active=true, deactivate others
        if (isset($data['active']) && $data['active']) {
            AcademicYear::query()->update(['active' => false]);
        }

        return response()->json(AcademicYear::create($data), 201);
    }

    // GET /api/academic-years/{id}
    public function show($id)
    {
        return response()->json(AcademicYear::findOrFail($id));
    }

    // PUT /api/academic-years/{id}
    public function update(Request $request, $id)
    {
        $year = AcademicYear::findOrFail($id);

        $data = $request->validate([
            'year' => 'required|string|unique:academic_years,year,' . $id,
            'active' => 'boolean',
        ]);

        if (isset($data['active']) && $data['active']) {
            AcademicYear::query()->update(['active' => false]);
        }

        $year->update($data);
        return response()->json($year);
    }

    // DELETE /api/academic-years/{id}
    public function destroy($id)
    {
        AcademicYear::findOrFail($id)->delete();
        return response()->json(null, 204);
    }

    // GET /api/academic-years/{id}/students
    public function students($id)
    {
        $year = AcademicYear::findOrFail($id);
        // Gather students that are linked via pivot (many-to-many) OR legacy academic_year_id
        $viaPivot = \App\Models\Student::with('department')->whereHas('academicYears', function ($q) use ($year) {
            $q->where('academic_years.id', $year->id);
        });
        $viaFk = \App\Models\Student::with('department')->where('academic_year_id', $year->id);

        // Union the two queries (avoid duplicates) by merging results and unique by id
        $students = $viaPivot->orderBy('name')->get()->merge($viaFk->orderBy('name')->get())->unique('id')->values();
        return response()->json($students);
    }

    // GET /api/academic-years/{id}/faculties
    public function faculties($id)
    {
        $year = AcademicYear::findOrFail($id);
        $viaPivot = \App\Models\Faculty::whereHas('academicYears', function ($q) use ($year) {
            $q->where('academic_years.id', $year->id);
        });
        $viaFk = \App\Models\Faculty::where('academic_year_id', $year->id);

        $faculties = $viaPivot->get()->merge($viaFk->get())->unique('id')->map(function ($f) {
            $dept = \App\Models\Department::where('name', $f->department)->first();
            if ($dept) $f->department = $dept;
            return $f;
        })->values();

        return response()->json($faculties);
    }

    // POST /api/academic-years/{id}/enroll-students
    public function enrollStudents(Request $request, $id)
    {
        $year = AcademicYear::findOrFail($id);
        $data = $request->validate([
            'student_ids' => 'required|array',
            'student_ids.*' => 'integer|exists:students,id'
        ]);


        // Attach students to the academic year via pivot table without removing existing associations
        $students = \App\Models\Student::findMany($data['student_ids']);
        foreach ($students as $s) {
            $s->academicYears()->syncWithoutDetaching([$year->id]);
        }

        return response()->json(['message' => 'Students enrolled'], 200);
    }

    // POST /api/academic-years/{id}/employ-faculties
    public function employFaculties(Request $request, $id)
    {
        $year = AcademicYear::findOrFail($id);
        $data = $request->validate([
            'faculty_ids' => 'required|array',
            'faculty_ids.*' => 'integer|exists:faculties,id'
        ]);


        // Attach faculties to the academic year via pivot table without removing existing associations
        $faculties = \App\Models\Faculty::findMany($data['faculty_ids']);
        foreach ($faculties as $f) {
            $f->academicYears()->syncWithoutDetaching([$year->id]);
        }

        return response()->json(['message' => 'Faculties employed'], 200);
    }
}
