<?php

use Illuminate\Support\Facades\Route;

// SPA catch-all (React handles routing, including showing the login form at root)
Route::get('/{any?}', function () {
    return view('welcome');
})->where('any', '.*');