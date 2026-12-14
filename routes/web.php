<?php

use App\Http\Controllers\Admin\AdminDashboardController;
use App\Http\Controllers\Admin\CakeController;
use App\Http\Controllers\Admin\CakeOptionController;
use App\Http\Controllers\Admin\CapacityController;
use App\Http\Controllers\Admin\CategoryController;
use App\Http\Controllers\Admin\NotificationController as AdminNotificationController;
use App\Http\Controllers\Admin\OrderController as AdminOrderController;
use App\Http\Controllers\Auth\WhatsAppVerificationController;
use App\Http\Controllers\CatalogController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\Owner\AdminAccountController;
use App\Http\Controllers\Owner\CatalogController as OwnerCatalogController;
use App\Http\Controllers\Owner\OwnerDashboardController;
use App\Http\Controllers\ShippingController;
use App\Http\Controllers\Webhooks\MidtransWebhookController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/', [CatalogController::class, 'landing'])->name('home');
Route::get('/katalog', [CatalogController::class, 'index'])->name('catalog.index');
Route::get('/cakes/{cake:slug}', [CatalogController::class, 'show'])->name('cakes.show');

Route::post('/webhooks/midtrans', MidtransWebhookController::class)->name('webhooks.midtrans');

Route::middleware(['auth'])->group(function () {
    Route::get('verify-whatsapp', [WhatsAppVerificationController::class, 'notice'])
        ->name('whatsapp.verification.notice');
    Route::post('verify-whatsapp/send', [WhatsAppVerificationController::class, 'send'])
        ->middleware('throttle:3,1')
        ->name('whatsapp.verification.send');
    Route::post('verify-whatsapp/confirm', [WhatsAppVerificationController::class, 'confirm'])
        ->middleware('throttle:5,1')
        ->name('whatsapp.verification.confirm');
    Route::patch('verify-whatsapp/phone', [WhatsAppVerificationController::class, 'updatePhone'])
        ->middleware('throttle:3,1')
        ->name('whatsapp.verification.phone');
});

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/orders/shipping/search', [ShippingController::class, 'search'])
        ->middleware('throttle:30,1')
        ->name('orders.shipping.search');
    Route::get('/orders/shipping/reverse', [ShippingController::class, 'reverse'])
        ->middleware('throttle:30,1')
        ->name('orders.shipping.reverse');
});

Route::middleware(['auth', 'verified', 'phone.verified'])->group(function () {
    Route::get('dashboard', function (Request $request) {
        $user = $request->user();

        if ($user->isOwner()) {
            return redirect()->route('owner.dashboard');
        }

        if ($user->isAdmin()) {
            return redirect()->route('admin.dashboard');
        }

        return redirect()->route('home');
    })->name('dashboard');
});

Route::middleware(['auth', 'verified', 'phone.verified', 'role:customer'])->group(function () {
    Route::get('/cakes/{cake:slug}/order', [OrderController::class, 'create'])->name('cakes.order');
    Route::post('/orders/calculate-preview', [OrderController::class, 'preview'])
        ->middleware('throttle:60,1')
        ->name('orders.preview');
    Route::post('/orders', [OrderController::class, 'store'])->name('orders.store');
    Route::get('/orders', [OrderController::class, 'index'])->name('orders.index');
    Route::get('/orders/{order:order_number}', [OrderController::class, 'show'])->name('orders.show');
    Route::post('/orders/{order:order_number}/sync-payment', [OrderController::class, 'syncPayment'])
        ->middleware('throttle:10,1')
        ->name('orders.sync-payment');
});

Route::middleware(['auth', 'verified', 'role:admin'])
    ->prefix('admin')
    ->name('admin.')
    ->group(function () {
        Route::get('dashboard', AdminDashboardController::class)->name('dashboard');

        Route::get('categories', [CategoryController::class, 'index'])->name('categories.index');
        Route::post('categories', [CategoryController::class, 'store'])->name('categories.store');
        Route::patch('categories/{category}', [CategoryController::class, 'update'])->name('categories.update');
        Route::delete('categories/{category}', [CategoryController::class, 'destroy'])->name('categories.destroy');

        Route::get('cakes', [CakeController::class, 'index'])->name('cakes.index');
        Route::get('cakes/create', [CakeController::class, 'create'])->name('cakes.create');
        Route::post('cakes', [CakeController::class, 'store'])->name('cakes.store');
        Route::get('cakes/{cake}', [CakeController::class, 'show'])->whereNumber('cake')->name('cakes.show');
        Route::get('cakes/{cake}/edit', [CakeController::class, 'edit'])->whereNumber('cake')->name('cakes.edit');
        Route::patch('cakes/{cake}', [CakeController::class, 'update'])->name('cakes.update');
        Route::delete('cakes/{cake}', [CakeController::class, 'destroy'])->name('cakes.destroy');

        Route::get('options', [CakeOptionController::class, 'index'])->name('options.index');
        Route::post('options/{type}', [CakeOptionController::class, 'store'])
            ->whereIn('type', ['sizes', 'flavors', 'fillings'])
            ->name('options.store');
        Route::patch('options/{type}/{id}', [CakeOptionController::class, 'update'])
            ->whereIn('type', ['sizes', 'flavors', 'fillings'])
            ->name('options.update');
        Route::delete('options/{type}/{id}', [CakeOptionController::class, 'destroy'])
            ->whereIn('type', ['sizes', 'flavors', 'fillings'])
            ->name('options.destroy');

        Route::get('capacities', [CapacityController::class, 'index'])->name('capacities.index');
        Route::patch('capacities/default', [CapacityController::class, 'updateDefault'])->name('capacities.default');
        Route::post('capacities', [CapacityController::class, 'store'])->name('capacities.store');
        Route::post('time-slots', [CapacityController::class, 'storeSlot'])->name('time-slots.store');
        Route::patch('time-slots/{slot}', [CapacityController::class, 'updateSlot'])->name('time-slots.update');
        Route::delete('time-slots/{slot}', [CapacityController::class, 'destroySlot'])->name('time-slots.destroy');

        Route::get('orders', [AdminOrderController::class, 'index'])->name('orders.index');
        Route::patch('orders/payment-fee', [AdminOrderController::class, 'updatePaymentFee'])->name('orders.payment-fee');
        Route::patch('orders/shipping-settings', [AdminOrderController::class, 'updateShippingSettings'])->name('orders.shipping-settings');
        Route::get('orders/{order:order_number}', [AdminOrderController::class, 'show'])->name('orders.show');
        Route::patch('orders/{order:order_number}/status', [AdminOrderController::class, 'updateStatus'])->name('orders.status');
        Route::post('orders/{order:order_number}/sync-payment', [AdminOrderController::class, 'syncPayment'])
            ->middleware('throttle:15,1')
            ->name('orders.sync-payment');

        Route::get('notifications', [AdminNotificationController::class, 'index'])->name('notifications.index');
        Route::put('notifications/settings', [AdminNotificationController::class, 'updateSettings'])->name('notifications.settings.update');
        Route::post('notifications/test', [AdminNotificationController::class, 'sendTest'])->name('notifications.test');
        Route::post('notifications/outbox/{outbox}/retry', [AdminNotificationController::class, 'retry'])->name('notifications.retry');
    });

Route::middleware(['auth', 'verified', 'role:owner'])
    ->prefix('owner')
    ->name('owner.')
    ->group(function () {
        Route::get('dashboard', OwnerDashboardController::class)->name('dashboard');
        Route::get('catalog', [OwnerCatalogController::class, 'index'])->name('catalog.index');
        Route::get('catalog/{cake:slug}', [OwnerCatalogController::class, 'show'])->name('catalog.show');
        Route::get('admins', [AdminAccountController::class, 'index'])->name('admins.index');
        Route::post('admins', [AdminAccountController::class, 'store'])->name('admins.store');
        Route::patch('admins/{user}/toggle-active', [AdminAccountController::class, 'toggleActive'])->name('admins.toggle-active');
    });

require __DIR__.'/settings.php';
