<?php

use App\Http\Controllers\Webhooks\FonnteWebhookController;
use Illuminate\Support\Facades\Route;

Route::post('webhooks/fonnte/status', FonnteWebhookController::class)
    ->name('api.webhooks.fonnte.status');
