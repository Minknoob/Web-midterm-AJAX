<?php

use App\Http\Controllers\ProductSearchController;
use Illuminate\Support\Facades\Route;

Route::redirect('/', '/reload');

Route::get('/reload', [ProductSearchController::class, 'reload']);
Route::get('/ajax', [ProductSearchController::class, 'ajaxPage']);
Route::get('/ws', [ProductSearchController::class, 'webSocketPage']);

// Shared search endpoint.
Route::get('/api/products', [ProductSearchController::class, 'api']);

// Laravel proxies these protected requests to Node so browser tabs do not need a control token.
Route::post('/api/experiment/start', [ProductSearchController::class, 'startRealtimeExperiment']);
Route::post('/api/experiment/stop', [ProductSearchController::class, 'stopRealtimeExperiment']);
