<?php

namespace App\Http\Controllers\Admin;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Models\Cake;
use App\Models\Category;
use App\Models\DailyCapacity;
use App\Models\Order;
use App\Models\PickupDeliveryTimeSlot;
use App\Models\StoreSetting;
use Carbon\CarbonInterface;
use Inertia\Inertia;
use Inertia\Response;

class AdminDashboardController extends Controller
{
    public function __invoke(): Response
    {
        $nowJakarta = now('Asia/Jakarta');
        $today = $nowJakarta->toDateString();
        $tomorrow = $nowJakarta->copy()->addDay()->toDateString();

        $defaultCapacity = (int) StoreSetting::getValue('default_daily_capacity', '5');
        $todayCapacity = DailyCapacity::query()->whereDate('production_date', $today)->first();

        $actionableStatuses = [
            OrderStatus::Pending->value,
            OrderStatus::AwaitingPayment->value,
            OrderStatus::PaymentConfirmed->value,
        ];

        $actionableOrders = Order::query()
            ->with(['user:id,name', 'cake:id,name'])
            ->whereIn('order_status', $actionableStatuses)
            ->orderBy('required_date')
            ->latest('created_at')
            ->limit(6)
            ->get()
            ->map(fn (Order $order): array => [
                'id' => $order->id,
                'order_number' => $order->order_number,
                'customer_name' => $order->user->name ?? $order->recipient_name,
                'cake_name' => $order->cake->name ?? 'Kue Katalog',
                'required_date' => $this->formatIndonesianDate($order->required_date),
                'delivery_time' => $order->delivery_time,
                'fulfillment_label' => $order->fulfillment_method->label(),
                'order_status' => $order->order_status->value,
                'order_status_label' => $order->order_status->label($order->fulfillment_method->value),
                'total_price' => $order->total_price,
            ]);

        $upcomingSchedule = Order::query()
            ->with(['user:id,name', 'cake:id,name'])
            ->whereDate('required_date', '>=', $today)
            ->whereDate('required_date', '<=', $tomorrow)
            ->where('order_status', '!=', OrderStatus::Rejected->value)
            ->orderBy('required_date')
            ->orderBy('delivery_time')
            ->limit(16)
            ->get()
            ->map(fn (Order $order): array => [
                'id' => $order->id,
                'order_number' => $order->order_number,
                'customer_name' => $order->user->name ?? $order->recipient_name,
                'cake_name' => $order->cake->name ?? 'Kue Katalog',
                'schedule_day' => $order->required_date->toDateString() === $today ? 'today' : 'tomorrow',
                'required_date' => $this->formatIndonesianDate($order->required_date),
                'delivery_time' => $order->delivery_time,
                'fulfillment_method' => $order->fulfillment_method->value,
                'fulfillment_label' => $order->fulfillment_method->label(),
                'order_status' => $order->order_status->value,
                'order_status_label' => $order->order_status->label($order->fulfillment_method->value),
            ]);

        return Inertia::render('admin/dashboard', [
            'stats' => [
                'activeCakes' => Cake::query()->where('is_active', true)->count(),
                'totalCakes' => Cake::query()->count(),
                'activeCategories' => Category::query()->where('is_active', true)->count(),
                'activeTimeSlots' => PickupDeliveryTimeSlot::query()->where('is_active', true)->count(),
                'pendingOrders' => Order::query()
                    ->whereIn('order_status', $actionableStatuses)
                    ->count(),
                'totalOrders' => Order::query()->count(),
                'todayMaxCapacity' => $todayCapacity->max_capacity ?? $defaultCapacity,
                'todayUsedCapacity' => $todayCapacity->used_capacity ?? 0,
                'todayRemainingCapacity' => $todayCapacity ? $todayCapacity->remainingCapacity() : $defaultCapacity,
                'todayIsClosed' => $todayCapacity->is_closed ?? false,
            ],
            'actionableOrders' => $actionableOrders,
            'upcomingSchedule' => $upcomingSchedule,
            'scheduleDates' => [
                'todayLabel' => $this->formatIndonesianDate($nowJakarta),
                'tomorrowLabel' => $this->formatIndonesianDate($nowJakarta->copy()->addDay()),
            ],
        ]);
    }

    private function formatIndonesianDate(CarbonInterface $date): string
    {
        return $date->locale('id')->translatedFormat('d M Y');
    }
}
