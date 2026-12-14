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
        $nowJakarta = now('Asia/Jakarta');
        $today = $nowJakarta->toDateString();

        $revenueScope = fn ($query) => $query
            ->where('payment_status', PaymentStatus::Paid->value)
            ->orWhere('order_status', OrderStatus::Completed->value);

        $totalRevenue = (int) Order::query()
            ->where($revenueScope)
            ->selectRaw('COALESCE(SUM(total_price - payment_fee), 0) as revenue')
            ->value('revenue');

        $currentMonthStart = $nowJakarta->copy()->startOfMonth()->toDateString();
        $currentMonthEnd = $nowJakarta->copy()->endOfMonth()->toDateString();
        $previousMonthStart = $nowJakarta->copy()->subMonthNoOverflow()->startOfMonth()->toDateString();
        $previousMonthEnd = $nowJakarta->copy()->subMonthNoOverflow()->endOfMonth()->toDateString();

        $currentMonthRevenue = (int) Order::query()
            ->where($revenueScope)
            ->whereDate('order_date', '>=', $currentMonthStart)
            ->whereDate('order_date', '<=', $currentMonthEnd)
            ->selectRaw('COALESCE(SUM(total_price - payment_fee), 0) as revenue')
            ->value('revenue');

        $previousMonthRevenue = (int) Order::query()
            ->where($revenueScope)
            ->whereDate('order_date', '>=', $previousMonthStart)
            ->whereDate('order_date', '<=', $previousMonthEnd)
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

        $startDate = $nowJakarta->copy()->subDays(6)->startOfDay();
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

        $startMonth = $nowJakarta->copy()->subMonths(5)->startOfMonth();
        $revenueByMonth = Order::query()
            ->where($revenueScope)
            ->whereDate('order_date', '>=', $startMonth->toDateString())
            ->selectRaw("TO_CHAR(order_date, 'YYYY-MM') as month_key")
            ->selectRaw('COALESCE(SUM(total_price - payment_fee), 0) as revenue')
            ->groupByRaw("TO_CHAR(order_date, 'YYYY-MM')")
            ->pluck('revenue', 'month_key');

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

        $topCakeRows = Order::query()
            ->where('order_status', '!=', OrderStatus::Rejected->value)
            ->select('cake_id')
            ->selectRaw('COUNT(*) as orders_count')
            ->selectRaw('COALESCE(SUM(total_price - payment_fee), 0) as revenue')
            ->groupBy('cake_id')
            ->orderByDesc('orders_count')
            ->orderByDesc('revenue')
            ->limit(5)
            ->get();

        $cakesById = Cake::query()
            ->with('category:id,name')
            ->whereIn('id', $topCakeRows->pluck('cake_id')->all())
            ->get()
            ->keyBy('id');

        $topCakes = $topCakeRows
            ->map(function ($row) use ($cakesById): ?array {
                $cake = $cakesById->get($row->cake_id);

                if (! $cake) {
                    return null;
                }

                return [
                    'id' => $cake->id,
                    'name' => $cake->name,
                    'slug' => $cake->slug,
                    'category_name' => $cake->category?->name,
                    'orders_count' => (int) $row->getAttribute('orders_count'),
                    'revenue' => (int) $row->getAttribute('revenue'),
                ];
            })
            ->filter()
            ->values();

        $statusCounts = Order::query()
            ->select('order_status')
            ->selectRaw('COUNT(*) as total')
            ->groupBy('order_status')
            ->pluck('total', 'order_status');

        $countFor = fn (array $statuses): int => collect($statuses)
            ->sum(fn (OrderStatus $status): int => (int) ($statusCounts[$status->value] ?? 0));

        $orderStatusSummary = [
            'awaiting' => $countFor([
                OrderStatus::Pending,
                OrderStatus::AwaitingPayment,
                OrderStatus::PaymentConfirmed,
            ]),
            'inProgress' => $countFor([
                OrderStatus::Accepted,
                OrderStatus::Processing,
                OrderStatus::CompletedProduction,
                OrderStatus::ReadyOrShipping,
            ]),
            'completed' => $countFor([OrderStatus::Completed]),
            'rejected' => $countFor([OrderStatus::Rejected]),
        ];

        $totalOrders = array_sum($orderStatusSummary);

        return Inertia::render('owner/dashboard', [
            'stats' => [
                'totalRevenue' => $totalRevenue,
                'currentMonthRevenue' => $currentMonthRevenue,
                'previousMonthRevenue' => $previousMonthRevenue,
                'totalCustomers' => $totalCustomers,
                'totalAdmins' => $totalAdmins,
                'activeAdmins' => $activeAdmins,
                'activeCakes' => Cake::query()->where('is_active', true)->count(),
                'totalVisits' => $totalVisits,
                'todayVisits' => $todayVisits,
                'totalOrders' => $totalOrders,
            ],
            'recentVisits' => $recentVisits,
            'monthlyRevenue' => $monthlyRevenue,
            'topCakes' => $topCakes,
            'orderStatusSummary' => $orderStatusSummary,
        ]);
    }
}
