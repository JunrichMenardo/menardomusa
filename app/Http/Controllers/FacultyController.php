<?php
namespace App\Http\Controllers;

use App\Models\Faculty;
use App\Models\Department;
use Illuminate\Http\Request;

class FacultyController extends Controller
{
    public function index(Request $request)
    {
        $query = Faculty::query();

        // Filter by department
        if ($request->has('department')) {
            // Accept either a department name or a department id
            $deptParam = $request->department;
            if (is_numeric($deptParam)) {
                $dept = Department::find($deptParam);
                if ($dept) {
                    $query->where('department', $dept->name);
                }
            } else {
                $query->where('department', $deptParam);
            }
        }

        $faculties = $query->orderBy('name')->get()->map(function ($f) {
            // Try to attach department object (id + name) for frontend convenience.
            $dept = Department::where('name', $f->department)->first();
            if ($dept) {
                // replace the plain string with the department model/array so frontend can use department.name
                $f->department = $dept;
            }
            return $f;
        });

        return response()->json($faculties);
    }

    public function store(Request $request)
    {
        // Accept either department (string) or department_id (integer) from the frontend.
        $validated = $request->validate([
            'faculty_id' => 'nullable|string|unique:faculties,faculty_id',
            'name' => 'required|string',
            'email' => 'required|email|unique:faculties,email',
            'gender' => 'required|in:Male,Female,Other',
            'department' => 'nullable|string',
            'birthdate' => 'nullable|date',
            'department_id' => 'nullable|integer|exists:departments,id',
            'academic_year_id' => 'nullable|integer|exists:academic_years,id',
            'position' => 'required|string',
            'phone' => 'nullable|string',
        ]);

        // Resolve department name: prefer department_id if provided, otherwise use department string
        $departmentName = null;
        if (!empty($validated['department_id'])) {
            $dept = Department::find($validated['department_id']);
            if ($dept) $departmentName = $dept->name;
        }
        if (!$departmentName && !empty($validated['department'])) {
            $departmentName = $validated['department'];
        }

        // Build create payload (do not attempt to write department_id to DB because the schema stores the department as string)
        $createPayload = [
            'faculty_id' => $validated['faculty_id'] ?? null,
            'name' => $validated['name'],
            'email' => $validated['email'],
            'gender' => $validated['gender'],
            'department' => $departmentName ?? '',
            'birthdate' => $validated['birthdate'] ?? null,
            'position' => $validated['position'],
            'phone' => $validated['phone'] ?? null,
            'academic_year_id' => $validated['academic_year_id'] ?? null,
        ];

        $faculty = Faculty::create($createPayload);

        // Attach department object for frontend convenience
        if (!empty($validated['department_id'])) {
            $faculty->department = Department::find($validated['department_id']);
        } else {
            $faculty->department = Department::where('name', $faculty->department)->first();
        }

        $faculty->load('academicYears');
        return response()->json($faculty, 201);
    }

    public function show($id)
    {
        $faculty = Faculty::findOrFail($id);
        $faculty->department = Department::where('name', $faculty->department)->first();
        return response()->json($faculty);
    }

    public function update(Request $request, $id)
    {
        $faculty = Faculty::findOrFail($id);

        $data = $request->validate([
            'name' => 'required|string',
            'email' => 'required|email|unique:faculties,email,' . $id,
            'gender' => 'required|in:Male,Female,Other',
            'department' => 'nullable|string',
            'birthdate' => 'nullable|date',
            'department_id' => 'nullable|integer|exists:departments,id',
            'academic_year_id' => 'nullable|integer|exists:academic_years,id',
            'position' => 'required|string',
            'phone' => 'nullable|string',
        ]);

        // If department_id provided, resolve to department name
        if (!empty($data['department_id'])) {
            $dept = Department::find($data['department_id']);
            if ($dept) $data['department'] = $dept->name;
            unset($data['department_id']);
        }

        // academic_year_id will be stored if provided
        if (!empty($data['academic_year_id'])) {
            // leave as-is; the faculties table now accepts academic_year_id
        }

        $faculty->update($data);
        $faculty->department = Department::where('name', $faculty->department)->first();
    $faculty->load('academicYears');
    return response()->json($faculty);
    }

    public function destroy($id)
    {
        Faculty::findOrFail($id)->delete();
        return response()->json(null, 204);
    }
}
