# Analisis Kesenjangan Implementasi My-SUKA terhadap Kontrak SSO v1.1.0

*   **Penulis:** Tim Audit Teknik My-SUKA
*   **Status:** Draft
*   **Tanggal:** 2026-12-02

--------------------------------------------------------------------------------

## Overview

Dokumen ini memetakan kesenjangan antara kode sumber repositori **My-SUKA** saat ini dengan spesifikasi **Kontrak SSO Final v1.1.0** (tanggal 2 Desember 2026, domain kanonis `https://mysuka.web.id`), serta menetapkan rencana implementasi lengkap untuk menutup seluruh kesenjangan tersebut.

Ekosistem My-SUKA terdiri atas **Central Identity Provider (IdP)** dan enam layanan independen (**microapp** / **Relying Party**):
1. **SISKA** (`siska`, base path `/siska`) — layanan pengaduan dan perlindungan kekerasan seksual yang memiliki alur pengguna terautentikasi SSO dan alur pengguna anonim mandiri.
2. **CampusFix** (`campusfix`, base path `/campusfix`) — layanan pelaporan dan tindak lanjut kerusakan fasilitas kampus.
3. **SukaKetemu** (`sukaketemu`, base path `/sukaketemu`) — layanan pelaporan dan klaim barang hilang atau ditemukan.
4. **TERAS-SC** (`terassc`, base path `/terassc`) — layanan administrasi dan operasional Student Center.
5. **Box Archive** (`archive`, base path `/archive`) — layanan materi perkuliahan dan arsip akademik.
6. **PaaS** (`paas`, base path `/paas`) — layanan manajemen praktikum dan lingkungan kontainer terisolasi.

Di dalam repositori ini terdapat enam subsistem utama:
*   **`portal-web`** ([src/](src/)): Aplikasi Next.js 15 App Router yang melayani halaman publik (`/`), halaman masuk (`/login`), dan beranda terautentikasi (`/dashboard`).
*   **`portal-api`** ([portal-api/](portal-api/)): Layanan FastAPI Python 3.12 yang menerbitkan sesi pusat, menjalankan protokol SSO (`/api/sso/*`), mempublikasikan kunci publik (`/.well-known/jwks.json`), dan mengagregasi ringkasan widget layanan.
*   **`identity-server`** ([identity-server/](identity-server/)): Layanan direktori identitas internal berbasis FastAPI dan PostgreSQL 17 yang menyimpan tabel `users` sebagai sumber kebenaran akun utama.
*   **`redis`** ([infra/docker-compose.yml](infra/docker-compose.yml)): Penyimpanan memori untuk daftar izin sesi aktif (*session allowlist*), kode otorisasi sekali pakai, dan pembatas laju permintaan (*rate limiter*).
*   **`caddy`** ([infra/Caddyfile](infra/Caddyfile), [infra/Caddyfile.lan](infra/Caddyfile.lan)): Proksi tepi (*reverse proxy*) yang menangani TLS, perutean path/subdomain, pembersihan cookie portal ke upstream, dan penyamaran log akses.
*   **`navbar` & `microapp-kit`** ([navbar/](navbar/), [microapp-kit/](microapp-kit/)): Komponen web `<superapp-navbar>` dan pustaka referensi Node.js/Python beserta penguji kesesuaian (*conformance checker*) bagi keenam microapp.

## The Problem

Kode sumber My-SUKA saat ini dibangun di atas asumsi **Kontrak v1.0** dan draf transisi awal ([docs/KONTRAK-v1.1-USULAN.md](docs/KONTRAK-v1.1-USULAN.md)). Audit kode terhadap **Kontrak SSO Final v1.1.0** menemukan sepuluh kelompok ketidaksesuaian yang menghalangi kesesuaian protokol dan memutus alur autentikasi maupun navigasi:

1.  **Ketidaksesuaian `sub` dan Klaim Handoff JWT (§ 1, § 3.1, § 6.2, § 6.3)**: `portal-api` membungkus ID pengguna dengan HMAC-SHA256 menjadi `usr_<hex>` (dan ID berbeda khusus `siska`), memberi nilai `typ="handoff"`, memakai kunci `svc` serta objek `user.primary_role` tanpa field `status` maupun `photo_url`. Kontrak v1.1.0 mewajibkan `sub` berupa UUID `users.id` My-SUKA yang stabil di semua layanan, `typ="mysuka_sso"`, klaim `service_id`, serta objek `profile` lengkap berisi `status="active"`.
2.  **Ketiadaan Parameter `state`, `redirect_uri`, dan Kewajiban PKCE S256 (§ 5.1–§ 5.6, § 12)**: Endpoint `GET /api/sso/launch` tidak menerima, memvalidasi, maupun mengembalikan parameter `state`, membuang parameter PKCE saat pengguna diarahkan ke `/login` terlebih dahulu, dan menjadikan PKCE opsional secara bawaan. Endpoint `POST /api/sso/exchange` tidak memvalidasi `grant_type="authorization_code"` maupun pencocokan persis `redirect_uri`, serta mengembalikan kunci JSON `token` alih-alih `access_token`.
3.  **Ketidaksesuaian Format Error OAuth dan Pemeriksaan Status Akun Real-Time (§ 5.3, § 12, § 13)**: Respons gagal pada `/api/sso/exchange` tidak menyertakan `error_description`, validasi skema FastAPI mengembalikan HTTP `422` alih-alih `400 invalid_request`, dan `/api/sso/launch` tidak memeriksa ulang status akun di `identity-server` ketika pengguna telah memegang cookie sesi portal berumur hingga 8 jam.
4.  **Model Navigasi Microapp yang Masih Melakukan Global Logout (§ 1A, § 8.2, § 9.1–§ 9.3)**: Komponen `<superapp-navbar>` merender tombol **Keluar** di dalam microapp yang memanggil `POST /api/sso/logout` dan mengakhiri sesi pusat. Kontrak v1.1.0 melarang perilaku ini untuk sesi SSO (`auth_source=mysuka`) dan mewajibkan tombol navigasi **Kembali ke My-SUKA** menuju `https://mysuka.web.id/dashboard` tanpa mencabut sesi pusat maupun sesi lokal, sedangkan akun operasional lokal (`auth_source=local`) tetap memakai logout lokal layanan. Selain itu, layanan keenam (`terassc`) belum terdaftar pada `<superapp-navbar>`.
5.  **Ketiadaan Sinkronisasi Idle Timeout Lintas Microapp dan Cacat Perpanjangan Sesi oleh Polling (§ 9.5–§ 9.7)**: Fungsi verifikasi sesi di `portal-api` memperpanjang *idle timer* pada setiap pembacaan cookie sesi (termasuk pemeriksaan status internal `/api/sso/session` dan pengambilan widget), sehingga polling otomatis dapat menahan sesi tetap hidup. Selain itu, belum ada endpoint server-ke-server bagi microapp untuk memeriksa keaktifan sesi pusat setiap 1–5 menit tanpa memperpanjang waktu diam, maupun endpoint terautentikasi untuk melaporkan aktivitas manusia dari microapp dan memicu peringatan 2 menit sebelum kedaluwarsa.
6.  **Ketidaksesuaian Skema Back-Channel Logout dan Ketahanan Pengiriman (§ 9.3, § 9.4)**: Token logout saat ini tidak memuat klaim `typ="mysuka_backchannel_logout"`, mengirim `sub` berupa `usr_<hex>` alih-alih UUID `users.id`, dikirim tanpa mekanisme percobaan ulang (*retry*) saat gagal sementara, tidak mencatat layanan mana saja yang pernah dibuka pada sesi tersebut, dan tidak dipicu saat sesi pusat kedaluwarsa karena *idle timeout*.
7.  **Ketidaksesuaian Skema Database Direktori Identitas (§ 3.1)**: Tabel `users` pada `identity-server` menetapkan `nim_nip VARCHAR(30) NOT NULL`, padahal Kontrak § 3.1 menetapkan `nim_nip` dapat bernilai kosong (`NULL`) sesuai jenis akun, serta menyimpan `status` dalam huruf besar (`ACTIVE`/`INACTIVE`/`SUSPENDED`) sedangkan klaim kontrak menggunakan huruf kecil (`active`/`inactive`). Kontainer `identity-server` juga belum menjalankan migrasi SQL secara otomatis saat *startup*.
8.  **Cacat Perutean Produksi pada Endpoint Login Password dan Bypass Autentikasi Mode Pengembangan (§ 1A)**: Di [infra/Caddyfile](infra/Caddyfile), aturan `@api path /api/*` mengarahkan `POST /api/auth/password` langsung ke `portal-api:8000` (yang hanya menyediakan `/api/sso/password`), menghasilkan HTTP `404` di lingkungan VPS produksi. Di sisi `portal-web`, [src/lib/portal-user.ts](src/lib/portal-user.ts) memberikan pengguna tiruan `DEV_DEBUG_USER` saat `NODE_ENV !== "production"` meskipun pengguna tidak memiliki sesi aktif, melanggar aturan akses `/dashboard`.
9.  **Ketidaksesuaian Registry Layanan dan Validasi Keunikan Rahasia Klien (§ 4, § 12, § 14)**: Nama layanan pada registry belum selaras (`TERAS SC`, `Archive`, `PaaS Praktikum` vs `TERAS-SC`, `Box Archive`, `PaaS`), `portal-api` belum memvalidasi bahwa keenam `SSO_CLIENT_SECRET_<ID>` memiliki nilai yang saling berbeda saat *startup*, dan batas maksimum TTL konfigurasi masih mengizinkan kode otorisasi 60 detik (wajib maksimal 30 detik) serta handoff JWT 120 detik (wajib maksimal 60 detik).
10. **Ketidaksesuaian Pustaka `microapp-kit`, Penguji Konformans, dan Dokumentasi (§ 6.3, § 7, § 8, § 15.2)**: Pustaka Node.js dan Python di `microapp-kit/` masih memvalidasi klaim v1.0 (`typ="handoff"`, `svc`, `data.token`), belum memeriksa UUID `sub` dan `profile.status === "active"`, belum menyertakan `auth_source` di sesi server, mengarahkan pasca-login ke `/<service>/` alih-alih `/<service>/dashboard`, dan belum menyediakan klien pemeriksaan sesi pusat serta pelaporan aktivitas.

## Goals

*   Menyelaraskan protokol `GET /api/sso/launch`, `POST /api/sso/exchange`, `GET /.well-known/jwks.json`, dan `POST /api/sso/logout` pada `portal-api` agar memenuhi 100% skema request, response, TTL maksimum (kode 30 detik, handoff JWT 60 detik), PKCE S256 wajib, validasi `state` dan `redirect_uri` exact-match, serta kontrak error JSON pada Kontrak v1.1.0.
*   Mengubah penerbitan Handoff JWT dan Back-Channel Logout JWT agar menggunakan `sub` berupa UUID `users.id` My-SUKA, `typ="mysuka_sso"` / `typ="mysuka_backchannel_logout"`, `service_id`, dan objek `profile` sesuai Kontrak § 6.2 dan § 9.4.
*   Menyesuaikan skema PostgreSQL dan API internal `identity-server` untuk mengizinkan `nim_nip` bernilai `NULL`, menormalisasi nilai `status` menjadi huruf kecil (`active`, `inactive`, `suspended`), dan menyediakan pemeriksaan status akun berdasarkan UUID pengguna saat *launch* maupun *exchange*.
*   Menyediakan mekanisme *idle timeout* terpusat (30 menit), masa hidup sesi mutlak (8 jam), peringatan 2 menit sebelum berakhir, validasi sesi pusat non-sliding untuk microapp (interval 1–5 menit), dan pelaporan aktivitas bermakna server-ke-server dari microapp ke `portal-api`.
*   Memperbarui `<superapp-navbar>`, `portal-web`, `Caddyfile`, dan `microapp-kit` (Python, Node.js, dan `check-service.mjs`) agar mendukung 6 layanan lengkap, perilaku tombol **Kembali ke My-SUKA** (`auth_source=mysuka`) vs **Logout** lokal (`auth_source=local`), redirect default `/<service>/dashboard`, dan perutean produksi tanpa galat.

## Non-Goals

*   Mengubah kode sumber internal di repositori keenam microapp eksternal (`SISKA`, `CampusFix`, `SukaKetemu`, `TERAS-SC`, `Box Archive`, `PaaS`) yang berada di luar repositori `My-SUKA` ini; repositori ini menyediakan IdP, gateway, komponen navigasi, dokumentasi migrasi SQL (Pola A `users` dan Pola B `service_users`), dan `microapp-kit` yang siap diadopsi tim microapp.
*   Membangun antarmuka pengguna alur pengaduan anonim internal milik SISKA (dikelola mandiri oleh repositori SISKA sesuai Kontrak § 10).
*   Mengimplementasikan manajemen role operasional internal microapp (`PETUGAS`, `ADMIN`, `REVIEWER`, kuota kontainer PaaS) di dalam database My-SUKA (sesuai prinsip *Microapp owns authorization* pada Kontrak § 1 dan § 15.1).
*   Mengganti penyedia login hulu Google OAuth atau Argon2id password pada `identity-server` dengan IdP pihak ketiga seperti Keycloak.

## Open Questions

Tidak ada pertanyaan desain terbuka; seluruh keputusan protokol, masa berlaku artefak, skema klaim, pemetaan database, serta perilaku navigasi dan sesi telah ditetapkan secara mengikat di Bagian 18 Kontrak SSO Final v1.1.0.

## Critical User Journeys (CUJs)

### CUJ 1: Login Pengguna Utama dari Portal dan Pembukaan Microapp Pertama

*   **Given**: Pengguna utama memiliki akun berstatus `active` di PostgreSQL `identity-server`, belum memiliki cookie sesi My-SUKA maupun sesi lokal di `campusfix`, dan membuka `https://mysuka.web.id/login`.
*   **When**: Pengguna memasukkan kredensial yang valid pada `/login`, diarahkan ke `/dashboard`, lalu memilih kartu layanan **CampusFix** (`/api/sso/launch?app=campusfix`).
*   **Then**:
    1. `portal-api` mendeteksi permintaan launch dari beranda portal belum membawa transaksi PKCE/`state` dari `campusfix`, lalu mengarahkan browser ke endpoint inisiasi SSO microapp (`/campusfix/sso-start`).
    2. Backend `campusfix` membuat `state`, `code_verifier`, dan `code_challenge` (S256), menyimpannya di cookie transaksi `HttpOnly`, lalu mengarahkan browser ke `GET /api/sso/launch?app=campusfix&state=<state>&code_challenge=<challenge>&code_challenge_method=S256&redirect_uri=https://mysuka.web.id/campusfix/sso-callback`.
    3. `portal-api` memverifikasi cookie sesi pusat aktif, memverifikasi status akun pengguna di `identity-server` adalah `active`, menyimpan transaksi kode sekali pakai (TTL 30 detik), dan mengarahkan browser ke `/campusfix/sso-callback?code=<code>&state=<state>`.
    4. Backend `campusfix` memvalidasi `state`, menukar `code` melalui `POST /api/sso/exchange`, memverifikasi Handoff JWT RS256 (`typ="mysuka_sso"`, `sub` UUID, `profile.status="active"`), menjalankan JIT provisioning berdasarkan `sub`, membuat sesi lokal dengan `auth_source="mysuka"`, dan mengarahkan pengguna ke `/campusfix/dashboard`.

### CUJ 2: Navigasi "Kembali ke My-SUKA" dan Perpindahan ke Layanan Kedua Tanpa Login Ulang

*   **Given**: Pengguna berada di `/campusfix/dashboard` dengan sesi lokal ber-`auth_source="mysuka"` dan sesi pusat My-SUKA masih aktif.
*   **When**: Pengguna menekan tombol **Kembali ke My-SUKA** pada dashboard/navbar layanan, lalu dari `/dashboard` memilih layanan **Box Archive**.
*   **Then**: Browser berpindah ke `https://mysuka.web.id/dashboard` tanpa memanggil endpoint logout global maupun lokal; sesi pusat My-SUKA dan sesi lokal `campusfix` tetap aktif; saat pengguna memilih Box Archive, alur Authorization Code + PKCE berjalan otomatis tanpa menampilkan halaman `/login`, dan pengguna mendarat di `/archive/dashboard`.

### CUJ 3: Global Logout dari Dashboard Portal

*   **Given**: Pengguna utama memiliki sesi pusat My-SUKA aktif serta sesi lokal SSO (`auth_source="mysuka"`) di `campusfix` dan `archive`.
*   **When**: Pengguna menekan tombol **Logout** pada menu profil di `https://mysuka.web.id/dashboard`.
*   **Then**: `portal-api` mencabut `sid` sesi pusat di penyimpanan server, mengirim JWT `typ="mysuka_backchannel_logout"` ke endpoint back-channel `campusfix` dan `archive` (dengan percobaan ulang terbatas jika gagal jaringan sementara), menghapus cookie sesi pusat, dan mengarahkan browser ke `/login`. Kedua microapp mencabut sesi lokal SSO terkait `sid`/`sub` secara idempoten tanpa menyentuh sesi akun lokal petugas (`auth_source="local"`).

### CUJ 4: Idle Timeout Terpusat Lintas Microapp dan Peringatan 2 Menit

*   **Given**: Pengguna masuk melalui SSO (`SESSION_IDLE_SECONDS=1800`, peringatan 120 detik sebelum berakhir).
*   **When**: Pengguna berinteraksi di `/sukaketemu/dashboard` pada menit ke-20, lalu membiarkan tab diam selama 28 menit berikutnya (meskipun ada polling latar belakang non-interaktif), hingga melewati menit ke-30 tanpa interaksi manusia.
*   **Then**: Interaksi bermakna pada menit ke-20 memperbarui waktu aktivitas pusat melalui `POST /api/sso/session/activity`; polling status tidak memperpanjang *idle timer*; 2 menit sebelum batas diam tercapai UI menampilkan peringatan bahwa sesi akan berakhir; ketika batas 30 menit terlampaui tanpa interaksi, `portal-api` mengakhiri sesi pusat, memicu pengiriman back-channel logout, dan pemeriksaan status oleh microapp menolak akses serta mengarahkan pengguna kembali ke `/login?error=idle`.

### CUJ 5: Logout Lokal Petugas/Admin (`auth_source=local`)

*   **Given**: Seorang petugas masuk ke microapp melalui mekanisme autentikasi lokal layanan sehingga sesi server microapp menyimpan `auth_source="local"`.
*   **When**: Petugas menekan tombol **Logout/Keluar** pada dashboard layanan tersebut.
*   **Then**: Microapp hanya mencabut sesi lokal miliknya dan menghapus cookie sesi layanan tersebut tanpa memanggil `/api/sso/logout` pada My-SUKA dan tanpa memengaruhi sesi My-SUKA di browser yang sama.

## Technical Plan (Architecture)

### Matriks Kesenjangan terhadap Kontrak SSO v1.1.0

| Bagian Kontrak | Ketentuan Kontrak v1.1.0 | Implementasi Saat Ini | Status |
|---|---|---|---|
| **§ 1A Route & Navigasi** | Portal `/`, `/login`, `/dashboard`; layanan `/<service>/dashboard`; sesi `mysuka` menampilkan **Kembali ke My-SUKA** ke `/dashboard` tanpa logout; sesi `local` menampilkan **Logout** lokal. | [src/lib/portal-user.ts](src/lib/portal-user.ts) melakukan bypass `DEV_DEBUG_USER` di non-produksi; [navbar/superapp-navbar.ts](navbar/superapp-navbar.ts) menampilkan tombol **Keluar** yang memanggil `/api/sso/logout` dan hanya memuat 5 layanan; [microapp-kit/python/example_fastapi.py](microapp-kit/python/example_fastapi.py) redirect ke `/<service>/`. | **Tidak Sesuai** |
| **§ 3.1 Direktori Pengguna** | `users.id` UUID stabil; `nim_nip` opsional (`NULL` diizinkan); `status` minimal `active` dan `inactive`; `is_dummy` boolean. | [identity-server/migrations/001_create_users.sql](identity-server/migrations/001_create_users.sql) mewajibkan `nim_nip NOT NULL` dan menyimpan `status` huruf besar (`ACTIVE`/`INACTIVE`/`SUSPENDED`). | **Tidak Sesuai** |
| **§ 4 & § 14 Registry Layanan** | 6 layanan (`siska`, `campusfix`, `sukaketemu`, `terassc`, `archive`, `paas`) dengan nama resmi, flag `enabled`, callback terdaftar, dan `client_secret` wajib berbeda antar-layanan. | [portal-api/app/services.py](portal-api/app/services.py) memakai nama lama, belum punya flag `enabled`, dan [portal-api/app/config.py](portal-api/app/config.py) belum menolak duplikasi `client_secret` antar-layanan. | **Parsial** |
| **§ 5 Launch, Callback & Exchange** | Wajib Authorization Code + PKCE (S256) + `state` + `redirect_uri` exact-match; kode maks 30 dtk; `POST /api/sso/exchange` menerima `grant_type`, `redirect_uri`, `code_verifier` wajib dan mengembalikan `access_token`. | [portal-api/app/routes_sso.py](portal-api/app/routes_sso.py) mengabaikan `state` dan `redirect_uri`, PKCE opsional, masih memiliki cabang `SSO_LEGACY_TOKEN_HANDOFF`, menghilangkan query PKCE saat redirect ke `/login`, dan mengembalikan kunci `token`. | **Tidak Sesuai** |
| **§ 6 Handoff JWT & JWKS** | RS256, maks 60 dtk, `sub` = UUID `users.id`, `typ="mysuka_sso"`, `service_id`, objek `profile` (`nim_nip`, `email`, `name`, `role`, `faculty`, `department`, `status="active"`, `photo_url`), toleransi skew 30 dtk. | [portal-api/app/tokens.py](portal-api/app/tokens.py) dan [portal-api/app/identity.py](portal-api/app/identity.py) memakai `sub="usr_<hmac>"`, `typ="handoff"`, `svc`, `user.primary_role` tanpa `status`, memangkas klaim `siska`, dan mengizinkan `handoff_ttl` hingga 120 dtk. | **Tidak Sesuai** |
| **§ 7 & § 8 Pemetaan & Sesi Lokal** | JIT provisioning berdasarkan UUID `sub` (Pola A `users` atau Pola B `service_users`), `auth_source` ditetapkan backend (`mysuka` vs `local`), cookie aman dengan `Path` sempit bila satu origin. | [docs/IDENTITAS-DAN-DATA-PENGGUNA.md](docs/IDENTITAS-DAN-DATA-PENGGUNA.md) merujuk `usr_...` tanpa `auth_source`; `microapp-kit` selalu memakai `__Host-session` (`Path=/`) dan belum menyimpan `auth_source`. | **Tidak Sesuai** |
| **§ 9 Logout & Idle Timeout** | Global logout dari `/dashboard`; back-channel JWT `typ="mysuka_backchannel_logout"` dengan retry; idle timeout 30 mnt, peringatan 2 mnt, batas mutlak 8 jam, sinkronisasi aktivitas bermakna, polling tidak memperpanjang sesi. | `decode_session` pada [portal-api/app/tokens.py](portal-api/app/tokens.py) selalu menggeser *idle timer* termasuk pada polling `/api/sso/session`; belum ada endpoint cek sesi/aktivitas lintas microapp, belum ada peringatan 2 mnt, dan back-channel belum punya klaim `typ` kontrak maupun retry. | **Tidak Sesuai** |
| **§ 12 & § 13 Keamanan & Error** | Pemeriksaan status akun aktif di IdP; error JSON `{"error", "error_description"}` dengan kode status 400/401/403/404/429/500; perutean HTTPS bersih tanpa kebocoran log. | `_oauth_error` tidak memuat `error_description`; FastAPI mengembalikan 422 untuk field hilang; [infra/Caddyfile](infra/Caddyfile) memutus `POST /api/auth/password` ke `portal-api` (404); [infra/Caddyfile.lan](infra/Caddyfile.lan) belum menyamarkan query sensitif di log. | **Tidak Sesuai** |

### Arsitektur Alur Target (Kontrak v1.1.0)

```text
+---------+               +------------------------+               +-------------------------+
| Browser |               | Microapp Backend (RP)  |               | My-SUKA Portal & IdP    |
+----+----+               +-----------+------------+               +------------+------------+
     |                                |                                         |
     | 1. Klik kartu di /dashboard    |                                         |
     |    GET /api/sso/launch?app=X   |                                         |
     |------------------------------->|---------------------------------------->|
     |                                | 2. Tanpa state/PKCE -> 302 /X/sso-start |
     |<-------------------------------|-----------------------------------------|
     | 3. GET /X/sso-start            |                                         |
     |------------------------------->| Buat state + PKCE S256 (HttpOnly cookie)|
     |<-------------------------------| 302 /api/sso/launch?app=X&state=...     |
     |                                |     &code_challenge=...&redirect_uri=... |
     | 4. GET /api/sso/launch (...)   |                                         |
     |------------------------------------------------------------------------->|
     |                                |               Cek sesi pusat + cek      |
     |                                |               status user='active' ke   |
     |                                |               identity-server (:8100)   |
     |<-------------------------------------------------------------------------|
     | 5. 302 /X/sso-callback?code=...&state=...                                |
     |------------------------------->| Validasi state sekali pakai             |
     |                                | 6. POST /api/sso/exchange               |
     |                                |    (grant_type, client_id/secret, code, |
     |                                |     redirect_uri, code_verifier)        |
     |                                |---------------------------------------->|
     |                                |<----------------------------------------|
     |                                | 7. {access_token (RS256, 60s), ...}     |
     |                                | Verifikasi JWKS, typ='mysuka_sso',      |
     |                                | sub UUID, profile.status='active', jti  |
     |                                | JIT map sub -> local user, buat sesi    |
     |                                | server (auth_source='mysuka')           |
     |<-------------------------------| 8. 303 /X/dashboard                     |
     |                                |                                         |
     | 9. Aksi bermakna pengguna      | POST /api/sso/session/activity (<=1/mnt)|
     |------------------------------->|---------------------------------------->| Geser idle (30m)
     |                                | POST /api/sso/session/check (1-5 mnt)   |
     |                                |---------------------------------------->| Cek tanpa geser idle
```

### Keputusan Desain Utama

1.  **Penghapusan `opaque_id` HMAC dan Penyeragaman `sub` ke UUID `users.id`**: Karena Kontrak v1.1.0 menetapkan `sub` wajib berupa UUID `users.id` dari direktori pusat untuk seluruh layanan (termasuk pengguna terautentikasi SISKA, sementara pelapor anonim SISKA tidak melewati SSO), fungsi `opaque_id`, `service_sid`, `IDENTITY_HMAC_SECRET`, dan `PRIVACY_SERVICES` dihapus dari jalur SSO. Untuk mode pengembangan lokal tanpa `identity-server`, `derive_user` membangkitkan UUID deterministik menggunakan `uuid.uuid5(uuid.NAMESPACE_DNS, email.lower())` agar format UUID tetap konsisten di pengujian lokal.
2.  **Inisiasi Transaksi PKCE pada Alur Portal-First (`/sso-start`)**: Saat pengguna mengklik kartu layanan di `/dashboard` (`GET /api/sso/launch?app=<id>` tanpa `state` dan `code_challenge`), `portal-api` memverifikasi sesi pusat terlebih dahulu (mengarahkan ke `/login` bila belum masuk), lalu mengalihkan browser (`302`) ke `{service_origin}/<id>/sso-start`. Endpoint `/sso-start` milik microapp memeriksa apakah pengguna sudah memiliki sesi lokal SSO yang masih aktif; jika sudah aktif, microapp langsung mengarahkan ke `/<id>/dashboard` (memenuhi Kontrak § 8.2), dan jika belum aktif, microapp membangkitkan `state` + PKCE `S256` sendiri lalu memanggil kembali `/api/sso/launch` lengkap dengan parameter wajib.
3.  **Pemisahan Pembacaan Sesi Non-Sliding vs Aktivitas Bermakna**: `decode_session(token, slide=False)` pada `portal-api` diubah agar secara bawaan **tidak** menggeser waktu diam (`session_alive`), sehingga `GET /api/sso/session`, `GET /api/widget/summary`, dan endpoint baru `POST /api/sso/session/check` bersifat bebas efek samping terhadap *idle timer*. Perpanjangan *idle timer* (`touch_session`) hanya dipanggil pada autentikasi awal, `GET /api/sso/launch` (navigasi eksplisit pengguna), `POST /api/sso/session/keepalive` (interaksi manusia di portal), dan `POST /api/sso/session/activity` (laporan interaksi bermakna terautentikasi dari backend microapp).
4.  **Penyimpanan Metadata Sesi Terstruktur di Memory/Redis**: Struktur nilai `sess:{sid}` di `store.py` diperluas dari sekadar angka `abs_exp` menjadi objek JSON `{"user_id": "<uuid>", "abs_exp": <float>, "idle_exp": <float>, "services": ["siska", ...]}`. Dengan menyimpan daftar `services` yang pernah menerbitkan token pada sesi tersebut, `portal-api` hanya mengirim *back-channel logout* ke layanan yang relevan (§ 9.3 butir 2), dapat melaporkan sisa waktu sebelum *idle timeout* untuk peringatan 2 menit (§ 9.5), dan dapat memicu *back-channel logout* saat mendeteksi sesi telah melewati `idle_exp` (§ 9.6).
5.  **Penghapusan Proxy Ganda Login Password di Next.js**: Saat ini `LoginCard.tsx` memanggil Next.js Route Handler `/api/auth/password` yang meneruskan payload ke `portal-api` `/api/sso/password`, menyebabkan kegagalan `404` di [infra/Caddyfile](infra/Caddyfile) karena Caddy mengarahkan seluruh `/api/*` ke `portal-api:8000`. Mengubah `LoginCard.tsx` agar memanggil `/api/sso/password` secara langsung menyatukan jalur dev (via rewrite `next.config.ts`), LAN (`Caddyfile.lan`), dan VPS produksi (`Caddyfile`) tanpa hop tambahan di server Node.js.

## Alternatives Considered

### Alternative A: Membangkitkan `state` dan PKCE di Sisi Portal saat Klik Kartu Layanan

*   **Pros**: Menghemat satu kali redirect HTTP `302` ke `/<service>/sso-start` ketika pengguna membuka microapp dari `/dashboard`.
*   **Cons**: Agar microapp dapat memverifikasi `state` dan mengirim `code_verifier` saat `POST /api/sso/exchange`, portal harus menanamkan `state` dan `code_verifier` ke browser yang dapat dibaca oleh microapp. Hal ini gagal total untuk microapp pada origin terpisah seperti `https://siska.mysuka.web.id` (karena cookie host-only tidak dapat dibagikan lintas origin tanpa melemahkan batas keamanan cookie `Domain=.mysuka.web.id`), serta melanggar langkah urutan login Kontrak § 5.1 butir 2–3 di mana microapp yang membuat dan mengikat transaksi ke browser.
*   **Reason for Rejection**: Ditolak karena merusak isolasi cookie *host-only* pada origin terpisah dan melanggar spesifikasi transaksi PKCE pada Kontrak § 5.1 dan § 5.4.

### Alternative B: Mempertahankan `opaque_id` (`usr_<hmac>`) untuk SISKA dan UUID untuk Layanan Lain

*   **Pros**: Database internal SISKA tidak menyimpan UUID yang sama dengan layanan lain jika database SISKA bocor.
*   **Cons**: Melanggar secara langsung Kontrak § 1 (*"`sub` adalah `users.id` My-SUKA"*), § 6.2, § 6.3 butir 6 (*"`sub` tidak kosong dan sesuai UUID identitas My-SUKA"*), dan § 10 yang telah memisahkan pengguna terautentikasi SISKA (menggunakan `sub` My-SUKA) dari pengguna anonim SISKA (tanpa akun My-SUKA dan tanpa SSO). Selain itu, ketergantungan pada `IDENTITY_HMAC_SECRET` membuat rotasi rahasia mustahil dilakukan tanpa memutus seluruh pemetaan akun.
*   **Reason for Rejection**: Ditolak karena bertentangan langsung dengan keputusan arsitektur mengikat pada Kontrak § 6.2, § 10, dan § 18 butir 4 serta 8.

### Alternative C: Menambahkan Aturan `@nextauth` di `infra/Caddyfile` untuk Mempertahankan `/api/auth/password`

*   **Pros**: Tidak perlu mengubah URL fetch pada `LoginCard.tsx`.
*   **Cons**: Mempertahankan dua endpoint identik (`/api/auth/password` di Next.js dan `/api/sso/password` di FastAPI) yang menduplikasi serialisasi body, meneruskan header `X-Forwarded-For` dua kali (berisiko mengacaukan pembacaan IP klien terakhir di `client_ip()` untuk *rate limiting*), dan menambah beban pemeliharaan aturan khusus di setiap berkas Caddyfile.
*   **Reason for Rejection**: Ditolak karena pemanggilan langsung `/api/sso/password` menghilangkan satu lapisan proxy tanpa fungsi tambahan dan menjaga akurasi `X-Forwarded-For` dari Caddy ke `portal-api`.

--------------------------------------------------------------------------------

## Non-Functional Requirements

*   **Keamanan & Privasi**:
    *   Seluruh *authorization code* dibangkitkan dengan CSPRNG 256-bit (`secrets.token_urlsafe(32)`), berumur maksimal 30 detik, dan dihapus secara atomik (`GETDEL` di Redis) pada percobaan penukaran pertama.
    *   Seluruh `SSO_CLIENT_SECRET_<ID>` wajib minimal 32 karakter dan diverifikasi unik antar-layanan saat `portal-api` mulai berjalan; perbandingan rahasia dilakukan secara waktu-konstan (`hmac.compare_digest`) terhadap semua kandidat kunci tanpa *short-circuit*.
    *   `auth_source` (`"mysuka"` vs `"local"`) wajib ditetapkan dan divalidasi di sesi backend microapp; atribut HTML pada `<superapp-navbar>` hanya mengendalikan label navigasi UI dan tidak pernah dijadikan dasar otorisasi server.
    *   Log akses Caddy (VPS maupun LAN) dan logger `uvicorn.access` wajib menyamarkan parameter query (`code`, `state`, `token`, `logout_token`, `code_challenge`) serta tidak mencatat header `Cookie`, `Set-Cookie`, atau `Authorization`.
*   **Kinerja & Beban Jaringan**:
    *   Pemeriksaan sesi pusat oleh microapp (`POST /api/sso/session/check`) dibatasi oleh cache lokal di `microapp-kit` dengan TTL bawaan 60 detik (dapat dikonfigurasi 60–300 detik sesuai Kontrak § 9.5) kecuali dipaksa pada operasi sensitif.
    *   Pelaporan aktivitas bermakna dari microapp (`POST /api/sso/session/activity`) di-*throttle* per sesi di sisi backend microapp maksimal 1 kali setiap 60 detik sehingga klik beruntun pengguna tidak membanjiri `portal-api`.
    *   Pengiriman *back-channel logout* dijalankan di latar belakang secara paralel dengan timeout 2 detik per percobaan dan maksimal 3 percobaan (backoff eksponensial 0,5 dtk dan 1,5 dtk) agar respons HTTP `303` ke browser pengguna tidak tertahan.
*   **Rollout & Rollback**:
    *   Sesuai Kontrak § 17, perubahan diterapkan bertahap: (1) migrasi `identity-server` dan pembaruan `portal-api` + `portal-web` + `navbar`, (2) pembaruan `microapp-kit` dan uji pilot pada satu layanan berisiko rendah, (3) integrasi SISKA dengan verifikasi pemisahan alur anonim, (4) adopsi bertahap keempat layanan lainnya, dan (5) aktivasi penegakan penuh setelah seluruh layanan menyediakan endpoint back-channel logout.
    *   Karena perubahan `sub` dari `usr_<hmac>` ke UUID `users.id` dan `typ` dari `"handoff"` ke `"mysuka_sso"` memutus sesi lama, seluruh cookie sesi portal yang sedang aktif akan kedaluwarsa saat rilis dan pengguna cukup melakukan login ulang satu kali. Jika diperlukan *rollback* darurat pada `portal-api` dan `portal-web`, kembalikan citra kontainer rilis sebelumnya; migrasi kolom `nim_nip` menjadi `NULL`-able bersifat kompatibel mundur terhadap kode lama selama baris yang ada memiliki nilai `nim_nip` atau `COALESCE`.

--------------------------------------------------------------------------------

### Additional Resources

*   Dokumen arsitektur dan keamanan saat ini: [README.md](README.md), [docs/KEAMANAN.md](docs/KEAMANAN.md), [docs/KEAMANAN-MICROAPP.md](docs/KEAMANAN-MICROAPP.md), [docs/ADOPSI-MICROAPP.md](docs/ADOPSI-MICROAPP.md), [docs/IDENTITAS-DAN-DATA-PENGGUNA.md](docs/IDENTITAS-DAN-DATA-PENGGUNA.md), [docs/TERASSC-INTEGRATION.md](docs/TERASSC-INTEGRATION.md).
*   Draf usulan terdahulu yang digantikan oleh Kontrak v1.1.0: [docs/KONTRAK-v1.1-USULAN.md](docs/KONTRAK-v1.1-USULAN.md).

--------------------------------------------------------------------------------

## Detailed Implementation Plan

### Batas Cakupan Berkas (Target Scope & File Boundary)

Daftar lengkap berkas di repositori yang akan dibuat, diubah, atau dihapus:

| # | Path Berkas (Relatif Repositori) | Aksi | Subsistem |
|---:|---|---|---|
| 1 | `identity-server/migrations/003_align_users_contract_v1_1.sql` | Create | Identity Directory DB |
| 2 | [identity-server/app/models.py](identity-server/app/models.py) | Modify | Identity Directory API |
| 3 | [identity-server/app/schemas.py](identity-server/app/schemas.py) | Modify | Identity Directory API |
| 4 | [identity-server/app/main.py](identity-server/app/main.py) | Modify | Identity Directory API |
| 5 | [identity-server/scripts/seed_users.py](identity-server/scripts/seed_users.py) | Modify | Identity Directory Seed |
| 6 | [identity-server/Dockerfile](identity-server/Dockerfile) | Modify | Identity Directory Container |
| 7 | [portal-api/app/services.py](portal-api/app/services.py) | Modify | Portal API (Registry) |
| 8 | [portal-api/app/config.py](portal-api/app/config.py) | Modify | Portal API (Config) |
| 9 | [portal-api/app/identity.py](portal-api/app/identity.py) | Modify | Portal API (Identity Claims) |
| 10 | [portal-api/app/identity_client.py](portal-api/app/identity_client.py) | Modify | Portal API (Directory Client) |
| 11 | [portal-api/app/store.py](portal-api/app/store.py) | Modify | Portal API (Session & Code Store) |
| 12 | [portal-api/app/tokens.py](portal-api/app/tokens.py) | Modify | Portal API (JWT & JWKS) |
| 13 | [portal-api/app/deps.py](portal-api/app/deps.py) | Modify | Portal API (Dependencies) |
| 14 | [portal-api/app/routes_sso.py](portal-api/app/routes_sso.py) | Modify | Portal API (SSO Endpoints) |
| 15 | [portal-api/app/main.py](portal-api/app/main.py) | Modify | Portal API (Error Handlers & App) |
| 16 | [portal-api/app/widgets.py](portal-api/app/widgets.py) | Modify | Portal API (Widget Token) |
| 17 | [src/constants/services.ts](src/constants/services.ts) | Modify | Portal Web (Registry) |
| 18 | [src/lib/portal-user.ts](src/lib/portal-user.ts) | Modify | Portal Web (Session Guard) |
| 19 | [src/lib/sso/verify.ts](src/lib/sso/verify.ts) | Modify | Portal Web (JWT Verifier) |
| 20 | [src/lib/sso/session.ts](src/lib/sso/session.ts) | Modify | Portal Web (Session Check) |
| 21 | [src/components/features/auth/LoginCard.tsx](src/components/features/auth/LoginCard.tsx) | Modify | Portal Web (Login UI) |
| 22 | `src/components/features/dashboard/SessionIdleMonitor.tsx` | Create | Portal Web (Idle Warning UI) |
| 23 | [src/app/(portal)/dashboard/page.tsx](src/app/(portal)/dashboard/page.tsx) | Modify | Portal Web (Dashboard Page) |
| 24 | [src/app/api/auth/password/route.ts](src/app/api/auth/password/route.ts) | Delete | Portal Web (Redundant Proxy) |
| 25 | [src/hooks/useLoginForm.ts](src/hooks/useLoginForm.ts) | Delete | Portal Web (Unused Bypass Hook) |
| 26 | [navbar/superapp-navbar.ts](navbar/superapp-navbar.ts) | Modify | Shared Navbar Web Component |
| 27 | `public/assets/superapp-navbar.js` | Modify | Generated Navbar Bundle |
| 28 | `public/assets/superapp-navbar.manifest.json` | Modify | Generated Navbar SRI Manifest |
| 29 | `public/assets/v/*` | Modify | Generated Versioned Navbar |
| 30 | [infra/Caddyfile](infra/Caddyfile) | Modify | Edge Reverse Proxy (VPS) |
| 31 | [infra/Caddyfile.lan](infra/Caddyfile.lan) | Modify | Edge Reverse Proxy (LAN) |
| 32 | [.env.example](.env.example) | Modify | Environment Configuration |
| 33 | [microapp-kit/python/mysuka_sso.py](microapp-kit/python/mysuka_sso.py) | Modify | Python Microapp SDK |
| 34 | [microapp-kit/python/example_fastapi.py](microapp-kit/python/example_fastapi.py) | Modify | Python Reference Microapp |
| 35 | [microapp-kit/node/mysuka-sso.mjs](microapp-kit/node/mysuka-sso.mjs) | Modify | Node.js Microapp SDK |
| 36 | [microapp-kit/conformance/check-service.mjs](microapp-kit/conformance/check-service.mjs) | Modify | Black-Box Conformance Checker |
| 37 | `docs/KONTRAK-SSO-v1.1.0.md` | Create | Canonical Contract Document |
| 38 | [docs/KONTRAK-v1.1-USULAN.md](docs/KONTRAK-v1.1-USULAN.md) | Delete | Superseded Draft Document |
| 39 | [docs/ADOPSI-MICROAPP.md](docs/ADOPSI-MICROAPP.md) | Modify | Microapp Adoption Guide |
| 40 | [docs/IDENTITAS-DAN-DATA-PENGGUNA.md](docs/IDENTITAS-DAN-DATA-PENGGUNA.md) | Modify | Identity & DB Mapping Guide |
| 41 | [docs/KEAMANAN.md](docs/KEAMANAN.md) | Modify | Portal Security Doc |
| 42 | [docs/KEAMANAN-MICROAPP.md](docs/KEAMANAN-MICROAPP.md) | Modify | Microapp Security Doc |
| 43 | [docs/TERASSC-INTEGRATION.md](docs/TERASSC-INTEGRATION.md) | Modify | TERAS-SC Integration Doc |
| 44 | [README.md](README.md) | Modify | Root Documentation |
| 45 | [portal-api/tests/conftest.py](portal-api/tests/conftest.py) | Modify | Python Test Infrastructure |
| 46 | [portal-api/tests/test_api.py](portal-api/tests/test_api.py) | Modify | Portal API Integration Tests |
| 47 | [portal-api/tests/test_exchange.py](portal-api/tests/test_exchange.py) | Modify | Exchange & Logout Tests |
| 48 | [portal-api/tests/test_hardening.py](portal-api/tests/test_hardening.py) | Modify | Session, Idle & Hardening Tests |
| 49 | [portal-api/tests/test_identity.py](portal-api/tests/test_identity.py) | Modify | Claims & Profile Mapping Tests |
| 50 | [portal-api/tests/test_identity_client.py](portal-api/tests/test_identity_client.py) | Modify | Directory Client Tests |
| 51 | [portal-api/tests/test_tokens.py](portal-api/tests/test_tokens.py) | Modify | JWT & JWKS Tests |
| 52 | [portal-api/tests/test_microapp_kit.py](portal-api/tests/test_microapp_kit.py) | Modify | Python SDK End-to-End Tests |
| 53 | [microapp-kit/node/test/kit.test.mjs](microapp-kit/node/test/kit.test.mjs) | Modify | Node SDK Unit Tests |
| 54 | [microapp-kit/conformance/test/check-service.test.mjs](microapp-kit/conformance/test/check-service.test.mjs) | Modify | Conformance Runner Tests |
| 55 | [tests/navbar.test.ts](tests/navbar.test.ts) | Modify | Navbar Component Tests |
| 56 | [tests/verify.test.ts](tests/verify.test.ts) | Modify | Portal Session Verify Tests |

---

### Fase 1: Direktori Identitas & Skema Database (`identity-server`)

Fase ini menyelaraskan tabel `users` PostgreSQL dan endpoint internal `identity-server` terhadap Kontrak § 3.1 dan § 5.3 tanpa memutus layanan lain.

#### 1. `identity-server/migrations/003_align_users_contract_v1_1.sql` (Create)

*   **Tipe / Cakupan**: Migrasi SQL PostgreSQL 17.
*   **Perubahan Spesifik**:
    ```sql
    ALTER TABLE users ALTER COLUMN nim_nip DROP NOT NULL;
    UPDATE users SET nim_nip = NULL WHERE nim_nip = '';
    ALTER TABLE users DROP CONSTRAINT IF EXISTS ck_users_status;
    UPDATE users SET status = LOWER(status);
    ALTER TABLE users ALTER COLUMN status SET DEFAULT 'active';
    ALTER TABLE users ADD CONSTRAINT ck_users_status CHECK (status IN ('active', 'inactive', 'suspended'));
    ```
    Constraint `UNIQUE` bawaan PostgreSQL pada `nim_nip` tetap dipertahankan karena PostgreSQL mengizinkan banyak baris bernilai `NULL` pada kolom `UNIQUE` sambil menolak duplikasi nilai non-`NULL`.

#### 2. [identity-server/app/models.py](identity-server/app/models.py) (Modify)

*   **Tipe / Cakupan**: Model SQLAlchemy `User`.
*   **Perubahan Spesifik**:
    *   Ubah `CheckConstraint` status pada `User.__table_args__` (baris 9) menjadi `CheckConstraint("status IN ('active','inactive','suspended')", name="ck_users_status")`.
    *   Ubah kolom `nim_nip` (baris 11) menjadi `nim_nip: Mapped[str | None] = mapped_column(String(30), unique=True, nullable=True)`.
    *   Ubah default kolom `status` (baris 17) menjadi `default="active"`.

#### 3. [identity-server/app/schemas.py](identity-server/app/schemas.py) (Modify)

*   **Tipe / Cakupan**: Skema Pydantic input/output direktori identitas.
*   **Perubahan Spesifik**:
    *   Pada `UserCreate`: ubah `nim_nip: str | None = Field(default=None, max_length=30)` dengan validator `@field_validator("nim_nip")` yang memangkas spasi, mengubah string kosong `""` menjadi `None`, dan memvalidasi pola `^[A-Za-z0-9._-]{3,30}$` bila tidak `None`.
    *   Pada `UserCreate.valid_status`: ubah normalisasi menjadi `v = v.strip().lower()`, validasi terhadap `{"active", "inactive", "suspended"}`, dan ubah default field `status: str = "active"`.
    *   Pada `UserOut`: ubah `nim_nip: str | None` dan tambahkan `is_dummy: bool` agar sesuai dengan atribut tabel Kontrak § 3.1.

#### 4. [identity-server/app/main.py](identity-server/app/main.py) (Modify)

*   **Tipe / Cakupan**: Endpoint internal FastAPI `identity-server`.
*   **Perubahan Spesifik**:
    *   `resolve_identity` (`POST /internal/v1/identity/resolve`, baris 24–31): ubah pemeriksaan status dari `u.status != "ACTIVE"` menjadi `u.status != "active"`.
    *   Tambahkan endpoint baru `GET /internal/v1/identity/users/{user_id}` dengan dependensi `Depends(require_lookup)`:
        *   Mencari `u = db.get(User, user_id)`.
        *   Jika `u is None`, lempar `HTTPException(404, "user_not_found")`.
        *   Jika `u.status != "active"`, lempar `HTTPException(403, "user_not_active")`.
        *   Kembalikan `{"success": True, "user": UserOut.model_validate(u).model_dump(mode="json")}`.
    *   `authenticate_identity` (`POST /internal/v1/identity/authenticate`, baris 37–52):
        *   Jika `"@" in payload.identifier`, filter hanya `User.email == payload.identifier`; jika tidak mengandung `"@"`, filter `(User.nim_nip.is_not(None)) & (User.nim_nip == payload.identifier)` agar nilai `NULL` tidak pernah dicocokkan secara keliru.
        *   Setelah verifikasi Argon2id berhasil, jika `user.status != "active"`, lempar `HTTPException(403, "user_not_active")` (bila password salah atau pengguna tidak ditemukan tetap `401 "invalid_credentials"`). Pemisahan ini hanya terjadi setelah bukti kepemilikan password sah sehingga tidak membuka enumerasi akun tanpa password, sekaligus memenuhi Kontrak § 13 (`403 access_denied` untuk akun nonaktif).
    *   `list_users` (`GET /internal/v1/users`, baris 55–61): ubah filter `status` menjadi `User.status == status.lower()`, dan pada pencarian `q` gunakan `User.nim_nip.ilike(like)` di dalam `or_` yang aman terhadap `NULL`.
    *   `update_user` (`PATCH /internal/v1/users/{user_id}`, baris 70–91): izinkan `nim_nip` bernilai `None` (atau string kosong yang dinormalisasi menjadi `None`) dan normalisasi `status` ke huruf kecil `{"active", "inactive", "suspended"}`.

#### 5. [identity-server/scripts/seed_users.py](identity-server/scripts/seed_users.py) & [identity-server/Dockerfile](identity-server/Dockerfile) (Modify)

*   **Tipe / Cakupan**: Skrip benih data pengembangan dan *entrypoint* kontainer.
*   **Perubahan Spesifik**:
    *   Pada `seed_users.py` baris 42: ubah nilai `status` menjadi `"inactive"`, `"suspended"`, dan `"active"`; tambahkan 2 akun staf dummy dengan `nim_nip=None` untuk menguji akun tanpa NIM/NIP.
    *   Pada `identity-server/Dockerfile` baris 11: ubah `CMD` menjadi `["sh", "-c", "python -m app.migrate && exec uvicorn app.main:app --host 0.0.0.0 --port 8100 --workers 1 --no-server-header"]` agar migrasi `001`–`003` selalu teraplikasi sebelum server menerima trafik.

---

### Fase 2: Protokol IdP, Klaim JWT, Kontrak Error & Sinkronisasi Sesi (`portal-api`)

Fase ini memperbarui inti Identity Provider pada `portal-api` agar patuh penuh pada Kontrak § 4, § 5, § 6, § 9, § 12, § 13, dan § 14.

#### 6. [portal-api/app/services.py](portal-api/app/services.py) (Modify)

*   **Tipe / Cakupan**: Registry layanan server-side.
*   **Perubahan Spesifik**:
    *   Perbarui dataclass `Service` menjadi memiliki field: `id: str`, `name: str`, `href: str`, `widget: bool`, `origin_env: str`, `enabled: bool = True`.
    *   Perbarui konstanta `SERVICES` agar nama resmi sesuai Kontrak § 4:
        *   `siska` -> `"SISKA"`, `/siska`, `widget=False`
        *   `campusfix` -> `"CampusFix"`, `/campusfix`, `widget=True`
        *   `sukaketemu` -> `"SukaKetemu"`, `/sukaketemu`, `widget=True`
        *   `terassc` -> `"TERAS-SC"`, `/terassc`, `widget=False`
        *   `archive` -> `"Box Archive"`, `/archive`, `widget=True`
        *   `paas` -> `"PaaS"`, `/paas`, `widget=True`
    *   Tambahkan fungsi `is_service_enabled(service_id: str) -> bool` yang membaca override opsional `SSO_SERVICE_ENABLED_<ID>` (`"0"` menonaktifkan layanan tanpa deploy ulang kode, default `"1"`), serta helper `callback_url_for(service: Service, s: Settings) -> str` dan `start_url_for(service: Service, s: Settings) -> str` yang menghitung `{public_origin(service.id) or s.base_url}{service.href}/sso-callback` dan `.../sso-start`.

#### 7. [portal-api/app/config.py](portal-api/app/config.py) (Modify)

*   **Tipe / Cakupan**: Konfigurasi environment dan validasi *startup*.
*   **Perubahan Spesifik**:
    *   Hapus field `identity_secret`, `privacy_services`, `legacy_token_handoff`, `require_pkce`, dan `pkce_services` dari dataclass `Settings` beserta fungsi `pkce_required()` karena PKCE S256 kini wajib mutlak untuk seluruh layanan dan pengiriman token di URL dilarang (Kontrak § 5 & § 12).
    *   Tambahkan field `session_warn_seconds: int` pada `Settings` dari `SESSION_WARN_SECONDS` (default `120`, yaitu 2 menit sesuai Kontrak § 9.5) dan `clock_skew_seconds: int` dari `SSO_CLOCK_SKEW_SECONDS` (default `30`, rentang `0..30` sesuai Kontrak § 6.3).
    *   Ketatkan batas maksimum pada `get_settings()`:
        *   `handoff_ttl = max(10, min(int(e.get("HANDOFF_TTL_SECONDS", 60)), 60))` (maksimal **60 detik**, Kontrak § 5.6).
        *   `code_ttl = max(5, min(int(e.get("SSO_CODE_TTL_SECONDS", 30)), 30))` (maksimal **30 detik**, Kontrak § 5.6).
        *   `session_ttl = int(e.get("SESSION_TTL_SECONDS", 8 * 3600))` (default **8 jam**, Kontrak § 9.5).
        *   `session_idle_ttl = max(60, int(e.get("SESSION_IDLE_SECONDS", 1800)))` (default **30 menit**, Kontrak § 9.5).
    *   Pada `validate_startup(s: Settings, service_ids: list[str])`:
        *   Kumpulkan semua nilai rahasia utama dan `_NEXT` dari keenam layanan; jika ada nilai rahasia yang dipakai oleh lebih dari satu `service_id`, lempar `RuntimeError("SSO_CLIENT_SECRET tidak boleh sama antar-layanan")` baik di pengembangan maupun produksi (Kontrak § 12 & § 18 butir 9).
        *   Di produksi, jika layanan berstatus `enabled` tetapi `client_secrets(sid)` kosong, catat peringatan dan blokir launch ke layanan tersebut (fail-closed).

#### 8. [portal-api/app/identity.py](portal-api/app/identity.py) & [portal-api/app/identity_client.py](portal-api/app/identity_client.py) (Modify)

*   **Tipe / Cakupan**: Model pengguna sesi dan pembentuk objek `profile` JWT.
*   **Perubahan Spesifik**:
    *   Pada `identity.py`:
        *   Hapus `_DEV_SECRET`, `identity_secret()`, `opaque_id()`, dan `service_sid()`.
        *   Perbarui dataclass `CampusUser`:
            ```python
            @dataclass(frozen=True)
            class CampusUser:
                id: str                 # UUID users.id dari My-SUKA Identity Directory
                email: str
                name: str
                role: str               # MAHASISWA | DOSEN | STAF | ADMIN
                nim_nip: str | None = None
                faculty: str = ""
                department: str = ""
                status: str = "active"
                photo_url: str | None = None
            ```
        *   Perbarui `session_user(cu: CampusUser) -> dict[str, Any]` agar mengembalikan:
            `{"id": str(uuid.UUID(cu.id)), "nim_nip": cu.nim_nip or "", "email": cu.email, "name": cu.name, "role": cu.role, "primary_role": cu.role, "faculty": cu.faculty, "department": cu.department, "status": cu.status.lower(), "photo_url": cu.photo_url}` (`primary_role` dipertahankan pada objek sesi internal portal agar komponen UI portal kompatibel, sedangkan klaim keluar menggunakan `profile.role`).
        *   Tambahkan fungsi `profile_claims(user: dict[str, Any]) -> dict[str, Any]` yang menghasilkan objek `profile` persis sesuai Kontrak § 6.2:
            ```python
            def profile_claims(user: dict[str, Any]) -> dict[str, Any]:
                return {
                    "nim_nip": user.get("nim_nip") or None,
                    "email": user["email"],
                    "name": user["name"],
                    "role": user.get("role") or user["primary_role"],
                    "faculty": user.get("faculty") or "",
                    "department": user.get("department") or "",
                    "status": user.get("status", "active"),
                    "photo_url": user.get("photo_url") or user.get("picture_url") or None,
                }
            ```
    *   Pada `identity_client.py`:
        *   Ekstrak helper `_map_directory_user(data: dict[str, Any]) -> dict[str, Any]` yang memvalidasi `uuid.UUID(str(data["id"]))`, memetakan `nim_nip=data.get("nim_nip")`, `status=str(data.get("status", "active")).lower()`, dan `photo_url` HTTPS `<= 2048` karakter ke `CampusUser`.
        *   Pada `authenticate_user`: tangani `response.status_code == 403` dengan melempar `UserNotActive` (terpisah dari `401 -> InvalidCredentials`).
        *   Tambahkan fungsi `get_user_by_id(s: Settings, client: httpx.AsyncClient, user_id: str) -> dict[str, Any]` yang memanggil `GET {s.identity_api_url}/internal/v1/identity/users/{user_id}` dengan header `Authorization: Bearer {s.identity_api_key}`, melempar `UserNotRegistered` pada `404`, `UserNotActive` pada `403`, dan `IdentityUnavailable` pada kesalahan lain.

#### 9. [portal-api/app/store.py](portal-api/app/store.py) (Modify)

*   **Tipe / Cakupan**: Penyimpanan sesi allowlist dan kode otorisasi di Memori/Redis.
*   **Perubahan Spesifik**:
    *   Ubah representasi sesi di `MemoryBackend` dan `RedisBackend` pada key `sess:{sid}` menjadi JSON:
        `{"user_id": str, "user": dict[str, Any], "abs_exp": float, "idle_exp": float, "services": list[str]}`.
    *   Perbarui tanda tangan fungsi publik di `store.py`:
        *   `start_session(sid: str, user: dict[str, Any], abs_exp: float) -> None`: mendaftarkan sesi baru dengan `idle_exp = now + session_idle_ttl` dan `services = []`.
        *   `get_session_state(sid: str, *, slide: bool = False) -> dict[str, Any] | None`: membaca sesi; jika tidak ditemukan, kembalikan `None`. Jika `now >= abs_exp` atau `now >= idle_exp`, hapus sesi dari backend dan kembalikan dict khusus `{"expired": True, "user": entry["user"], "services": entry["services"], "sid": sid}` agar pemanggil dapat memicu *back-channel logout* satu kali saat sesi kedaluwarsa karena *idle timeout* (Kontrak § 9.6). Jika masih aktif dan `slide=True`, perbarui `idle_exp = min(abs_exp, now + session_idle_ttl)` (dan TTL Redis). Kembalikan `{"expired": False, "user": ..., "abs_exp": ..., "idle_exp": ..., "services": ...}`.
        *   `record_session_service(sid: str, service_id: str) -> None`: menambahkan `service_id` ke himpunan `services` pada `sess:{sid}` tanpa mengubah `idle_exp` saat penukaran kode berhasil.
        *   `revoke_session(sid: str) -> dict[str, Any] | None`: mengambil lalu menghapus secara atomik entri `sess:{sid}` dan mengembalikannya agar endpoint logout mengetahui daftar `services` yang perlu dikirimi *back-channel logout*.
        *   Pertahankan wrapper `touch_session(sid: str) -> bool` (`slide=True`) dan `session_alive(sid: str) -> bool` (`slide=False`) di atas `get_session_state`.

#### 10. [portal-api/app/tokens.py](portal-api/app/tokens.py), [portal-api/app/deps.py](portal-api/app/deps.py), & [portal-api/app/widgets.py](portal-api/app/widgets.py) (Modify)

*   **Tipe / Cakupan**: Penandatanganan dan verifikasi JWT RS256.
*   **Perubahan Spesifik**:
    *   Ubah konstanta tipe token pada `tokens.py`:
        *   `TYP_SESSION = "session"`
        *   `TYP_HANDOFF = "mysuka_sso"` (menggantikan `"handoff"`, Kontrak § 6.2)
        *   `TYP_WIDGET = "mysuka_widget"` (atau tetap `"widget"` khusus endpoint internal widget, terpisah dari `mysuka_sso`)
        *   `TYP_BACKCHANNEL_LOGOUT = "mysuka_backchannel_logout"` (Kontrak § 9.4)
    *   Perbarui `sign_token(user, ttl_seconds, service=None, purpose=TYP_HANDOFF, sid=None)`:
        *   Gunakan `jti = str(uuid.uuid4())` (format UUID standar sesuai contoh Kontrak § 6.2).
        *   Jika `service is None` (cookie sesi portal): `sid_val = sid or str(uuid.uuid4())`, `payload.update(sub=user["id"], aud=SESSION_AUDIENCE, typ=TYP_SESSION, sid=sid_val, user=user)`, lalu panggil `store.start_session(sid_val, user, payload["exp"])`.
        *   Jika `service` diisi dan `purpose == TYP_HANDOFF`: bangun payload persis sesuai Kontrak § 6.2:
            ```python
            payload.update({
                "aud": service,
                "sub": user["id"],
                "typ": TYP_HANDOFF,
                "service_id": service,
                "profile": profile_claims(user),
            })
            if sid:
                payload["sid"] = sid
            ```
        *   Jika `purpose == TYP_WIDGET`: hanya sertakan `aud=service`, `sub=user["id"]`, `typ=TYP_WIDGET`, `service_id=service`, `profile={"role": user.get("role") or user["primary_role"], "status": user.get("status", "active")}` (minimisasi data widget di `widgets.py`).
    *   Perbarui `sign_logout_token(user_id: str, sid: str, service: str) -> str` sesuai Kontrak § 9.4:
        *   Header JWT: `{"alg": "RS256", "typ": "JWT", "kid": s.key_id}`.
        *   Payload klaim: `{"iss": s.issuer, "aud": service, "sub": user_id, "iat": now, "exp": now + 60, "jti": str(uuid.uuid4()), "typ": "mysuka_backchannel_logout", "sid": sid}`.
    *   Perbarui `decode_session(token: str, *, slide: bool = False) -> dict[str, Any] | None`:
        *   Gunakan `leeway=s.clock_skew_seconds` saat `jwt.decode`.
        *   Secara bawaan `slide=False`! Panggil `state = store.get_session_state(sid, slide=slide)`. Jika `state is None` atau `state["expired"]`, kembalikan `None` (dan lampirkan info `expired_session` bila pemanggil membutuhkannya untuk menjadwalkan *back-channel logout*).
        *   Sertakan `idle_expires_at = int(state["idle_exp"])` dan `abs_expires_at = int(state["abs_exp"])` pada hasil kembalian `decode_session`.
    *   Pada `derive_user` (`tokens.py` baris 104, hanya untuk fixture pengembangan lokal tanpa directory): hasilkan `campus_id = str(uuid.uuid5(uuid.NAMESPACE_DNS, email.lower()))` sehingga `sub` selalu berformat UUID yang valid.
    *   Pada `deps.py`: `current_user` memanggil `verify_token(token, slide=False)` agar pembacaan widget dan pemeriksaan sesi tidak menggeser *idle timer*.

#### 11. [portal-api/app/routes_sso.py](portal-api/app/routes_sso.py) & [portal-api/app/main.py](portal-api/app/main.py) (Modify)

*   **Tipe / Cakupan**: Endpoint HTTP SSO, validasi error kontrak § 13, dan sinkronisasi sesi § 9.
*   **Perubahan Spesifik**:
    *   **Helper Error Standar (§ 13)**:
        ```python
        def oauth_error(error: str, description: str, status: int, extra_headers: dict[str, str] | None = None) -> JSONResponse:
            return JSONResponse(
                {"error": error, "error_description": description},
                status_code=status,
                headers={**NO_STORE, "Pragma": "no-cache", **(extra_headers or {})},
            )
        ```
        Di `portal-api/app/main.py`, daftarkan `@app.exception_handler(RequestValidationError)` khusus path `/api/sso/exchange`, `/api/sso/session/check`, dan `/api/sso/session/activity` agar kegagalan validasi body Pydantic mengembalikan HTTP `400` dengan `{"error": "invalid_request", "error_description": "Required parameter is missing or malformed."}` (bukan HTTP `422` bawaan FastAPI).
    *   **`POST /api/sso/password`**:
        *   Tangkap `UserNotActive` dari `authenticate_user` dan kembalikan `oauth_error("access_denied", "Account is inactive or not permitted.", 403)` (Kontrak § 13).
        *   Pada `InvalidCredentials`, kembalikan `401 {"error": "invalid_credentials", "error_description": "Invalid identifier or password."}`.
    *   **`GET /api/sso/launch`**:
        *   Parameter query: `app: str`, `state: str | None = None`, `code_challenge: str | None = None`, `code_challenge_method: str | None = None`, `redirect_uri: str | None = None`.
        *   Jika `service = get_service(app)` tidak ditemukan atau `not is_service_enabled(service.id)`: kembalikan `oauth_error("unknown_service", "Service ID is not registered or enabled.", 404)`.
        *   Hitung `expected_callback = callback_url_for(service, s)` dan `start_url = start_url_for(service, s)`.
        *   Jika `redirect_uri is not None` dan `redirect_uri != expected_callback`: tolak langsung dengan `oauth_error("invalid_request", "redirect_uri does not match registered callback URL.", 400)` (jangan pernah melakukan redirect ke `redirect_uri` yang tidak cocok).
        *   Jika `state is None and code_challenge is None` (klik awal dari beranda portal `/dashboard`):
            *   Periksa sesi portal (`decode_session(token, slide=True)` karena klik kartu layanan adalah interaksi manusia eksplisit). Jika belum login, arahkan ke `/login?returnTo=/api/sso/launch?app={service.id}`.
            *   Jika sudah login, arahkan `302` ke `start_url` (`{base}/{service.id}/sso-start`) agar microapp memeriksa sesi lokalnya atau membangkitkan `state` + PKCE S256.
        *   Jika salah satu dari `state`, `code_challenge`, atau `code_challenge_method` ada tetapi tidak lengkap atau tidak valid (`state` wajib cocok `^[A-Za-z0-9._~-]{16,128}$`, `code_challenge` wajib cocok `^[A-Za-z0-9_-]{43}$`, `code_challenge_method` wajib `"S256"`): kembalikan `oauth_error("invalid_request", "state and PKCE S256 parameters are required and must be valid.", 400)`.
        *   Periksa sesi portal (`decode_session(token, slide=True)`). Jika belum login, bangun `return_path` lengkap yang menyertakan `app`, `state`, `code_challenge`, `code_challenge_method`, dan `redirect_uri` (jika ada) menggunakan `urlencode`, lalu arahkan ke `{s.base_url}/login?returnTo={quote(return_path, safe='')}`.
        *   Verifikasi keaktifan akun secara *real-time* ke `identity-server` bila `s.identity_api_url` dikonfigurasi (`await get_user_by_id(s, client, user["id"])`):
            *   Jika `UserNotActive` atau `UserNotRegistered`: cabut sesi portal (`store.revoke_session(sid)`), hapus cookie sesi, dan arahkan ke `{s.base_url}/login?error=account_inactive` (atau `403 access_denied` bila request non-browser).
            *   Jika `IdentityUnavailable` di produksi: kembalikan `503` tertutup.
            *   Gunakan profil terbaru dari `get_user_by_id` agar perubahan peran/nama/foto tersinkronisasi saat SSO berikutnya (Kontrak § 8.1).
        *   Pastikan `client_secrets(service.id)` tersedia (jika kosong kembalikan `500 server_error`).
        *   Terbitkan kode sekali pakai: `code = store.issue_code({"user": fresh_user, "sid": sid, "service": service.id, "redirect_uri": expected_callback, "challenge": code_challenge}, s.code_ttl)` (TTL maks 30 detik).
        *   Arahkan `302` ke `{expected_callback}?{urlencode({'code': code, 'state': state})}` dengan header `Cache-Control: no-store` dan `Referrer-Policy: no-referrer`.
    *   **`POST /api/sso/exchange`**:
        *   Skema `ExchangeRequest`:
            ```python
            class ExchangeRequest(BaseModel):
                grant_type: str
                client_id: str = Field(min_length=1, max_length=40)
                client_secret: str = Field(min_length=1, max_length=256)
                code: str = Field(min_length=20, max_length=200)
                redirect_uri: str = Field(min_length=1, max_length=512)
                code_verifier: str = Field(min_length=43, max_length=128)
            ```
        *   Rate limit: jika terlampaui kembalikan `oauth_error("rate_limited", "Too many token exchange requests.", 429)`.
        *   Jika `body.grant_type != "authorization_code"`: kembalikan `oauth_error("invalid_request", "Unsupported grant_type; expected authorization_code.", 400)`.
        *   Periksa `service = get_service(body.client_id)`: jika `service is None` atau `not is_service_enabled(service.id)`, lakukan perbandingan rahasia tiruan waktu-konstan lalu kembalikan `oauth_error("unknown_service", "Service ID is not registered.", 404)`.
        *   Verifikasi `body.client_secret` terhadap `client_secrets(service.id)` secara waktu-konstan tanpa *short-circuit*: jika tidak cocok, catat kegagalan rate-limit dan kembalikan `oauth_error("invalid_client", "Client authentication failed.", 401)`.
        *   Konsumsi kode secara atomik: `entry = store.consume_code(body.code)`. Jika `entry is None`, `entry["service"] != service.id`, `entry["redirect_uri"] != body.redirect_uri`, atau `body.redirect_uri != callback_url_for(service, s)`: kembalikan `oauth_error("invalid_grant", "Authorization code is invalid, expired, or redirect_uri mismatch.", 400)`.
        *   Verifikasi PKCE S256: `store.constant_time_equals(google.pkce_challenge(body.code_verifier), entry["challenge"])`. Jika gagal: kembalikan `oauth_error("invalid_grant", "PKCE verification failed.", 400)`.
        *   Periksa sesi pusat masih hidup (`store.session_alive(entry["sid"])`, tanpa menggeser idle) dan status akun `entry["user"].get("status") == "active"`: jika sesi sudah berakhir kembalikan `oauth_error("invalid_grant", "Central session is no longer active.", 400)`; jika akun tidak aktif kembalikan `oauth_error("access_denied", "User account is not active.", 403)`.
        *   Catat layanan pada sesi (`store.record_session_service(entry["sid"], service.id)`), tandatangani Handoff JWT (`access_token = sign_token(entry["user"], s.handoff_ttl, service=service.id, sid=entry["sid"])`), dan kembalikan:
            `{"token_type": "Bearer", "access_token": access_token, "expires_in": s.handoff_ttl}`.
    *   **Endpoint Sesi & Sinkronisasi Idle Timeout Baru (§ 9.5–§ 9.7)**:
        *   `GET /api/sso/session` (untuk `portal-web`, menggunakan cookie sesi, **tanpa** menggeser idle): memanggil `decode_session(token, slide=False)`. Jika kedaluwarsa karena idle, jadwalkan `_notify_backchannel` di `BackgroundTasks` untuk daftar `services` sesi tersebut. Jika aktif, kembalikan `{"active": True, "idle_expires_at": payload["idle_expires_at"], "abs_expires_at": payload["abs_expires_at"], "warn_before_seconds": s.session_warn_seconds}`.
        *   `POST /api/sso/session/keepalive` (untuk `portal-web` saat pengguna menekan "Lanjutkan Sesi" atau berinteraksi aktif di portal): wajib lolos `is_same_origin`, rate limit `30/menit/user`, memanggil `decode_session(token, slide=True)`, dan mengembalikan `{"active": True, "idle_expires_at": ..., "abs_expires_at": ...}`.
        *   `POST /api/sso/session/check` (server-ke-server dari microapp, body `{client_id, client_secret, sid, sub}`): autentikasi client identik dengan `/exchange`, memanggil `store.get_session_state(body.sid, slide=False)` serta memeriksa `state["user"]["id"] == body.sub` (dan opsional keaktifan akun). Jika tidak aktif/kedaluwarsa (dan bila baru kedaluwarsa karena idle picu `_notify_backchannel`), kembalikan `200 {"active": False}`. Jika aktif, kembalikan `200 {"active": True, "idle_expires_at": int(state["idle_exp"]), "abs_expires_at": int(state["abs_exp"])}`.
        *   `POST /api/sso/session/activity` (server-ke-server dari microapp untuk aktivitas bermakna manusia, body `{client_id, client_secret, sid, sub}`): autentikasi client identik dengan `/exchange`, rate limit `60/menit/sid`, memanggil `store.get_session_state(body.sid, slide=True)` setelah memastikan `user_id == body.sub`. Kembalikan `200 {"active": True, "idle_expires_at": int(state["idle_exp"]), "abs_expires_at": int(state["abs_exp"])}` atau `200 {"active": False}` bila sesi sudah mati.
    *   **`POST /api/sso/logout` & `_notify_backchannel` (§ 9.3, § 9.4)**:
        *   Panggil `revoked = store.revoke_session(session["sid"])`.
        *   Tentukan target pengiriman back-channel: semua layanan di `revoked["services"]` yang memiliki `<ID>_BACKCHANNEL_LOGOUT_URL` (atau seluruh layanan terdaftar yang memiliki URL back-channel bila `revoked` kosong).
        *   Di `_notify_backchannel`: kirim `POST` JSON `{"logout_token": token}` (atau dukung `application/x-www-form-urlencoded` `logout_token=<jwt>` — tetapkan `application/json` `{"logout_token": "<jwt>"}` sebagai utama dan dukung keduanya di `microapp-kit` agar kompatibel mundur) dengan maksimal 3 percobaan (*backoff* `0.5s`, `1.5s`) untuk galat jaringan atau HTTP `5xx`, serta catat hasil tiap percobaan ke `audit.event("backchannel_logout_ok" | "backchannel_logout_failed", service=..., count=attempt)`.

---

### Fase 3: Portal Web Frontend, Shared Navbar & Edge Gateway (`src/`, `navbar/`, `infra/`)

Fase ini memperbaiki perutean produksi, menghapus bypass autentikasi pengembangan, menambahkan peringatan 2 menit *idle timeout* di portal, dan mengubah komponen `<superapp-navbar>` agar mematuhi model navigasi Kontrak v1.1.0.

#### 12. [src/constants/services.ts](src/constants/services.ts), [src/lib/portal-user.ts](src/lib/portal-user.ts), [src/lib/sso/verify.ts](src/lib/sso/verify.ts), & [src/lib/sso/session.ts](src/lib/sso/session.ts) (Modify)

*   **Tipe / Cakupan**: Konstanta layanan dan verifikasi sesi Next.js.
*   **Perubahan Spesifik**:
    *   Pada `src/constants/services.ts`: ubah `name` untuk `archive` menjadi `"Box Archive"`, `paas` menjadi `"PaaS"`, dan `terassc` menjadi `"TERAS-SC"`.
    *   Pada `src/lib/portal-user.ts`: hapus konstanta `DEV_DEBUG_USER` dan fallback `process.env.NODE_ENV !== "production"`; `requirePortalUser` wajib mengarahkan ke `/login?returnTo=...` setiap kali `getSessionUser()` bernilai `null` (untuk pengujian lokal gunakan `DEV_LOGIN=1` melalui `/api/sso/login` atau benih pengguna `identity-server`).
    *   Pada `src/lib/sso/verify.ts`: tambahkan field opsional `role?: PrimaryRole`, `status?: string`, dan `photo_url?: string` pada `SsoUser`, petakan `photo_url ?? picture_url` ke `picture_url` agar `DashboardNavbar` menampilkan foto dari `identity-server` maupun Google.
    *   Pada `src/lib/sso/session.ts`: ekspor juga fungsi `getSessionMetadata()` yang mengembalikan `{ user, idleExpiresAt, absExpiresAt, warnBeforeSeconds }` dari respons `GET /api/sso/session`.

#### 13. [src/components/features/auth/LoginCard.tsx](src/components/features/auth/LoginCard.tsx), [src/app/api/auth/password/route.ts](src/app/api/auth/password/route.ts) (Delete), & [src/hooks/useLoginForm.ts](src/hooks/useLoginForm.ts) (Delete)

*   **Tipe / Cakupan**: Alur login frontend portal.
*   **Perubahan Spesifik**:
    *   Pada `LoginCard.tsx` baris 96: ubah endpoint fetch dari `"/api/auth/password"` menjadi `"/api/sso/password"`, dan tambahkan pemetaan pesan untuk kode error `"access_denied": "Akun kampus Anda tidak aktif atau ditangguhkan. Hubungi administrator."`.
    *   Hapus berkas [src/app/api/auth/password/route.ts](src/app/api/auth/password/route.ts) dan [src/hooks/useLoginForm.ts](src/hooks/useLoginForm.ts) yang tidak lagi dipakai.

#### 14. `src/components/features/dashboard/SessionIdleMonitor.tsx` (Create) & [src/app/(portal)/dashboard/page.tsx](src/app/(portal)/dashboard/page.tsx) (Modify)

*   **Tipe / Cakupan**: Komponen pemantau batas diam sesi dan dialog peringatan 2 menit di portal (§ 9.5, § 9.7).
*   **Perubahan Spesifik**:
    *   Buat komponen klien `SessionIdleMonitor.tsx` yang menerima prop awal `{ idleExpiresAt: number, absExpiresAt: number, warnBeforeSeconds: number }`:
        *   Memasang timer lokal menuju `idleExpiresAt - warnBeforeSeconds` (tanpa melakukan polling berkala ke server).
        *   Mendengarkan event interaksi manusia (`pointerdown`, `keydown`) dengan *throttle* minimal 60 detik untuk memanggil `POST /api/sso/session/keepalive` dan memperbarui `idleExpiresAt` lokal selama `now < absExpiresAt`.
        *   Ketika sisa waktu mencapai `<= warnBeforeSeconds` (120 detik), menampilkan dialog aksesibel (`role="alertdialog"`) bahwa sesi akan berakhir dalam hitungan mundur detik dengan tombol **Lanjutkan Sesi** (`POST /api/sso/session/keepalive`) dan **Logout Sekarang** (submit `POST /api/sso/logout`).
        *   Ketika waktu melampaui `idleExpiresAt` atau `absExpiresAt` (atau respons keepalive `401`), langsung mengarahkan browser ke `/login?error=idle`.
    *   Pasang `<SessionIdleMonitor ... />` di dalam [src/app/(portal)/dashboard/page.tsx](src/app/(portal)/dashboard/page.tsx).

#### 15. [navbar/superapp-navbar.ts](navbar/superapp-navbar.ts) & Aset Terkompilasi `public/assets/*` (Modify)

*   **Tipe / Cakupan**: Web Component `<superapp-navbar>` untuk microapp.
*   **Perubahan Spesifik**:
    *   Perbarui daftar `APPS` menjadi 6 layanan lengkap sesuai Kontrak § 4:
        `siska` ("SISKA"), `campusfix` ("CampusFix"), `sukaketemu` ("SukaKetemu"), `terassc` ("TERAS-SC"), `archive` ("Box Archive"), `paas` ("PaaS").
    *   Perbarui `observedAttributes`: `["active-app", "theme", "user-name", "user-role", "auth-source", "portal-url", "local-logout-url"]`.
        *   `portal-url`: default `"https://mysuka.web.id"` (atau origin saat ini bila atribut diisi eksplisit oleh server microapp); semua tautan merek dan peluncur layanan menggunakan `${portalOrigin}/dashboard` dan `${portalOrigin}/api/sso/launch?app=${app.id}` sehingga bekerja baik pada path satu origin maupun subdomain terpisah seperti SISKA.
        *   `auth-source`: dibaca dari atribut yang dirender backend microapp (`"mysuka"` sebagai default, atau `"local"` untuk sesi petugas lokal).
    *   **Perilaku Tombol Aksi Utama (§ 1A, § 8.2, § 9.1, § 9.2)**:
        *   Jika `auth-source !== "local"` (`"mysuka"`):
            *   Render elemen `<a class="back" href="${portalOrigin}/dashboard">Kembali ke My-SUKA</a>` di bilah navigasi/menu.
            *   **Hapus** pemanggilan `fetch("/api/sso/logout")` dan **hapus** pengiriman event `superapp:logout` saat tombol ditekan.
        *   Jika `auth-source === "local"`:
            *   Sembunyikan peluncur lintas-layanan SSO jika tidak relevan atau tetap arahkan merek ke halaman layanan, dan render tombol `<button class="out" type="button">Logout</button>` yang hanya mengirim `POST` ke `local-logout-url` (default `/${active}/api/logout`, hanya path relatif internal yang lolos validasi) lalu mengarahkan ke halaman login lokal layanan tanpa menyentuh `/api/sso/logout`.
    *   Jalankan `npm run assets` (`node scripts/build-navbar.mjs`) untuk memperbarui `public/assets/superapp-navbar.js`, `public/assets/v/<hash>/superapp-navbar.js`, dan `public/assets/superapp-navbar.manifest.json` (pastikan ukuran terkompresi tetap `< 6144` byte).

#### 16. [infra/Caddyfile](infra/Caddyfile), [infra/Caddyfile.lan](infra/Caddyfile.lan), & [.env.example](.env.example) (Modify)

*   **Tipe / Cakupan**: Konfigurasi proxy tepi dan variabel lingkungan.
*   **Perubahan Spesifik**:
    *   Pada `infra/Caddyfile`: tambahkan penyamaran parameter `replace code_challenge REDACTED` di blok `log -> format filter -> request>uri query`; verifikasi seluruh `/api/sso/*` (termasuk `/api/sso/password`, `/api/sso/session/*`) diteruskan ke `portal-api:8000`.
    *   Pada `infra/Caddyfile.lan`: hapus blok `@nextauth path /api/auth/*` yang sudah tidak diperlukan, ubah `X-Frame-Options` menjadi `"DENY"`, tambahkan blok penyamaran query log (`code`, `state`, `token`, `logout_token`, `code_challenge`) dan penghapusan header `Cookie`/`Authorization`/`Set-Cookie` pada log, serta tambahkan aturan proxy layanan upstream yang setara dengan `Caddyfile`.
    *   Pada `.env.example`:
        *   Ubah contoh domain kanonis menjadi `SITE_ADDRESS=mysuka.web.id` dan komentar `APP_BASE_URL` merujuk `https://mysuka.web.id`.
        *   Hapus variabel usang `IDENTITY_HMAC_SECRET`, `PRIVACY_SERVICES`, `SSO_PKCE_SERVICES`, `SSO_REQUIRE_PKCE`, dan `SSO_LEGACY_TOKEN_HANDOFF`.
        *   Tambahkan `SESSION_WARN_SECONDS=120`, `SSO_CLOCK_SKEW_SECONDS=30`, dan keenam variabel `<ID>_BACKCHANNEL_LOGOUT_URL` (`SISKA_BACKCHANNEL_LOGOUT_URL`, `CAMPUSFIX_BACKCHANNEL_LOGOUT_URL`, `SUKAKETEMU_BACKCHANNEL_LOGOUT_URL`, `TERASSC_BACKCHANNEL_LOGOUT_URL`, `ARCHIVE_BACKCHANNEL_LOGOUT_URL`, `PAAS_BACKCHANNEL_LOGOUT_URL`).

---

### Fase 4: Pustaka Integrasi Microapp, Conformance Checker, Dokumentasi & Pengujian (`microapp-kit/`, `docs/`, `tests/`)

Fase ini memperbarui SDK referensi Python dan Node.js, pemeriksa keamanan *black-box*, dokumentasi adopsi, serta seluruh rangkaian pengujian otomatis.

#### 17. [microapp-kit/python/mysuka_sso.py](microapp-kit/python/mysuka_sso.py) & [microapp-kit/node/mysuka-sso.mjs](microapp-kit/node/mysuka-sso.mjs) (Modify)

*   **Tipe / Cakupan**: SDK SSO backend microapp (Python & Node.js).
*   **Perubahan Spesifik (identik secara fungsional di kedua bahasa)**:
    *   **Konfigurasi (`SsoConfig` / `loadConfig`)**:
        *   Dukung nama variabel lingkungan Kontrak § 4 (`MYSUKA_ISSUER`, `MYSUKA_CLIENT_ID`, `MYSUKA_CLIENT_SECRET`, `MYSUKA_CALLBACK_URL`, `MYSUKA_JWKS_URL`) maupun alias lama (`SSO_ISSUER`, `SSO_SERVICE_ID`, `SSO_CLIENT_SECRET`, `SSO_CALLBACK_URL`, `SSO_JWKS_URL`), serta turunkan `exchange_url`, `session_check_url`, dan `session_activity_url` secara otomatis dari `{issuer}/api/sso/...` bila tidak diisi terpisah.
        *   Wajibkan `callback_url` valid (HTTPS di produksi) dan `client_secret` minimal 32 karakter.
    *   **Konstanta Batas Waktu (§ 5.6, § 6.3)**:
        *   `MAX_TOKEN_LIFETIME = 60` detik (turun dari 120 detik).
        *   `CLOCK_TOLERANCE` / `LEEWAY = 30` detik (sesuai batas rekomendasi Kontrak § 6.3), ditambah validasi eksplisit `iat <= now + 30`.
    *   **Transaksi Login (`new_login_transaction` / `newLoginTransaction`)**:
        *   Menghasilkan `{ state, verifier, challenge, authorize_url }` di mana `state` adalah token acak 32 byte base64url dan `authorize_url` berisi `{issuer}/api/sso/launch?app={client_id}&state={state}&code_challenge={challenge}&code_challenge_method=S256&redirect_uri={callback_url}`.
        *   Menyediakan helper verifikasi `verify_state(expected_state, received_state)` secara waktu-konstan.
    *   **Penukaran Kode (`exchange_code` / `exchangeCode`)**:
        *   Wajib menerima `code_verifier` non-kosong.
        *   Mengirim JSON `{"grant_type": "authorization_code", "client_id": cfg.service_id, "client_secret": cfg.client_secret, "code": code, "redirect_uri": cfg.callback_url, "code_verifier": code_verifier}`.
        *   Membaca `data["access_token"]` dan memastikan `data["token_type"] == "Bearer"`.
    *   **Verifikasi Handoff JWT (`verify_handoff` / `verifyHandoff`) (§ 6.3)**:
        1. Header `alg == "RS256"` dan `kid` bertipe string non-kosong yang ditemukan pada JWKS (refresh cache otomatis saat `kid` baru muncul, gagal tertutup bila tetap tidak ditemukan).
        2. `iss == cfg.issuer` dan `aud == cfg.service_id` (tepat satu audience string).
        3. `sub` bertipe string dan cocok pola UUID standar (`^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$`).
        4. `exp` belum lewat, `iat` tidak melebihi `now + 30`, dan `exp - iat <= 60`.
        5. `typ == "mysuka_sso"` dan `service_id == cfg.service_id`.
        6. `jti` belum pernah tercatat pada `ReplayCache`.
        7. `profile` adalah objek/dict dan `profile.get("status") == "active"`.
        8. Kembalikan objek `Claims(sub, sid, service_id, profile, jti, raw)`.
    *   **Verifikasi Back-Channel Logout (`verify_logout` / `verifyLogout`) (§ 9.4)**:
        *   Memvalidasi tanda tangan RS256, `iss == cfg.issuer`, `aud == cfg.service_id`, `sub` UUID valid, `exp - iat <= 60`, `typ == "mysuka_backchannel_logout"`, dan anti-replay `jti`.
        *   Perbarui `SessionIndex` agar memetakan baik `portal_sid -> set(local_session_ids)` maupun `sub -> set(local_session_ids)` khusus sesi ber-`auth_source == "mysuka"` sehingga pencabutan tetap berjalan baik berdasarkan `sid` maupun `sub` tanpa pernah menghapus sesi `auth_source == "local"`.
    *   **Cookie Sesi & Konteks `auth_source` (§ 8)**:
        *   Perbarui `session_cookie(cfg, name="session", path="/")` (`sessionCookie`): jika `path == "/"` (untuk layanan dengan origin terpisah seperti SISKA), gunakan awalan `__Host-{name}`; jika `path` disempitkan ke `f"/{cfg.service_id}"` pada deployment satu origin, gunakan awalan `__Secure-{cfg.service_id}_{name}` di produksi (`HttpOnly`, `Secure`, `SameSite=Lax`, tanpa atribut `Domain`).
    *   **Sinkronisasi Sesi Pusat & Aktivitas (§ 9.5, § 9.6)**:
        *   Tambahkan kelas/helper `CentralSessionSync` dengan metode:
            *   `check_session(sid, sub, *, force=False)`: memeriksa `POST {issuer}/api/sso/session/check` dan men-cache hasil `active=True` maksimal selama `check_interval_seconds` (default `60` detik, batas atas `300` detik); pada `force=True` (operasi sensitif) langsung memanggil server.
            *   `report_activity(sid, sub)`: mengirim `POST {issuer}/api/sso/session/activity` maksimal sekali setiap `activity_throttle_seconds` (default `60` detik) per `sid` untuk interaksi bermakna manusia.

#### 18. [microapp-kit/python/example_fastapi.py](microapp-kit/python/example_fastapi.py) & [microapp-kit/conformance/check-service.mjs](microapp-kit/conformance/check-service.mjs) (Modify)

*   **Tipe / Cakupan**: Aplikasi referensi FastAPI dan skrip uji kesesuaian layanan.
*   **Perubahan Spesifik**:
    *   Pada `example_fastapi.py`:
        *   `/sso-start`: jika pengguna sudah memiliki sesi lokal aktif ber-`auth_source="mysuka"` dan `sync.check_session` bernilai `True`, langsung redirect `302` ke `/{service_id}/dashboard`; jika belum, buat transaksi `{state, verifier, challenge}`, simpan `{"state": state, "verifier": verifier, "return_to": ...}` di cookie transaksi `HttpOnly` (umur 300 dtk), lalu redirect ke URL launch My-SUKA.
        *   `/sso-callback`: wajib memvalidasi kecocokan `state` dari query dengan cookie transaksi (tolak `400` bila hilang/salah), menukar `code` di backend, memverifikasi Handoff JWT, melakukan JIT provisioning pada peta pengguna berdasarkan `claims.sub` (tanpa menimpa `local_role` yang sudah ada), membuat sesi lokal baru berisi `{"sub": claims.sub, "profile": claims.profile, "local_role": ..., "portal_sid": claims.sid, "auth_source": "mysuka"}`, menghapus cookie transaksi, dan melakukan redirect `303` ke `/{service_id}/dashboard` (atau `return_to` internal yang telah lolos `safe_next` di bawah `/{service_id}/`).
        *   `/{service_id}/dashboard`: menampilkan profil pengguna (`name`, `nim_nip`, `photo_url`, `local_role`), memperbarui aktivitas bermakna via `sync.report_activity`, dan menyertakan atribut `auth-source` dari sesi server untuk menampilkan **Kembali ke My-SUKA** (`https://mysuka.web.id/dashboard`) vs tombol **Logout** lokal (`POST /{service_id}/api/logout` yang hanya mencabut sesi `auth_source == "local"`).
        *   `POST /{service_id}/api/backchannel-logout`: menerima baik JSON `{"logout_token": "..."}` maupun form `logout_token=...`, memanggil `verifier.verify_logout`, dan mencabut sesi SSO terkait secara idempoten.
    *   Pada `check-service.mjs`:
        *   Perbarui pembentuk klaim uji palsu agar memakai skema v1.1.0 (`sub` UUID, `typ: "mysuka_sso"`, `service_id`, `profile: { ..., status: "active" }`).
        *   Perbarui pemeriksaan `T06` untuk memverifikasi callback tanpa `state` atau dengan `state` palsu ditolak tanpa menerbitkan `Set-Cookie` sesi.
        *   Perbarui pemeriksaan `T10` untuk menguji penolakan token back-channel logout palsu ber-`typ: "mysuka_backchannel_logout"`.

#### 19. Dokumentasi Kontrak & Panduan Integrasi (`docs/*`, [README.md](README.md)) (Create / Modify / Delete)

*   **Tipe / Cakupan**: Dokumentasi teknis repositori.
*   **Perubahan Spesifik**:
    *   Simpan naskah kanonis Kontrak SSO Final v1.1.0 pada `docs/KONTRAK-SSO-v1.1.0.md` dan hapus draf lama [docs/KONTRAK-v1.1-USULAN.md](docs/KONTRAK-v1.1-USULAN.md).
    *   Perbarui [docs/IDENTITAS-DAN-DATA-PENGGUNA.md](docs/IDENTITAS-DAN-DATA-PENGGUNA.md) untuk mengganti skema `user_profiles(external_id TEXT)` berawalan `usr_` dengan Pola A (`ALTER TABLE users ADD COLUMN mysuka_user_id UUID, ADD COLUMN auth_source VARCHAR(30) NOT NULL DEFAULT 'local'`) dan Pola B (`CREATE TABLE service_users ...`) beserta 10 invarian pemetaan Kontrak § 7.3.
    *   Perbarui [docs/ADOPSI-MICROAPP.md](docs/ADOPSI-MICROAPP.md), [docs/KEAMANAN.md](docs/KEAMANAN.md), [docs/KEAMANAN-MICROAPP.md](docs/KEAMANAN-MICROAPP.md), [docs/TERASSC-INTEGRATION.md](docs/TERASSC-INTEGRATION.md), dan [README.md](README.md) agar mencakup keenam layanan, domain `https://mysuka.web.id`, alur PKCE S256 + `state` wajib, redirect `/<service>/dashboard`, tombol **Kembali ke My-SUKA**, dan sinkronisasi *idle timeout*.

#### 20. Infrastruktur & Rangkaian Pengujian ([portal-api/tests/*](portal-api/tests/), [microapp-kit/node/test/kit.test.mjs](microapp-kit/node/test/kit.test.mjs), [microapp-kit/conformance/test/check-service.test.mjs](microapp-kit/conformance/test/check-service.test.mjs), [tests/*](tests/)) (Modify)

*   **Tipe / Cakupan**: Fixture pengujian bersama dan unit/integration test.
*   **Perubahan Spesifik**:
    *   Pada `portal-api/tests/conftest.py`:
        *   Hapus variabel lingkungan yang sudah dihapus (`IDENTITY_HMAC_SECRET`, `PRIVACY_SERVICES`, `SSO_LEGACY_TOKEN_HANDOFF`, `SSO_REQUIRE_PKCE`, `SSO_PKCE_SERVICES`) dari fixture `env`.
        *   Perbarui mock HTTP `handler` agar selain melayani widget upstream juga mendukung mock respons `identity-api` (`GET /internal/v1/identity/users/{id}`) saat `IDENTITY_API_URL` diaktifkan dalam pengujian.
        *   Tambahkan helper bersama `pkce_pair()` dan `launch_with_pkce(client, session_cookie, service="sukaketemu", state="state-valid-12345678")` agar seluruh berkas uji menggunakan alur PKCE S256 + `state` + `redirect_uri` tanpa duplikasi kode.
    *   Perbarui `test_api.py`, `test_exchange.py`, `test_hardening.py`, `test_identity.py`, `test_identity_client.py`, `test_tokens.py`, dan `test_microapp_kit.py` untuk menguji seluruh daftar periksa penerimaan Kontrak § 16.
    *   Perbarui `tests/navbar.test.ts` (perbaiki assertion nama pengguna yang saat ini rusak `/Ahmad Zamroni/` vs `Radinka Rafie`, uji keberadaan 6 layanan termasuk `TERAS-SC`, uji label dan href **Kembali ke My-SUKA** tanpa event logout saat `auth-source="mysuka"`, serta uji tombol **Logout** lokal saat `auth-source="local"`).
    *   Perbarui `microapp-kit/node/test/kit.test.mjs`, `microapp-kit/conformance/test/check-service.test.mjs`, dan `tests/verify.test.ts` agar sesuai skema klaim dan protokol v1.1.0.

### Verification Plan

Seluruh perubahan wajib lulus pemeriksaan otomatis berikut tanpa galat:

*   **Pemindaian Rahasia & Aset**:
    *   `npm run secrets:check`
    *   `npm run assets && npm run assets:check` (memastikan bundel `superapp-navbar.js` sinkron dan berukuran `< 6 KB` gzip)
*   **Pemeriksaan Tipe & Linting**:
    *   `npm run typecheck` (`tsc --noEmit`)
    *   `npm run lint` (`eslint .`)
*   **Pengujian Unit & Integrasi**:
    *   Python (`portal-api` & `microapp-kit/python`): `cd portal-api && python -m pytest -q`
    *   Node.js (`portal-web` & `navbar`): `npm test`
    *   SDK Node & Conformance Checker: `npm run kit:test`
    *   Pengujian `identity-server` (unit validasi skema `nim_nip=None`, normalisasi `status="active"`, autentikasi akun nonaktif `403`, dan lookup UUID).
*   **Build Produksi**:
    *   `npm run build` (build standalone Next.js 15).
*   **Cakupan Kasus Uji Wajib (Kontrak § 16)**:
    1. Launch tanpa sesi lokal/pusat mengarahkan ke `/login` dengan mempertahankan seluruh parameter `app`, `state`, `code_challenge`, `code_challenge_method`, dan `redirect_uri`.
    2. Callback menolak `state` hilang, berbeda, atau dipakai ulang (`400`).
    3. Authorization code hanya berlaku satu kali dan kedaluwarsa tepat setelah 30 detik (`400 invalid_grant` disertai `error_description`).
    4. Exchange menolak `grant_type` salah (`400 invalid_request`), `redirect_uri` tidak persis sama (`400 invalid_grant`), `code_verifier` salah/hilang (`400 invalid_grant`), `client_id` tak dikenal (`404 unknown_service`), `client_secret` layanan lain (`401 invalid_client`), dan duplikasi `client_secret` antar-layanan saat *startup*.
    5. Verifier menolak JWT dengan `alg != "RS256"`, `kid` tak dikenal, `iss`/`aud`/`service_id` salah, `typ != "mysuka_sso"`, `sub` bukan UUID, `exp - iat > 60`, `jti` replay, atau `profile.status != "active"`.
    6. Akun berstatus `inactive` atau `suspended` di `identity-server` ditolak saat login maupun saat launch meskipun memegang cookie sesi lama (`403 access_denied`).
    7. Sesi `auth_source="mysuka"` mengarahkan pasca-callback ke `/<service>/dashboard`, menampilkan **Kembali ke My-SUKA** menuju `/dashboard` tanpa menghapus sesi pusat maupun lokal, sedangkan `auth_source="local"` menampilkan **Logout** lokal.
    8. Pemeriksaan `GET /api/sso/session` dan `POST /api/sso/session/check` tidak memperpanjang *idle timer*, `POST /api/sso/session/activity` memperpanjang *idle timer* hingga batas mutlak 8 jam, dan kedaluwarsa *idle* maupun `POST /api/sso/logout` mengirim token `typ="mysuka_backchannel_logout"` yang mencabut sesi SSO lokal secara idempoten.

--------------------------------------------------------------------------------

*Drafted with EGM*
