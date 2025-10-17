<?php

namespace App\Http\Controllers;

use App\Models\AcademicYear;
use Illuminate\Http\Request;

class AcademicYearController extends Controller
{
    // GET /api/academic-years
    public function index()
    {
        return response()->json(AcademicYear::all());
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
}
