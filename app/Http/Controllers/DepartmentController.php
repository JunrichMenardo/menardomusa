<?php
namespace App\Http\Controllers;

use App\Models\Department;
use Illuminate\Http\Request;

class DepartmentController extends Controller
{
    public function index() {
        return response()->json(Department::all());
    }

    public function store(Request $request) {
        $data = $request->validate([
            'name' => 'required|string|unique:departments',
            'code' => 'required|string|unique:departments',
        ]);
        return response()->json(Department::create($data), 201);
    }

    public function show($id) {
        return response()->json(Department::findOrFail($id));
    }

    public function update(Request $request, $id) {
        $dept = Department::findOrFail($id);
        $data = $request->validate([
            'name' => 'required|string|unique:departments,name,' . $id,
            'code' => 'required|string|unique:departments,code,' . $id,
        ]);
        $dept->update($data);
        return response()->json($dept);
    }

    public function destroy($id) {
        Department::findOrFail($id)->delete();
        return response()->json(null, 204);
    }
}
