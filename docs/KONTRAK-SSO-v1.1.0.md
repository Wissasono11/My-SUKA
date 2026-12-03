# Kontrak Integrasi SSO My-SUKA — Final v1.1.0

* **Tanggal berlaku:** 2 Desember 2026
* **Domain kanonis:** `https://mysuka.web.id`
* **Issuer (`iss`):** `https://mysuka.web.id`
* **JWKS:** `https://mysuka.web.id/.well-known/jwks.json`

---

## § 1. Prinsip Arsitektur & Kepemilikan

1. **My-SUKA adalah Central Identity Provider (IdP)**; seluruh autentikasi pusat dan direktori pengguna berada pada `portal-api` dan `identity-server`.
2. **Microapp owns authorization**: peran operasional internal layanan (`USER`, `PETUGAS`, `ADMIN`, `REVIEWER`, kuota kontainer PaaS) dikelola secara lokal di tiap layanan dan tidak pernah ditimpa oleh klaim SSO.
3. **`sub` adalah `users.id` My-SUKA** (UUID stabil di semua layanan).

## § 1A. Rute & Model Navigasi

| Konteks | Rute | Perilaku |
|---|---|---|
| Portal publik & masuk | `/`, `/login` | Pengguna tanpa sesi aktif di `/dashboard` diarahkan ke `/login?returnTo=...` |
| Beranda portal | `/dashboard` | Menampilkan kartu 6 layanan, widget non-sensitif, menu Logout global, dan monitor idle timeout |
| Microapp pasca-callback | `/<service>/dashboard` | Tujuan default setelah `sso-callback` berhasil |
| Navbar microapp (`auth_source=mysuka`) | `<superapp-navbar>` | Menampilkan tautan **Kembali ke My-SUKA** (`https://mysuka.web.id/dashboard`) tanpa memanggil `/api/sso/logout` atau menghapus sesi lokal |
| Navbar microapp (`auth_source=local`) | `<superapp-navbar>` | Menampilkan tombol **Logout** lokal (`POST /<service>/api/logout`) tanpa menyentuh `/api/sso/logout` |

## § 3.1. Direktori Pengguna (`identity-server`)

Tabel `users` pada `identity-server` menyimpan:
- `id`: `UUID` primary key (menjadi `sub` di seluruh JWT).
- `nim_nip`: `VARCHAR(30) UNIQUE NULL` (boleh `NULL` untuk staf/admin non-NIM).
- `email`: `VARCHAR(255) UNIQUE NOT NULL`.
- `name`, `role` (`MAHASISWA`, `DOSEN`, `STAF`, `ADMIN`), `faculty`, `department`.
- `status`: `VARCHAR(20) NOT NULL DEFAULT 'active'` (`active`, `inactive`, `suspended`).
- `photo_url`: `TEXT NULL` (`https://`).
- `is_dummy`: `BOOLEAN NOT NULL DEFAULT FALSE`.

## § 4. Registry Layanan (6 Microapp)

| `service_id` / `client_id` | Nama Resmi | Base Path | Widget | Catatan |
|---|---|---|---|---|
| `siska` | SISKA | `/siska` | Tidak | Origin terpisah (`siska.mysuka.web.id`); alur anonim mandiri tanpa SSO |
| `campusfix` | CampusFix | `/campusfix` | Ya | — |
| `sukaketemu` | SukaKetemu | `/sukaketemu` | Ya | — |
| `terassc` | TERAS-SC | `/terassc` | Tidak | — |
| `archive` | Box Archive | `/archive` | Ya | — |
| `paas` | PaaS | `/paas` | Ya | — |

Setiap layanan memiliki `SSO_CLIENT_SECRET_<ID>` minimal 32 karakter yang **wajib unik antar-layanan** (divalidasi saat startup). Layanan dapat dinonaktifkan sementara lewat `SSO_SERVICE_ENABLED_<ID>=0`.

## § 5. Protokol Authorization Code + PKCE (S256)

1. **Inisiasi dari Portal (`/api/sso/launch?app=<id>`)**: jika belum membawa `state` dan `code_challenge`, `portal-api` memastikan sesi portal aktif lalu me-redirect (`302`) ke `/<id>/sso-start`.
2. **Inisiasi dari Microapp (`/<id>/sso-start`)**: jika pengguna sudah memiliki sesi lokal SSO aktif (`auth_source=mysuka` dan `/api/sso/session/check` aktif), langsung `302` ke `/<id>/dashboard`. Jika belum, backend microapp membangkitkan `state`, `code_verifier`, `code_challenge` (`S256`), menyimpannya pada cookie transaksi `HttpOnly`, lalu me-redirect ke:
   `GET /api/sso/launch?app=<id>&state=<state>&code_challenge=<S256>&code_challenge_method=S256&redirect_uri=<callback_url>`
3. **Verifikasi Real-Time & Penerbitan Kode**: `portal-api` memverifikasi sesi pusat, memverifikasi ulang status akun `active` di `identity-server` (`GET /internal/v1/identity/users/{id}`), lalu menerbitkan authorization code 256-bit sekali pakai (TTL maks **30 detik**) ke `<callback_url>?code=<code>&state=<state>`.
4. **Penukaran Kode (`POST /api/sso/exchange`)**:
   - Request JSON: `grant_type="authorization_code"`, `client_id`, `client_secret`, `code`, `redirect_uri` (exact-match), `code_verifier`.
   - Response `200`: `{"token_type":"Bearer","access_token":"<jwt>","expires_in":60}`.

## § 6. Handoff JWT & JWKS

- Header: `{"alg": "RS256", "typ": "JWT", "kid": "<key_id>"}`.
- Klaim Handoff JWT (`typ="mysuka_sso"`):
  - `iss`, `aud` (`<service_id>`), `sub` (UUID `users.id`), `iat`, `exp` (`exp - iat <= 60`), `jti` (UUID sekali pakai), `typ="mysuka_sso"`, `service_id`, `sid`, dan `profile`:
    `{nim_nip, email, name, role, faculty, department, status, photo_url}`.
- Toleransi clock skew: maks **30 detik**.
- Verifier menolak bila `profile.status !== "active"`, `sub` bukan UUID, `alg !== "RS256"`, `kid` tak ditemukan, atau `jti` pernah dipakai.

## § 7 & § 8. Pemetaan Pengguna & Sesi Lokal

- **Pola A** (tabel `users` eksisting): tambah `mysuka_user_id UUID UNIQUE` dan `auth_source VARCHAR(30) NOT NULL DEFAULT 'local'`.
- **Pola B** (tabel pemetaan terpisah): `service_users(id, mysuka_user_id UUID UNIQUE, local_user_id, auth_source, ...)`.
- `auth_source` (`"mysuka"` atau `"local"`) wajib ditetapkan dan diotorisasi di backend microapp.
- Cookie sesi aman (`HttpOnly`, `SameSite=Lax`, `Secure` di produksi, tanpa `Domain`, `__Host-` untuk `Path=/` atau `__Secure-<service>_` bila `Path=/<service>`).

## § 9. Global Logout, Back-Channel Logout & Idle Timeout

1. **Global Logout (`POST /api/sso/logout`)**: hanya dipicu dari portal `/dashboard`; mencabut `sid` di server dan mengirim JWT RS256 `typ="mysuka_backchannel_logout"` (`iss`, `aud`, `sub`, `sid`, `iat`, `exp`, `jti`) ke `<ID>_BACKCHANNEL_LOGOUT_URL` layanan yang aktif pada sesi tersebut (maks 3 percobaan, backoff `0.5s`, `1.5s`).
2. **Idle Timeout & Batas Mutlak**: idle **30 menit** (`SESSION_IDLE_SECONDS=1800`), peringatan **2 menit** (`SESSION_WARN_SECONDS=120`), batas mutlak **8 jam** (`SESSION_TTL_SECONDS=28800`).
3. **Non-Sliding Check vs Activity**:
   - `GET /api/sso/session` dan `POST /api/sso/session/check` memeriksa keaktifan sesi **tanpa** menggeser `idle_exp`.
   - `POST /api/sso/session/keepalive` (portal) dan `POST /api/sso/session/activity` (microapp, throttled <= 1/menit/sid) memperbarui `idle_exp` selama belum melewati `abs_exp`.
   - Saat `idle_exp` terlampaui, `portal-api` memicu back-channel logout untuk layanan terkait dan mengarahkan ke `/login?error=idle`.

## § 10. SISKA Anonim

Pengguna anonim SISKA dikelola mandiri oleh SISKA tanpa akun My-SUKA dan tidak melewati alur SSO. Pengguna terautentikasi SISKA memakai UUID `sub` yang sama dengan layanan lain.

## § 12, § 13 & § 16. Format Error & Konformans

- Seluruh error JSON OAuth/SSO mengembalikan `{"error": "<code>", "error_description": "<pesan>"}` dengan `Cache-Control: no-store` dan `Pragma: no-cache` (HTTP `400`, `401`, `403`, `404`, `429`, `500`, `503`; validasi body `RequestValidationError` pada endpoint SSO JSON mengembalikan `400 invalid_request`).
- Pengujian konformans menggunakan `microapp-kit/conformance/check-service.mjs` serta pengujian otomatis portal/SDK (`pytest`, `npm test`, `npm run kit:test`).
