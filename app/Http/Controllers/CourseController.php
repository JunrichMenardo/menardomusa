<?php

namespace App\Http\Controllers;

use App\Models\Course;
use Illuminate\Http\Request;

class CourseController extends Controller
{
    // GET /api/courses
    public function index()
    {
        return response()->json(Course::with('department')->get());
    }

    // POST /api/courses
    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string',
            'code' => 'required|string|unique:courses',
            'department_id' => 'required|exists:departments,id',
        ]);

        return response()->json(Course::create($data), 201);
    }

    // GET /api/courses/{id}
    public function show($id)
    {
        return response()->json(Course::with('department')->findOrFail($id));
    }

    // PUT /api/courses/{id}
    public function update(Request $request, $id)
    {
        $course = Course::findOrFail($id);

        $data = $request->validate([
            'name' => 'required|string',
            'code' => 'required|string|unique:courses,code,' . $id,
            'department_id' => 'required|exists:departments,id',
        ]);

        $course->update($data);
        return response()->json($course);
    }

    // DELETE /api/courses/{id}
    public function destroy($id)
    {
        Course::findOrFail($id)->delete();
        return response()->json(null, 204);
    }
}
