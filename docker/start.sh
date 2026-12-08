#!/usr/bin/env sh
set -e

php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan event:cache

exec frankenphp php-server --listen ":${PORT:-8080}" --root /app/public
