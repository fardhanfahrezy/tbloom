<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

/**
 * @property int $id
 * @property CarbonImmutable $visit_date
 * @property int $visits_count
 */
#[Fillable(['visit_date', 'visits_count'])]
class DailyVisitStat extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'visit_date' => 'date',
            'visits_count' => 'integer',
        ];
    }

    public static function recordVisit(): void
    {
        $today = now('Asia/Jakarta')->toDateString();
        $sessionKey = "visit_recorded:{$today}";

        if (session()->isStarted() && session()->has($sessionKey)) {
            return;
        }

        $now = now();

        DB::statement(
            'INSERT INTO daily_visit_stats (visit_date, visits_count, created_at, updated_at) VALUES (?, 1, ?, ?) ON CONFLICT (visit_date) DO UPDATE SET visits_count = daily_visit_stats.visits_count + 1, updated_at = EXCLUDED.updated_at',
            [$today, $now, $now],
        );

        if (session()->isStarted()) {
            session()->put($sessionKey, true);
        }
    }
}
