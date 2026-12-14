# syntax=docker/dockerfile:1

FROM node:22-bookworm-slim AS node_base

FROM dunglas/frankenphp:1-php8.4 AS builder

COPY --from=node_base /usr/local /usr/local
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

RUN apt-get update && apt-get install -y --no-install-recommends \
    git \
    unzip \
    && rm -rf /var/lib/apt/lists/*

RUN install-php-extensions \
    bcmath \
    gd \
    intl \
    opcache \
    pcntl \
    pdo_pgsql \
    pgsql \
    zip

WORKDIR /app

COPY composer.json composer.lock ./
RUN composer install --no-dev --optimize-autoloader --no-interaction --no-scripts

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

RUN APP_ENV=production \
    APP_KEY=base64:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA= \
    CACHE_STORE=array \
    SESSION_DRIVER=array \
    npm run build

FROM dunglas/frankenphp:1-php8.4 AS runtime

RUN install-php-extensions \
    bcmath \
    gd \
    intl \
    opcache \
    pcntl \
    pdo_pgsql \
    pgsql \
    zip

WORKDIR /app

COPY --from=builder /app /app
RUN rm -rf /app/node_modules /app/tests

RUN mkdir -p storage/framework/cache storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
    && chown -R www-data:www-data storage bootstrap/cache \
    && chmod +x /app/docker/start.sh

ENV SERVER_NAME=:8080

EXPOSE 8080

CMD ["/app/docker/start.sh"]
