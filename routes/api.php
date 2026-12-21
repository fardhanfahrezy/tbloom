<?php

use App\Http\Controllers\Webhooks\FonnteWebhookController;
use Illuminate\Support\Facades\Route;

Route::post('webhooks/fonnte/status', FonnteWebhookController::class)
    ->middleware('throttle:60,1')
    ->name('api.webhooks.fonnte.status');
