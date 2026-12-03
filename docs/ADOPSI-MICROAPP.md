# Panduan Adopsi untuk 6 Layanan (Kontrak SSO v1.1.0)

Panduan ini mengikuti **Kontrak SSO Final v1.1.0** (`docs/KONTRAK-SSO-v1.1.0.md`).

## 1. Base Path & Origin (Kontrak § 1A, § 4)
- **SISKA** (`siska`): base path `/siska`, origin terpisah `https://siska.mysuka.web.id`
- **CampusFix** (`campusfix`): `/campusfix`
- **SukaKetemu** (`sukaketemu`): `/sukaketemu`
- **TERAS-SC** (`terassc`): `/terassc`
- **Box Archive** (`archive`): `/archive`
- **PaaS** (`paas`): `/paas`

Cookie sesi layanan wajib `HttpOnly; Secure; SameSite=Lax` tanpa atribut `Domain` (`__Host-` jika `Path=/`, atau `__Secure-<service>_` jika `Path=/<service>` pada satu origin).

## 2. Design System
Di `<head>`:
```html
<link rel="preload" href="/assets/design/v1/tokens.css" as="style">
<link rel="stylesheet" href="/assets/design/v1/tokens.css">
```
Gunakan variabel `--ms-*`. Font di-host lokal (`PlusJakartaSans-latin.woff2`).

## 3. `<superapp-navbar>` (Kontrak § 1A, § 8.2, § 9)
```html
<script type="module" src="/assets/superapp-navbar.js" async></script>
<superapp-navbar
  active-app="campusfix"
  theme="light"
  auth-source="mysuka"
  portal-url="https://mysuka.web.id"
  user-name="…"
  user-role="…"
></superapp-navbar>
```
- Jika `auth-source="mysuka"`, navbar menampilkan **Kembali ke My-SUKA** menuju `https://mysuka.web.id/dashboard` tanpa memanggil `/api/sso/logout` dan tanpa menghapus sesi lokal.
- Jika `auth-source="local"`, navbar menampilkan tombol **Logout** lokal (`POST /<service>/api/logout` atau atribut `local-logout-url`) tanpa menyentuh `/api/sso/logout`.

## 4. Alur Login Authorization Code + PKCE S256 (`microapp-kit/`)
1. **Endpoint `/<service>/sso-start`**:
   - Jika pengguna sudah punya sesi lokal aktif (`auth_source="mysuka"`) dan `CentralSessionSync.check_session` bernilai `True`, langsung redirect `302` ke `/<service>/dashboard`.
   - Jika belum, buat transaksi PKCE + `state` (`new_login_transaction` / `newLoginTransaction`), simpan `{state, verifier, return_to}` pada cookie transaksi `HttpOnly` (TTL 300 detik), dan redirect ke `authorize_url` (`https://mysuka.web.id/api/sso/launch?app=<id>&state=...&code_challenge=...&code_challenge_method=S256&redirect_uri=...`).
2. **Endpoint `/<service>/sso-callback`**:
   - Validasi `state` secara waktu-konstan terhadap cookie transaksi (`verify_state`). Tolak `400` bila hilang/cocok tidak tepat.
   - Tukar `code` di backend lewat `POST /api/sso/exchange` (`grant_type="authorization_code"`, `client_id`, `client_secret`, `code`, `redirect_uri`, `code_verifier`) — kode berlaku maks **30 detik**, sekali pakai.
   - Respons `200`: `{"token_type": "Bearer", "access_token": "<jwt>", "expires_in": 60}`.
   - Verifikasi Handoff JWT (`verify_handoff` / `verifyHandoff`): `alg == "RS256"`, `kid` dari JWKS, `iss`, `aud == <client_id>`, `typ == "mysuka_sso"`, `service_id == <client_id>`, `sub` UUID valid, `exp - iat <= 60`, `jti` anti-replay, dan `profile.status == "active"`.
   - Lakukan JIT provisioning berdasarkan `sub` (Pola A/B di `docs/IDENTITAS-DAN-DATA-PENGGUNA.md`), buat sesi lokal baru (`auth_source="mysuka"`), ikat ke `SessionIndex`, hapus cookie transaksi, lalu redirect `303` ke `/<service>/dashboard`.
3. **Sinkronisasi Idle Timeout & Back-Channel Logout**:
   - Gunakan `CentralSessionSync.check_session(sid, sub)` (interval cache 60–300 dtk, non-sliding) dan `report_activity(sid, sub)` (throttled 1/menit/sid).
   - Sediakan `POST /<service>/api/backchannel-logout` yang menerima `{"logout_token": "<jwt>"}` (atau form `logout_token=...`), memverifikasi `typ="mysuka_backchannel_logout"`, dan mencabut sesi lokal ber-`auth_source="mysuka"` terkait `sid`/`sub` secara idempoten.

> Gunakan SDK di `microapp-kit/python/mysuka_sso.py` atau `microapp-kit/node/mysuka-sso.mjs` (referensi lengkap: `microapp-kit/python/example_fastapi.py`) dan uji menggunakan `microapp-kit/conformance/check-service.mjs`.

## 5. Widget `GET /<layanan>/api/widget/summary`
Bearer = JWT `typ="mysuka_widget"`, `aud` = `<service_id>`, `service_id` = `<service_id>`, `profile` berisi `{role, status}`. Identitas diambil dari `sub` token. SISKA dan TERAS-SC tidak menyediakan endpoint widget ini.

## 6. Khusus SISKA
- Origin terpisah (`https://siska.mysuka.web.id`), cookie host-only, tanpa access log di Caddy, `Cache-Control: no-store`, `X-Frame-Options: DENY`, `Referrer-Policy: same-origin`.
- Pelapor anonim mandiri tidak melalui SSO; pengguna terautentikasi memakai UUID `sub` My-SUKA.
