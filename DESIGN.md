---
name: TBloom Cake
description: Lembut, intim, dan elegan dalam nuansa Soft Pastel Patisserie untuk pemesanan kue custom berbasis katalog.
colors:
    dusty-rosewood: '#8c4a55'
    blush-petal: '#f5e2e4'
    sage-mist: '#e4ede6'
    deep-sage: '#2e4738'
    cocoa-plum: '#4a2c31'
    cocoa-espresso: '#332022'
    taupe-cocoa: '#6b5356'
    cream-ivory: '#fbf6f0'
    milk-porcelain: '#fffdfb'
    oat-blush: '#f2e9e4'
    sidebar-cream: '#f5ebe4'
    rose-taupe-border: '#e3d4cf'
    berry-crimson: '#a12b38'
typography:
    display-lg:
        fontFamily: 'Cormorant Garamond, Georgia, serif'
        fontSize: '4rem'
        fontWeight: 600
        lineHeight: 1.06
        letterSpacing: '-0.02em'
    display:
        fontFamily: 'Cormorant Garamond, Georgia, serif'
        fontSize: '2.75rem'
        fontWeight: 600
        lineHeight: 1.06
        letterSpacing: '-0.02em'
    headline:
        fontFamily: 'Cormorant Garamond, Georgia, serif'
        fontSize: '2.125rem'
        fontWeight: 600
        lineHeight: 1.15
        letterSpacing: '-0.015em'
    title:
        fontFamily: 'Poppins, ui-sans-serif, system-ui, sans-serif'
        fontSize: '1.125rem'
        fontWeight: 600
        lineHeight: 1.35
        letterSpacing: '-0.015em'
    body:
        fontFamily: 'Poppins, ui-sans-serif, system-ui, sans-serif'
        fontSize: '0.875rem'
        fontWeight: 400
        lineHeight: 1.55
        letterSpacing: '0em'
    label:
        fontFamily: 'Poppins, ui-sans-serif, system-ui, sans-serif'
        fontSize: '0.75rem'
        fontWeight: 500
        lineHeight: 1.35
        letterSpacing: '0.01em'
rounded:
    sm: '8px'
    md: '10px'
    lg: '12px'
    xl: '16px'
spacing:
    xs: '4px'
    sm: '8px'
    md: '16px'
    lg: '24px'
    xl: '32px'
components:
    button-primary:
        backgroundColor: '{colors.dusty-rosewood}'
        textColor: '{colors.milk-porcelain}'
        typography: '{typography.body}'
        rounded: '{rounded.sm}'
        padding: '8px 16px'
        height: '36px'
    button-secondary:
        backgroundColor: '{colors.blush-petal}'
        textColor: '{colors.cocoa-plum}'
        typography: '{typography.body}'
        rounded: '{rounded.sm}'
        padding: '8px 16px'
        height: '36px'
    button-outline:
        backgroundColor: '{colors.milk-porcelain}'
        textColor: '{colors.cocoa-espresso}'
        typography: '{typography.body}'
        rounded: '{rounded.sm}'
        padding: '8px 16px'
        height: '36px'
    input-field:
        backgroundColor: 'transparent'
        textColor: '{colors.cocoa-espresso}'
        typography: '{typography.body}'
        rounded: '{rounded.sm}'
        padding: '4px 12px'
        height: '36px'
    card-surface:
        backgroundColor: '{colors.milk-porcelain}'
        textColor: '{colors.cocoa-espresso}'
        rounded: '{rounded.lg}'
        padding: '24px'
    badge-secondary:
        backgroundColor: '{colors.blush-petal}'
        textColor: '{colors.cocoa-plum}'
        typography: '{typography.label}'
        rounded: '{rounded.sm}'
        padding: '2px 8px'
---

# Design System: TBloom Cake

## Overview

**Creative North Star: "The Soft Pastel Patisserie"**

TBloom Cake memadukan kelembutan patisserie modern yang ringan (_airy_) dengan ketertiban aplikasi pemesanan kue berbasis katalog. Pada mode terang, kanvas utama menggunakan **Cream Ivory** (`cream-ivory`) yang terasa lapang dan bersih, sementara kartu konten dan popover menggunakan **Milk Porcelain** (`milk-porcelain`) sehingga foto kue custom menjadi pusat perhatian tanpa terasa berat.

Sentuhan aksen **Dusty Rosewood** (`dusty-rosewood`), **Blush Petal** (`blush-petal`), dan **Sage Mist** (`sage-mist`) menghadirkan karakter manis yang dewasa dan terpercaya—mulai dari penjelajahan katalog hingga pengisian Stepper 3 Tahap serta operasional harian di dashboard Admin dan Owner.

**Key Characteristics:**

- Kanvas mode terang **Cream Ivory** dengan kartu **Milk Porcelain**, serta mode gelap plum-cocoa hangat (`#1f1517`) dengan kartu `#2a1d20`.
- Perpaduan tipografi editorial **Cormorant Garamond** untuk Display & Heading halaman/seksi dengan **Poppins** yang bersih untuk seluruh body, kontrol, dan angka harga.
- Wordmark logo `tbloom CAKE` (`public/favicon.PNG`) tampil mandiri tanpa teks tambahan di sampingnya, serta di-invert putih (`dark:brightness-0 dark:invert`) di mode gelap.
- Permukaan flat-by-default dengan pemisahan tonal pastel hangat dan batas `1px` yang lolos kontras WCAG AA.

## Colors

Palet warna TBloom Cake bergerak dari kanvas krem terang ke aksen dusty rosewood, blush pastel, dan sage pistachio lembut, dengan seluruh pasangan teks dan kontrol memenuhi kontras aksesibilitas WCAG AA.

### Primary

- **Dusty Rosewood** (`dusty-rosewood`): Warna aksi utama untuk tombol konfirmasi, CTA pemesanan, indikator aktif, serta highlight seleksi teks. Dipakai hemat agar hierarki aksi tetap jelas.

### Secondary

- **Blush Petal** (`blush-petal`): Permukaan sekunder pastel untuk tombol sekunder, badge status lembut, dan sorotan menu aktif.
- **Cocoa Plum** (`cocoa-plum`): Warna teks di atas `blush-petal` agar keterbacaan tetap tinggi.
- **Sage Mist & Deep Sage** (`sage-mist` / `deep-sage`): Aksen pendukung bernuansa pistachio lembut untuk sorotan hover, status ketersediaan positif, dan variasi visual ringan.

### Neutral

- **Cocoa Espresso** (`cocoa-espresso`): Warna tinta utama (`--foreground`) pada mode terang untuk judul dan isi teks.
- **Cream Ivory** (`cream-ivory`): Warna kanvas utama (`--background`) pada mode terang agar halaman terasa ringan dan lapang.
- **Milk Porcelain** (`milk-porcelain`): Permukaan kartu (`--card`) dan popover (`--popover`) pada mode terang.
- **Sidebar Cream & Oat Blush** (`sidebar-cream`, `oat-blush`): Latar sidebar (`--sidebar`) dan area muted (`--muted`) pada mode terang.
- **Taupe Cocoa & Rose Taupe Border** (`taupe-cocoa`, `rose-taupe-border`): Teks sekunder (`--muted-foreground`), garis batas panel (`--border`), dan batas input (`--input`).
- **Berry Crimson** (`berry-crimson`): Status error validasi, peringatan penghapusan akun, dan indikator kapasitas penuh.

### Named Rules

**The Canvas Restraint Rule.** Aksen Dusty Rosewood hanya digunakan pada maksimal satu aksi utama per grup tampilan; foto produk kue dan kejelasan informasi harga tetap menjadi fokus utama di atas kanvas Cream Ivory.

**The Warm Pastel Neutral Rule.** Jangan gunakan abu-abu dingin murni (`#6b7280` atau `#f3f4f6`) atau kelas warna generik (`red-*`, `gray-*`) untuk teks sekunder, peringatan, atau pemisah; gunakan token semantik bertemperatur cokelat-rose (`--muted-foreground`, `--border`, `--destructive`).

## Typography

**Display Font:** Cormorant Garamond (dengan fallback `Georgia, 'Times New Roman', serif`)
**Body Font:** Poppins (dengan fallback `ui-sans-serif, system-ui, sans-serif`)

**Character:** Serif editorial `Cormorant Garamond` memberi keanggunan patisserie pada judul hero, judul halaman, dan judul seksi, sementara `Poppins` (self-hosted dari `resources/fonts/Poppins/`) menjaga keterbacaan UI, formulir Stepper, tabel pesanan, dan angka harga Rupiah (`tabular-nums`) tetap presisi.

### Hierarchy

- **Display** (600, `2.75rem` mobile / `4rem` desktop, line-height `1.06`, tracking `-0.02em`, Cormorant Garamond): Judul utama landing page dan hero katalog.
- **Headline** (600, `2.125rem` page title / `2rem` section title, line-height `1.15–1.16`, tracking `-0.015em`, Cormorant Garamond): Judul halaman autentikasi, detail kue, judul seksi, dan ringkasan dashboard.
- **Title** (600, `1.125rem`, line-height `1.35`, tracking `-0.015em`, Poppins): Judul kartu produk, nama tahapan Stepper, dan judul panel pengaturan.
- **Body** (400, `0.875rem`, line-height `1.55`, panjang baris optimal 65–75ch, Poppins): Deskripsi kue, teks bantuan form, dan isi tabel pesanan.
- **Label** (500, `0.75rem`, line-height `1.35`, tracking `0.01em`, Poppins): Label input, badge status pesanan, dan metadata tanggal/slot jam.

### Named Rules

**The Editorial Pair Rule.** Gunakan **Cormorant Garamond** hanya untuk `.type-display`, `.type-page-title`, dan `.type-section-title`; seluruh elemen body, tombol, input, badge, tabel, dan angka harga tetap menggunakan **Poppins**.

## Layout

Aplikasi menggunakan dua pola layout utama: kanvas terpusat untuk alur autentikasi dan halaman publik/katalog (`max-w-4xl` hingga `max-w-7xl` dengan padding responsif `16px` mobile dan `24px–32px` desktop), serta layout sidebar kolapsibel (`16rem` lebar desktop, `3rem` mode ikon, `18rem` sheet mobile) untuk area terautentikasi dan dashboard. Ritme jarak mengikuti skala `4px / 8px / 16px / 24px / 32px` dengan jarak vertikal antar-seksi minimal `24px`.

## Elevation & Depth

Sistem ini **flat-by-default**: kartu, panel sidebar, dan kontrol beristirahat di atas pemisahan tonal (`cream-ivory` vs `milk-porcelain` pada mode terang; `#1f1517` vs `#2a1d20` pada mode gelap) dan garis batas tipis (`1px`). Bayangan tipis (`shadow-xs` / `shadow-sm`) hanya muncul sebagai penguat halus pada kartu konten dan tombol beraksi, serta saat elemen mendapat fokus atau hover.

### Shadow Vocabulary

- **Control Subtle** (`box-shadow: 0 1px 2px 0 rgba(51, 32, 34, 0.06)`): Kedalaman minimal pada tombol dan input agar terasa tactile.
- **Card Ambient** (`box-shadow: 0 2px 6px -1px rgba(51, 32, 34, 0.08), 0 1px 3px -1px rgba(51, 32, 34, 0.06)`): Bayangan lembut ber-tint cokelat hangat pada kartu produk, kartu ringkasan pesanan, dan panel pengaturan.
- **Card Hover** (`box-shadow: 0 8px 20px -4px rgba(51, 32, 34, 0.12), 0 3px 8px -2px rgba(51, 32, 34, 0.07)`): Kedalaman tambahan saat kartu katalog interaktif diarahkan kursor.
- **Focus Ring** (`box-shadow: 0 0 0 3px rgba(140, 74, 85, 0.28)`): Cincin fokus keyboard yang jelas dan ramah aksesibilitas.

### Named Rules

**The Flat-By-Default Rule.** Permukaan tidak boleh menggunakan bayangan berat atau efek kaca buram dekoratif; kedalaman dibangun lewat perbedaan warna permukaan pastel hangat dan border `1px`.

## Shapes

Radius dasar sistem (`--radius`) adalah `12px` (`0.75rem`):

- **Kontrol kecil (tombol, input, badge):** Sudut membulat lembut (`8px` / `rounded-md`) agar nyaman ditekan namun tetap presisi.
- **Kartu & kontainer:** Sudut lembut lebih besar (`12px` / `rounded-xl`) dengan internal padding `24px` (`px-6 py-6`).
- **Tombol pill / indikator stepper:** Radius penuh (`9999px`) hanya untuk indikator langkah bulat atau tag kecil.

## Components

Komponen terasa lembut, tactile, dan konsisten dengan sudut `8px–12px` serta batas interaksi yang tegas.

### Brand Logo

- **Asset & Proporsi:** Menggunakan wordmark `public/favicon.PNG` dengan `object-contain` dan tinggi proporsional (`h-10 w-auto` di sidebar, `h-8 w-auto` di drawer header, `h-12 w-auto` di halaman autentikasi) tanpa teks duplikat di samping logo.
- **Dark Mode:** Menerapkan `dark:brightness-0 dark:invert` pada `AppLogoIcon` agar wordmark tampil putih bersih di atas latar gelap.

### Buttons

- **Shape:** Sudut membulat lembut (`8px`), tinggi standar `36px` (`h-9`), padding horizontal `16px` (`px-4 py-2`).
- **Primary:** Latar `dusty-rosewood` dengan teks `milk-porcelain`; saat hover meredup halus menjadi `90%` opasitas dan fokus menampilkan ring `dusty-rosewood`.
- **Secondary / Outline / Ghost:** Secondary menggunakan latar `blush-petal` dan teks `cocoa-plum`; Outline menggunakan border `input` di atas `milk-porcelain` dengan hover ke `sage-mist`; Ghost transparan dengan hover ke `sage-mist`.

### Chips & Badges

- **Style:** Sudut `8px` (`rounded-md`), padding padat (`2px 8px`), tipografi `12px` medium (`font-medium`).
- **State:** Default memakai `dusty-rosewood`/`milk-porcelain`, Secondary memakai `blush-petal`/`cocoa-plum`, Outline menampilkan teks `cocoa-espresso` dengan border `1px`.

### Cards / Containers

- **Corner Style:** `12px` (`rounded-xl`).
- **Background:** `milk-porcelain` di mode terang, `#2a1d20` di mode gelap.
- **Shadow Strategy:** `Card Ambient` ringan disertai border `1px` `rose-taupe-border`.
- **Internal Padding:** `24px` (`py-6`, `px-6`) dengan jarak antar blok konten `24px` (`gap-6`).

### Inputs / Fields

- **Style:** Tinggi `36px` (`h-9`), sudut `8px` (`rounded-md`), border `1px` `input`, padding `4px 12px`, placeholder menggunakan `taupe-cocoa`.
- **Focus:** Border berpindah ke `dusty-rosewood` dengan cincin fokus `3px` semi-transparan.
- **Error / Disabled:** Border berubah menjadi `berry-crimson` (`aria-invalid`) dengan ring merah tipis; disabled menggunakan `50%` opasitas.

### Navigation

- **Sidebar & Header:** Menggunakan latar `sidebar` (`#f5ebe4` terang, `#181012` gelap) dengan item aktif disorot `blush-petal` (terang) atau `#3b2a2e` (gelap) dan teks tetap berketegasan tinggi. Pada viewport `< 768px`, sidebar berubah menjadi drawer/sheet `18rem`.

## Do's and Don'ts

### Do:

- **Do** gunakan **Cormorant Garamond** untuk Display dan Heading halaman/seksi (`.type-display`, `.type-page-title`, `.type-section-title`), serta **Poppins** untuk seluruh body, tombol, input, kartu, dan angka harga.
- **Do** jaga kontras teks minimal `4.5:1` (`cocoa-espresso` atau `taupe-cocoa` di atas `cream-ivory`/`milk-porcelain`, `cocoa-plum` di atas `blush-petal`, dan `#f7ece9` di atas `#1f1517`/`#2a1d20`).
- **Do** tampilkan wordmark `tbloom CAKE` (`AppLogoIcon`) dengan rasio aspek asli (`w-auto`) dan tanpa teks duplikat di sampingnya.
- **Do** pertahankan sudut membulat `8px` untuk tombol/input dan `12px` untuk kartu agar konsisten dan tactile.
- **Do** gunakan bahasa Indonesia yang jelas dan singkat pada label tombol aksi serta pesan error validasi.

### Don't:

- **Don't** menggunakan **Cormorant Garamond** pada body teks panjang, input form, tombol aksi, atau angka harga tabel.
- **Don't** menggunakan warna abu-abu dingin netral (`gray-*` / `slate-*`), kelas warna generik (`red-*`), atau gradasi teks dekoratif pada heading.
- **Don't** memaksa logo wordmark horizontal ke dalam kotak `1:1` (`size-9` / `size-8`) atau menambahkan teks `tbloom` di sampingnya.
- **Don't** menumpuk kartu bersarang (_nested cards_) atau memakai bayangan keras (_hard offset shadow_).
