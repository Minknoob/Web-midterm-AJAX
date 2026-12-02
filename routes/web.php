<?php

use App\Http\Controllers\ProductSearchController;
use Illuminate\Support\Facades\Route;

Route::redirect('/', '/reload');

Route::get('/reload', [ProductSearchController::class, 'reload']);
Route::get('/ajax', [ProductSearchController::class, 'ajaxPage']);

// Kept in web.php instead of api.php so benchmark requests share the same middleware without API rate limiting.
Route::get('/api/products', [ProductSearchController::class, 'api']);
