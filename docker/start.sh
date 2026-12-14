#!/usr/bin/env sh
set -e

php artisan migrate --force
php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan event:cache

(
    while true; do
        php artisan queue:work --tries=3 --timeout=30 --sleep=3 --max-time=3600
        sleep 5
    done
) &

exec frankenphp php-server --listen ":${PORT:-8080}" --root /app/public
