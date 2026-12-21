# Riwayat Perubahan (Changelog) — TBloom Cake

Dokumen ini mencatat riwayat perubahan signifikan pada konfigurasi, kode, dan dokumentasi proyek **TBloom Cake (`tbloom`)**.

---

## [Kategori Statis Hiasan (`decorations`)] — 2026-12-20

### Added & Changed

- **Database & Models (`2026_12_20_000001_create_decorations_tables`):**
    - Menambahkan tabel `decorations` (di-seed idempoten 4 baris statis: `buah` bertipe `checkbox`, serta `mini-crown`, `mid-crown`, dan `big-crown` bertipe `option`), `cake_decorations` (`additional_price` nullable mengikuti `default_price`), `order_decorations` (`name_snapshot`, `price_snapshot`), dan kolom `orders.decoration_price_snapshot`.
    - Menambahkan model `Decoration` dan `DecorationFactory`, serta relasi `decorations()` pada `Cake` dan `Order`.
- **Routes, Controllers, Requests, & Services:**
    - Menambahkan tab statis **Hiasan** pada `CakeOptionController` & `/admin/options` (tanpa form Tambah & tanpa tombol Hapus; `POST` untuk `decorations` ditolak `404`, `DELETE` ditolak `405`, `PATCH` hanya memperbarui `default_price` dan `is_active` tanpa mengubah `name`).
    - Menghubungkan hiasan ke `Admin\CakeController`, `SaveCakeRequest`, `Owner\CatalogController`, `CatalogController`, `StoreOrderRequest` (maksimal 1 item bertipe `option`), `OrderPricingService`, `OrderQuoteService`, `OrderLifecycleService`, `OrderController`, dan `Admin\OrderController`.
- **Keputusan Bisnis:** Sifat statis (tidak bisa ditambah/dikurangi) pada kategori Hiasan merupakan keputusan eksplisit owner.

---

## [WhatsApp Notification via Fonnte (Queue + Events + Outbox + Logs)] — 2026-12-14

### Added & Changed

- **Database & Models (`2026_12_14_000001_create_whatsapp_notification_tables`):**
    - Menambahkan tabel `notification_settings` (token & webhook secret terenkripsi), `notification_outbox` (idempotency & tracking percobaan), dan `notification_logs`.
    - Menambahkan enum `NotificationEventType` dan `NotificationOutboxStatus`, serta model `NotificationSetting`, `NotificationOutbox`, `NotificationLog`.
- **Events, Listeners, Services, & Queue Job:**
    - Menambahkan 6 event bisnis (`OrderCreated`, `PaymentSucceeded`, `PaymentFailed`, `OrderStatusChanged`, `OrderCancelled` → dipetakan ke `OrderStatus::Rejected`, `OrderCompleted`) dan subscriber `OrderWhatsAppNotificationSubscriber` yang dipicu setelah `DB::transaction()` commit.
    - Menambahkan `FonnteService`, `WhatsAppNotificationService` (dengan fallback `store_settings.whatsapp_admin_number` tanpa mengubah CTA publik), dan `SendWhatsAppNotificationJob` (`tries=3`, `backoff=[10,60,180]`, `timeout=20`).
- **Webhook & Halaman Admin:**
    - Menambahkan `POST /api/webhooks/fonnte/status` (`routes/api.php`, `FonnteWebhookController`) dengan verifikasi secret key dan idempotency berbasis `provider_message_id`.
    - Menambahkan halaman Admin `/admin/notifications` (`Admin\NotificationController`, `resources/js/pages/admin/notifications/index.tsx`) untuk pengaturan nomor admin, token Fonnte, toggle integrasi/event, pesan pengujian, filter/cari log, dan kirim ulang notifikasi gagal.
- **Menjalankan Queue Worker:**
    - Jalankan `php artisan queue:work --tries=3 --timeout=30` agar antrean notifikasi WhatsApp diproses di latar belakang.

---

## [Deployment Prep: Railway + Supabase] — 2026-12-08

### Added & Changed

- **Konfigurasi Proxy, HTTPS, & Supabase Storage (`S3`):**
    - Menambahkan `trustProxies(at: '*')` di `bootstrap/app.php` dan `URL::forceScheme('https')` untuk production di `AppServiceProvider.php`.
    - Menginstal `league/flysystem-aws-s3-v3` dan memperbarui `config/filesystems.php` (`disk('public')`) agar mendukung switching antara `local` (dev/test) dan `s3` (Supabase Storage) melalui `PUBLIC_FILESYSTEM_DRIVER`.
- **Container & Konfigurasi Railway:**
    - Menambahkan multi-stage `Dockerfile` (FrankenPHP PHP 8.4 + Node 22), `docker/start.sh`, `.dockerignore`, dan `railway.json` (`preDeployCommand: php artisan migrate --force`, healthcheck `/up`).
    - Melengkapi `.env.example` dan `docs/DEPLOYMENT.md` dengan panduan konfigurasi **Railway + Supabase** (Session Pooler + S3 Storage).

---

## [Cupcake Box, Optional Cake Message & Domain Glossary] — 2026-12-04

### Added & Changed

- **Domain Model & Cupcake Box (`GLOSSARY.md`, `CatalogSeeder.php`):**
    - Menambahkan `GLOSSARY.md` (`Catalog Product`, `Cupcake Box`, `Custom Order`, `Daily Capacity`).
    - Menambahkan kategori **Cupcake Box**, opsi `Box of 6` & `Box of 12` pada `sizes`, dan produk **Classic Cupcake Box** di `CatalogSeeder` serta memperbarui label UI menjadi `Ukuran / Paket`.
    - Menambahkan catatan & tautan CTA **Custom Order** WhatsApp untuk permintaan _mix-flavor_ atau desain khusus di `cakes/show.tsx` dan `orders/create.tsx`.
- **Kolom `cake_message` Opsional (`orders.cake_message`):**
    - Menambahkan migrasi `2026_12_04_000001_make_cake_message_nullable_on_orders_table` (dengan backfill `NULL` pada `down()`).
    - Mengubah validasi `cake_message` menjadi `nullable` di `StoreOrderRequest`, aman terhadap key yang tidak dikirim di `OrderController::store()`, serta memperbarui tampilan form dan detail pesanan.

---

## [Shipping Fee Calculation (OSM + Leaflet + Nominatim + OSRM)] — 2026-11-24

### Added & Changed

- **Perhitungan Ongkos Kirim Otomatis (`ShippingService` + Leaflet + OpenStreetMap):**
    - Menambahkan migrasi `2026_11_24_000001_add_shipping_columns_to_orders_table` (`delivery_latitude`, `delivery_longitude`, `delivery_distance_km`, `delivery_fee`) pada tabel `orders` dan default pengaturan lokasi toko (`Jl. Mayor Sastraatmaja No.2, Margadadi, Kec. Indramayu`) serta tarif dasar + per km di `CatalogSeeder`.
    - Menambahkan `App\Services\ShippingService` untuk proxy pencarian alamat (Nominatim), reverse geocoding, dan perhitungan jarak rute + geometri polyline (OSRM) beserta caching.
    - Memperbarui `OrderPricingService` (biaya persentase Midtrans dihitung dari `subtotal + delivery_fee`) dan `MidtransPaymentService` (menyertakan item `DELIVERY-FEE` di Snap `item_details`).
    - Menambahkan `ShippingController` (`/orders/shipping/search`, `/orders/shipping/reverse`), integrasi peta interaktif `DeliveryMap` (`leaflet`) di `orders/create.tsx`, rincian ongkir di `orders/show.tsx` & `admin/orders/show.tsx`, serta form pengaturan lokasi toko & tarif ongkir di `admin/orders/index.tsx`.
    - Menambahkan feature test `tests/Feature/OrderShippingCalculationTest.php`.

---

## [Hardening, Performance, Libraries & Full-Bleed Hero] — 2026-11-23

### Added & Changed

- **Keandalan Pembayaran Midtrans & Operasional:**
    - Menambahkan `MidtransPaymentService::applyTransactionStatus()` dan `syncStatus()` untuk sinkronisasi langsung ke Midtrans Status API (`/v2/{order_id}/status`), otomatis saat Customer membuka halaman detail pesanan maupun manual via tombol _Cek Status Pembayaran_.
    - Menambahkan endpoint Admin `POST /admin/orders/{order}/sync-payment` beserta tombol _Cek Status Midtrans_ di `admin/orders/show.tsx`.
    - Memasang rate limiting (`throttle`) pada `POST /orders/calculate-preview` (`60/menit`), `POST /orders/{order}/sync-payment` (`10/menit`), dan `POST /admin/orders/{order}/sync-payment` (`15/menit`).
    - Memperjelas badge status pesanan & pembayaran di `orders/show.tsx`, `orders/index.tsx`, `admin/orders/show.tsx`, dan `admin/orders/index.tsx`.
- **Optimasi Gambar, Observability, & Grafik Owner:**
    - Menginstall `intervention/image-laravel` dan menambahkan `App\Services\ImageUploadService` untuk konversi otomatis foto katalog kue & foto referensi pesanan ke format **WebP** (maks lebar `1200px`).
    - Menginstall `sentry/sentry-laravel` + `@sentry/react` (`config/sentry.php`, `bootstrap/app.php`, `resources/js/app.tsx`, `.env.example`) yang aktif aman saat `SENTRY_LARAVEL_DSN` / `VITE_SENTRY_DSN` diisi.
    - Menginstall `recharts` dan menambahkan grafik interaktif **Tren Pendapatan 6 Bulan Terakhir** (`BarChart`) serta **Tren Kunjungan 7 Hari Terakhir** (`AreaChart`) di `owner/dashboard.tsx`.
- **Performa, Halaman Error Kustom, & UI Polish:**
    - Memangkas deklarasi `@font-face` Poppins di `resources/css/app.css` dari 18 file `.ttf` menjadi 6 bobot aktif (`400`, `400 italic`, `500`, `500 italic`, `600`, `700`).
    - Menambahkan paginasi (`paginate(15)`) + komponen reusable `PaginationNav` pada daftar pesanan Customer (`/orders`) dan Admin (`/admin/orders`).
    - Menambahkan halaman error Inertia kustom bertema TBloom Cake (`resources/js/pages/errors/error.tsx`) untuk status `403`, `404`, `500`, dan `503`.
    - Merombak Hero Section pada `resources/js/pages/welcome.tsx` menjadi **Centered Ambient-Video Hero** (`public/assets/welcome/hero-video.mp4` + `hero-poster.webp` hasil optimasi WebP dari `resources/img/foto_herosection.png`) dengan warm scrim `--coffee-bean/60`, kontrol Play/Pause aksesibel (`prefers-reduced-motion` & `saveData`), tombol `rounded-md`, serta merapikan _single-border elevation_ pada `/katalog`, `/cakes/{slug}`, dan `/orders/create`.
- **Integrasi 6 Library UI/UX (`react-day-picker`, `motion`, `vaul`, `embla-carousel-react`, `@tanstack/react-table`, `cmdk`):**
    - Menambahkan `CapacityService::unavailableDatesInRange()` + kalender visual `Calendar` (`react-day-picker`) pada `/orders/create` untuk menonaktifkan tanggal `< H-min` dan tanggal penuh/tutup secara langsung.
    - Menambahkan transisi Stepper halus berbasis `motion` (`<MotionConfig reducedMotion="user">`) serta _bottom sheet_ `Drawer` (`vaul`) untuk rincian harga mobile pada `/orders/create` dan filter kategori mobile pada `/katalog`.
    - Menambahkan `CakeCarousel` (`embla-carousel-react`) pada viewport mobile di beranda (`welcome.tsx`) dan tabel pesanan Admin sortable `DataTable` (`@tanstack/react-table`) pada `/admin/orders`.

---

## [Audit Remediation P0–P2 & Role Catalogs] — 2026-11-22

### Added & Changed

- **Katalog Khusus Per Role (Navigasi Konsisten):**
    - Menambahkan `/admin/cakes/{cake}` (`admin/cakes/show.tsx`) beserta filter kategori & pencarian di `/admin/cakes` serta pengamanan hapus jika kue sudah memiliki pesanan.
    - Menambahkan `App\Http\Controllers\Owner\CatalogController` beserta `/owner/catalog` dan `/owner/catalog/{cake:slug}` (`owner/catalog/index.tsx`, `owner/catalog/show.tsx`) di dalam layout sidebar Owner untuk memantau produk, jumlah pesanan, dan omzet per kue.
    - Mengarahkan Admin & Owner yang mengakses `/katalog` atau `/cakes/{slug}` ke halaman katalog sidebar masing-masing (`AppSidebar` tidak lagi menautkan Admin/Owner keluar ke top-nav publik).
- **Perbaikan P0–P2 Hasil Audit Impeccable + UI/UX Pro Max:**
    - **P0:** Menambahkan menu akun Customer (`Pesanan Saya`, `Pengaturan Akun`, `Keluar`) di `PublicHeader`; menambahkan `ConfirmDialog` untuk seluruh aksi hapus/nonaktif Admin & Owner serta penolakan pesanan.
    - **P1:** Menjadikan `recipient_age` opsional (`2026_11_22_000001_make_recipient_age_nullable_on_orders_table`); mengunci lanjut Tahap 1 saat `preview` sedang loading/error (+ tombol _Coba Lagi_); menambahkan bar total mobile pada `/orders/create`; memperbaiki kontras `--destructive` dark mode, dukungan `prefers-reduced-motion`, `aria-describedby`, `aria-pressed`, dan `aria-hidden="true"`; melokalkan sisa label starter kit ke Bahasa Indonesia dan mengganti pesan error teknis Midtrans/Fase 3.
    - **P2:** Melipat pengaturan _Biaya Layanan Midtrans_ di `/admin/orders`, menambahkan pencarian & filter `required_date`, mengelompokkan `AppSidebar`, memakai `PasswordInput` pada form Admin Owner, dan membersihkan sisa warna `neutral-*`/`red-*`/`green-*`.
- **Pengujian Pest:** Menambah skenario pada `tests/Feature/CatalogTest.php` dan `tests/Feature/OrderPricingAndPaymentTest.php` (`75 passed`, `392 assertions`).

---

## [Fase 3] — 2026-11-21

### Added (Form Pemesanan Stepper 3 Tahap, Locking Kapasitas, & Midtrans Snap)

- **Skema & Model Transaksi (`database/migrations/2026_11_21_000001_create_orders_table.php`):**
    - Menambahkan tabel `orders`, `payments`, dan `order_status_histories` beserta Enums (`OrderStatus`, `FulfillmentMethod`, `PaymentMethod`, `PaymentStatus`) dan Model Eloquent (`Order`, `Payment`, `OrderStatusHistory`).
    - Menambahkan default `midtrans_fee_type` (`fixed`) dan `midtrans_fee_value` (`4000`) pada `CatalogSeeder.php`.
- **Services Kritis & Webhook:**
    - `App\Services\CapacityService`: Penegakan batas `minimum_order_days` dalam zona waktu `Asia/Jakarta`, reservasi kapasitas harian atomik (`DB::transaction` + `lockForUpdate()`), dan pengembalian kapasitas idempoten via `capacity_released_at`.
    - `App\Services\OrderPricingService`: Perhitungan total harga resmi di backend (harga dasar + opsi + biaya layanan Midtrans).
    - `App\Services\MidtransPaymentService` & `App\Http\Controllers\Webhooks\MidtransWebhookController`: Pembuatan transaksi Midtrans Snap, pengecualian CSRF pada `/webhooks/midtrans`, verifikasi `signature_key` SHA-512, konfirmasi status pembayaran, serta pelepasan kapasitas otomatis saat `expire`/`cancel`/`deny`.
- **UI Pemesanan Customer & Manajemen Pesanan Admin:**
    - Mengaktifkan tombol **"Pesan Kue Ini"** pada `resources/js/pages/cakes/show.tsx` dan membangun Stepper 3 Tahap di `resources/js/pages/orders/create.tsx` (retensi data saat klik **Kembali**, preview tanggal/kapasitas & harga real-time via `/orders/calculate-preview`, dan penonaktifan **Cash** otomatis saat **Delivery**).
    - Menambahkan halaman `Pesanan Saya` (`orders/index.tsx`, `orders/show.tsx`) dengan integrasi Midtrans Snap dinamis dan menu navigasi di `PublicHeader`.
    - Menambahkan manajemen pesanan Admin (`admin/orders/index.tsx`, `admin/orders/show.tsx`) beserta pengaturan biaya layanan Midtrans dan menghubungkan `totalRevenue` nyata pada `OwnerDashboardController`.
- **Pengujian Pest:** Menambahkan `tests/Feature/OrderCapacityAndDateTest.php` dan `tests/Feature/OrderPricingAndPaymentTest.php` (`73 passed`, `350 assertions`).

---

## [Fase 2 & Penyempurnaan Brand/Design] — 2026-11-18

### Added & Changed (Katalog Kue, Kapasitas Harian, & Identitas Visual _The Warm Patisserie Atelier_)

- **Skema & Operasional Katalog, Kapasitas, & Pengunjung:**
    - Migrasi & Model untuk `categories`, `cakes`, `sizes`, `flavors`, `fillings` (beserta pivot harga tambahan), `daily_capacities`, `pickup_delivery_time_slots`, dan `daily_visit_stats`, lengkap dengan Factory dan `CatalogSeeder.php`.
    - Memisahkan Landing Page editorial (`/`, `welcome.tsx`, slogan resmi TBloom Cake & 4 produk unggulan) dan halaman Katalog lengkap (`/katalog`, `katalog/index.tsx`) serta Detail Kue (`/cakes/{slug}`, `cakes/show.tsx`) dengan navigasi atas konsisten (`PublicHeader` / `PublicFooter`).
    - Membangun Dashboard Admin & CRUD Kategori, Kue (+ upload foto), Master Opsi, Kapasitas Harian (`max_capacity >= used_capacity`), Slot Jam, serta Dashboard Owner (`OwnerDashboardController`, `AdminAccountController`) dan sidebar terpadu berbasis role (`app-sidebar.tsx`).
- **Identitas Visual & Impeccable Design System:**
    - Menetapkan kanvas Light Mode ke `#C3B59C` (_Khaki Beige_), kartu ke `#FDF9F8` (_Warm Porcelain_), kontras teks/border WCAG AA, Dark Mode `#251306` (_Coffee Bean_), serta logo wordmark `public/favicon.PNG` (`dark:brightness-0 dark:invert`, tanpa teks duplikat).
    - Menyelaraskan `PRODUCT.md`, `DESIGN.md`, dan `.impeccable/design.json`.

---

## [Fase 1] — 2026-11-17

### Added (Fondasi RBAC 3 Role, Zona Waktu `Asia/Jakarta`, & OTP WhatsApp Fonnte)

- Mengubah zona waktu aplikasi default menjadi `Asia/Jakarta` dan menambah konfigurasi layanan `fonnte`, `midtrans`, dan `whatsapp` pada `config/services.php`.
- Menambahkan kolom `role` (`owner` | `admin` | `customer`), `phone`, `phone_verified_at`, dan `is_active` pada tabel `users`, serta tabel `whatsapp_otps` dan `store_settings`.
- Membangun `EnsureUserHasRole` (`role`), `EnsurePhoneIsVerified` (`phone.verified`), Artisan Command `php artisan app:create-owner`, `FonnteOtpService`, `WhatsAppVerificationController`, dukungan login **Email atau Nomor WhatsApp** di `FortifyServiceProvider`, dan antarmuka autentikasi berbahasa Indonesia.

### Configured (Fondasi Awal pada 2026-11-17)

- Konfigurasi PostgreSQL 18 (`pgsql`) untuk database `tbloom` dan `tbloom_test`.
- Setup dokumentasi awal di `README.md`, `AGENTS.md`, `CLAUDE.md`, dan `docs/`.
