<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

use App\Http\Controllers\AuthController;
use App\Http\Controllers\FacultyController;
use App\Http\Controllers\StudentController;
use App\Http\Controllers\DepartmentController;
use App\Http\Controllers\CourseController;
use App\Http\Controllers\AcademicYearController;
use App\Http\Controllers\ArchiveController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\DashboardController;

// Authentication (public)
// Registration is disabled - remove or re-enable only for admin/controlled flows
// Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::post('/logout', [AuthController::class, 'logout']);

// NOTE (DEV ONLY): expose these resources without auth so UI can add data
// Remove these or move back into the auth middleware in production.
Route::apiResource('departments', DepartmentController::class);
Route::apiResource('students', StudentController::class);
Route::apiResource('faculties', FacultyController::class);
// DEV ONLY: also expose courses publicly so UI can create courses without auth while developing
Route::apiResource('courses', CourseController::class);
// DEV ONLY: expose academic years publicly for development so UI can add years without auth
Route::apiResource('academic-years', AcademicYearController::class);

// Additional academic-year endpoints for enrollments and listings
Route::get('/academic-years/{id}/students', [AcademicYearController::class, 'students']);
Route::get('/academic-years/{id}/faculties', [AcademicYearController::class, 'faculties']);
Route::post('/academic-years/{id}/enroll-students', [AcademicYearController::class, 'enrollStudents']);
Route::post('/academic-years/{id}/employ-faculties', [AcademicYearController::class, 'employFaculties']);

// DEV ONLY: expose a public dashboard stats endpoint for the front-end during development
// Front-end fetches /api/dashboard-stats (no auth) to display live counts.
Route::get('/dashboard-stats', [DashboardController::class, 'index']);

// DEV ONLY: expose archive endpoints publicly so UI can archive/restore while developing
Route::get('/archive/faculties', [ArchiveController::class, 'archivedFaculties']);
Route::post('/archive/faculties/{id}', [ArchiveController::class, 'archiveFaculty']);
Route::post('/archive/faculties/restore/{id}', [ArchiveController::class, 'restoreFaculty']);
// Students archive (DEV ONLY)
Route::get('/archive/students', [ArchiveController::class, 'archivedStudents']);
Route::post('/archive/students/{id}', [ArchiveController::class, 'archiveStudent']);
Route::post('/archive/students/restore/{id}', [ArchiveController::class, 'restoreStudent']);

// Courses archive (DEV ONLY)
Route::get('/archive/courses', [ArchiveController::class, 'archivedCourses']);
Route::post('/archive/courses/{id}', [ArchiveController::class, 'archiveCourse']);
Route::post('/archive/courses/restore/{id}', [ArchiveController::class, 'restoreCourse']);

// Departments archive (DEV ONLY)
Route::get('/archive/departments', [ArchiveController::class, 'archivedDepartments']);
Route::post('/archive/departments/{id}', [ArchiveController::class, 'archiveDepartment']);
Route::post('/archive/departments/restore/{id}', [ArchiveController::class, 'restoreDepartment']);

// Academic years archive (DEV ONLY)
Route::get('/archive/academic-years', [ArchiveController::class, 'archivedAcademicYears']);
Route::post('/archive/academic-years/{id}', [ArchiveController::class, 'archiveAcademicYear']);
Route::post('/archive/academic-years/restore/{id}', [ArchiveController::class, 'restoreAcademicYear']);

// Protected routes
Route::middleware('auth:sanctum')->group(function () {
    // Dashboard
    Route::get('/dashboard', [DashboardController::class, 'index']);

    // Faculty Management
    // Route::apiResource('faculties', FacultyController::class);

    // Student Management
    // Route::apiResource('students', StudentController::class);

    // Departments
    // Route::apiResource('departments', DepartmentController::class);

    // Courses
    // Route::apiResource('courses', CourseController::class);

    // Academic Years
    // Route::apiResource('academic-years', AcademicYearController::class);

    // Archives
    // Archives (protected)
    // These are commented out during development to allow the UI to call archive/restore without authentication.
    // Route::get('/archive/students', [ArchiveController::class, 'archivedStudents']);
    // Route::get('/archive/faculties', [ArchiveController::class, 'archivedFaculties']);
    // Route::post('/archive/students/{id}', [ArchiveController::class, 'archiveStudent']);
    // Route::post('/archive/faculties/{id}', [ArchiveController::class, 'archiveFaculty']);
    // Route::post('/archive/students/restore/{id}', [ArchiveController::class, 'restoreStudent']);
    // Route::post('/archive/faculties/restore/{id}', [ArchiveController::class, 'restoreFaculty']);

    // Profile
    Route::get('/profile', [ProfileController::class, 'show']);
    Route::put('/profile', [ProfileController::class, 'update']);
    Route::put('/change-password', [ProfileController::class, 'changePassword']);
});
