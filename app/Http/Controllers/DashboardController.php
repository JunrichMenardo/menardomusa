<?php

namespace App\Http\Controllers;

use App\Models\Student;
use App\Models\Faculty;
use App\Models\Department;
use App\Models\Course;
use App\Models\AcademicYear;
use Illuminate\Support\Facades\DB;
use App\Models\ArchivedStudent;
use App\Models\ArchivedFaculty;
use App\Models\ArchivedDepartment;
use App\Models\ArchivedCourse;
use App\Models\ArchivedAcademicYear;

class DashboardController extends Controller
{
    public function index()
    {
    // optionally filter counts/lists by an academic year identifier (prefer id via 'academic_year_id', fallback to 'year' string)
    $yearParam = request()->query('academic_year_id') ?? request()->query('year');

        if ($yearParam) {
            // try to resolve the academic year by id or by year string
            $ay = AcademicYear::where('id', $yearParam)->orWhere('year', $yearParam)->first();
            if ($ay) {
                // students: union of pivot and fk
                $viaPivot = Student::whereHas('academicYears', function ($q) use ($ay) {
                    $q->where('academic_years.id', $ay->id);
                })->orderBy('name');

                $viaFk = Student::where('academic_year_id', $ay->id)->orderBy('name');

                $students = $viaPivot->get(['id','name','email','course','department_id','created_at'])
                    ->merge($viaFk->get(['id','name','email','course','department_id','created_at']))
                    ->unique('id')
                    ->values();

                $studentsCount = $students->count();

                // faculties: union of pivot and fk
                $viaPivotF = Faculty::whereHas('academicYears', function ($q) use ($ay) {
                    $q->where('academic_years.id', $ay->id);
                });
                $viaFkF = Faculty::where('academic_year_id', $ay->id);

                $faculties = $viaPivotF->get(['id','name','position','email','created_at'])
                    ->merge($viaFkF->get(['id','name','position','email','created_at']))
                    ->unique('id')
                    ->values();

                $facultiesCount = $faculties->count();

                // departments: those referenced by students (department_id) or by faculty.department (string)
                $deptIds = $students->pluck('department_id')->filter()->unique()->values()->all();
                $deptNamesFromFac = $faculties->map(function ($f) { return $f->department ?? null; })->filter()->unique()->values()->all();

                $departments = Department::whereIn('id', $deptIds)->orderBy('name')->get(['id','name','code','created_at']);
                // also include departments matched by name from faculties
                if (count($deptNamesFromFac)) {
                    $more = Department::whereIn('name', $deptNamesFromFac)->get(['id','name','code','created_at']);
                    $departments = $departments->merge($more)->unique('id')->values();
                }

                $departmentsCount = $departments->count();

                // courses: include courses that belong to the departments above
                $deptIdsForCourses = $departments->pluck('id')->filter()->unique()->values()->all();
                $courses = Course::whereIn('department_id', $deptIdsForCourses)->with('department:id,name,code')->orderBy('name')->get(['id','name','code','department_id','created_at']);
                $coursesCount = $courses->count();

                return response()->json([
                    'students' => $studentsCount,
                    'faculties' => $facultiesCount,
                    'departments' => $departmentsCount,
                    'courses' => $coursesCount,
                    'academic_years' => AcademicYear::count(),

                    'students_list' => $students,
                    'faculties_list' => $faculties,
                    'departments_list' => $departments,
                    'courses_list' => $courses,

                    'recent_students' => $students->take(8),
                    'recent_faculties' => $faculties->take(8),
                    'recent_departments' => $departments->take(8),
                    'recent_courses' => $courses->take(8),

                    'recent_academic_years' => AcademicYear::latest()->take(8)->get(['id','year','active','created_at']),
                    // recent activity: created/updated events + archived items
                    'activities' => $this->gatherRecentActivities(),
                ]);
            }
        }

        // default (no year filtering) — original behaviour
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
            // recent activity: created/updated events + archived items
            'activities' => $this->gatherRecentActivities(),
        ]);
    }

    /**
     * Gather recent activities (created, updated, archived) across main models.
     * Returns array of events sorted by timestamp desc.
     */
    protected function gatherRecentActivities()
    {
        $events = collect();

        // helper to push model events
        $pushEvents = function ($items, $type) use (&$events) {
            foreach ($items as $it) {
                $action = ($it->created_at && $it->updated_at && $it->created_at == $it->updated_at) ? 'created' : 'updated';
                $events->push([
                    'model' => $type,
                    'action' => $action,
                    'subject' => [ 'id' => $it->id, 'name' => $it->name ?? ($it->code ?? null) ],
                    'timestamp' => (string) ($it->updated_at ?? $it->created_at ?? now()),
                ]);
            }
        };

        // students, faculties, departments, courses, academic years
        $students = Student::orderBy('updated_at', 'desc')->take(6)->get(['id','name','created_at','updated_at']);
        $pushEvents($students, 'Student');

        $faculties = Faculty::orderBy('updated_at', 'desc')->take(6)->get(['id','name','created_at','updated_at']);
        $pushEvents($faculties, 'Faculty');

        $departments = Department::orderBy('updated_at', 'desc')->take(6)->get(['id','name','created_at','updated_at']);
        $pushEvents($departments, 'Department');

        $courses = Course::orderBy('updated_at', 'desc')->take(6)->get(['id','name','code','created_at','updated_at']);
        // map course 'name' maybe be null; prefer name then code
        foreach ($courses as $c) {
            $events->push([
                'model' => 'Course',
                'action' => ($c->created_at && $c->updated_at && $c->created_at == $c->updated_at) ? 'created' : 'updated',
                'subject' => ['id' => $c->id, 'name' => $c->name ?? $c->code ?? null],
                'timestamp' => (string) ($c->updated_at ?? $c->created_at ?? now()),
            ]);
        }

        $ays = AcademicYear::orderBy('updated_at', 'desc')->take(4)->get(['id','year','created_at','updated_at']);
        foreach ($ays as $ay) {
            $events->push([
                'model' => 'AcademicYear',
                'action' => ($ay->created_at && $ay->updated_at && $ay->created_at == $ay->updated_at) ? 'created' : 'updated',
                'subject' => ['id' => $ay->id, 'name' => $ay->year ?? null],
                'timestamp' => (string) ($ay->updated_at ?? $ay->created_at ?? now()),
            ]);
        }

        // archived items -> action 'archived'
        $archivedStudents = ArchivedStudent::orderBy('created_at','desc')->take(6)->get(['id','student_id','name','created_at']);
        foreach ($archivedStudents as $as) {
            $events->push([
                'model' => 'Student',
                'action' => 'archived',
                'subject' => ['id' => $as->student_id ?? $as->id, 'name' => $as->name ?? null],
                'timestamp' => (string) ($as->created_at ?? now()),
            ]);
        }

        $archivedFac = ArchivedFaculty::orderBy('created_at','desc')->take(6)->get(['id','faculty_id','name','created_at']);
        foreach ($archivedFac as $af) {
            $events->push([
                'model' => 'Faculty',
                'action' => 'archived',
                'subject' => ['id' => $af->faculty_id ?? $af->id, 'name' => $af->name ?? null],
                'timestamp' => (string) ($af->created_at ?? now()),
            ]);
        }

        $archivedDeps = ArchivedDepartment::orderBy('created_at','desc')->take(6)->get(['id','name','created_at']);
        foreach ($archivedDeps as $ad) {
            $events->push([
                'model' => 'Department',
                'action' => 'archived',
                'subject' => ['id' => $ad->id, 'name' => $ad->name ?? null],
                'timestamp' => (string) ($ad->created_at ?? now()),
            ]);
        }

        $archivedCourses = ArchivedCourse::orderBy('created_at','desc')->take(6)->get(['id','name','code','created_at']);
        foreach ($archivedCourses as $ac) {
            $events->push([
                'model' => 'Course',
                'action' => 'archived',
                'subject' => ['id' => $ac->id, 'name' => $ac->name ?? $ac->code ?? null],
                'timestamp' => (string) ($ac->created_at ?? now()),
            ]);
        }

        $archivedAys = ArchivedAcademicYear::orderBy('created_at','desc')->take(6)->get(['id','year','created_at']);
        foreach ($archivedAys as $aay) {
            $events->push([
                'model' => 'AcademicYear',
                'action' => 'archived',
                'subject' => ['id' => $aay->id, 'name' => $aay->year ?? null],
                'timestamp' => (string) ($aay->created_at ?? now()),
            ]);
        }

        // sort by timestamp desc and take top 20
        $sorted = $events->sortByDesc(function ($e) {
            return $e['timestamp'];
        })->values()->take(20)->all();

        return $sorted;
    }
}
