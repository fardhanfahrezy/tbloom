<?php

namespace App\Http\Controllers\Owner;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\Cake;
use App\Models\DailyVisitStat;
use App\Models\Order;
use App\Models\User;
use Inertia\Inertia;
use Inertia\Response;

class OwnerDashboardController extends Controller
{
    public function __invoke(): Response
    {
        $today = now('Asia/Jakarta')->toDateString();

        $totalRevenue = (int) Order::query()
            ->where(function ($query): void {
                $query->where('payment_status', PaymentStatus::Paid->value)
                    ->orWhere('order_status', OrderStatus::Completed->value);
            })
            ->selectRaw('COALESCE(SUM(total_price - payment_fee), 0) as revenue')
            ->value('revenue');

        $totalCustomers = User::query()->where('role', UserRole::Customer)->count();
        $totalAdmins = User::query()->where('role', UserRole::Admin)->count();
        $activeAdmins = User::query()
            ->where('role', UserRole::Admin)
            ->where('is_active', true)
            ->count();

        $totalVisits = (int) DailyVisitStat::query()->sum('visits_count');
        $todayVisits = (int) (DailyVisitStat::query()
            ->whereDate('visit_date', $today)
            ->value('visits_count') ?? 0);

        $startDate = now('Asia/Jakarta')->subDays(6)->startOfDay();
        $visitsByDate = DailyVisitStat::query()
            ->whereDate('visit_date', '>=', $startDate->toDateString())
            ->get()
            ->keyBy(fn (DailyVisitStat $stat): string => $stat->visit_date->format('Y-m-d'));

        $recentVisits = collect(range(0, 6))
            ->map(function (int $offset) use ($startDate, $visitsByDate): array {
                $date = $startDate->copy()->addDays($offset);
                $stat = $visitsByDate->get($date->format('Y-m-d'));

                return [
                    'date' => $date->format('d M'),
                    'visits' => $stat !== null ? (int) $stat->visits_count : 0,
                ];
            })
            ->values();

        $startMonth = now('Asia/Jakarta')->subMonths(5)->startOfMonth();
        $paidOrders = Order::query()
            ->where(function ($query): void {
                $query->where('payment_status', PaymentStatus::Paid->value)
                    ->orWhere('order_status', OrderStatus::Completed->value);
            })
            ->whereDate('order_date', '>=', $startMonth->toDateString())
            ->get(['order_date', 'total_price', 'payment_fee']);

        $revenueByMonth = [];
        foreach ($paidOrders as $order) {
            $key = $order->order_date->format('Y-m');
            $revenueByMonth[$key] = ($revenueByMonth[$key] ?? 0) + ($order->total_price - $order->payment_fee);
        }

        $monthlyRevenue = collect(range(0, 5))
            ->map(function (int $offset) use ($startMonth, $revenueByMonth): array {
                $month = $startMonth->copy()->addMonths($offset);
                $key = $month->format('Y-m');

                return [
                    'month' => $month->format('M Y'),
                    'revenue' => (int) ($revenueByMonth[$key] ?? 0),
                ];
            })
            ->values();

        return Inertia::render('owner/dashboard', [
            'stats' => [
                'totalRevenue' => $totalRevenue,
                'totalCustomers' => $totalCustomers,
                'totalAdmins' => $totalAdmins,
                'activeAdmins' => $activeAdmins,
                'activeCakes' => Cake::query()->where('is_active', true)->count(),
                'totalVisits' => $totalVisits,
                'todayVisits' => $todayVisits,
            ],
            'recentVisits' => $recentVisits,
            'monthlyRevenue' => $monthlyRevenue,
        ]);
    }
}
