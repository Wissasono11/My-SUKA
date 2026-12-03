# Keamanan Layanan (Micro-App) My-SUKA

Perlindungan di portal tidak menolong bila satu layanan salah. Dokumen ini adalah syarat keamanan yang **dapat diuji** untuk setiap layanan dengan kit dan pemeriksa di `microapp-kit/` sesuai Kontrak SSO Final v1.1.0.

## Cara Memakai
1. Salin `microapp-kit/python/mysuka_sso.py` atau `microapp-kit/node/mysuka-sso.mjs` ke layanan. Referensi alur lengkap: `microapp-kit/python/example_fastapi.py`. Jangan menulis ulang verifikasi token sendiri.
2. Env tiap layanan: `MYSUKA_CLIENT_ID`, `MYSUKA_ISSUER` (`https://mysuka.web.id`), `MYSUKA_CLIENT_SECRET` (dari secret manager, unik antar-layanan, min. 32 karakter), `MYSUKA_CALLBACK_URL`, dan opsional `MYSUKA_JWKS_URL`.
3. Jalankan pemeriksa terhadap **staging layanan sendiri** (dan di CI):
   ```bash
   node microapp-kit/conformance/check-service.mjs --base https://mysuka.web.id --service campusfix \
     --issuer https://mysuka.web.id --jwks-url https://mysuka.web.id/.well-known/jwks.json \
     --widget --backchannel /campusfix/api/backchannel-logout --foreign-token-env FOREIGN_WIDGET_TOKEN \
     --secret-env MYSUKA_CLIENT_SECRET --yes
   ```

## Syarat Wajib (Semua Layanan)
| # | Syarat | Diuji |
|---|---|---|
| 1 | `/sso-start` membangkitkan `state` + PKCE `S256`; `/sso-callback` memvalidasi `state` dan menukar `code` + `code_verifier` + `redirect_uri` di backend | T06–T08, kit |
| 2 | JWT: alg `RS256` + `kid` JWKS, `iss`, `aud` = `client_id`, `typ="mysuka_sso"`, `service_id`, `sub` UUID, `profile.status == "active"`, umur <= 60 dtk, `jti` sekali pakai | T02–T05, kit |
| 3 | `client_secret` hanya di backend/secret manager dan unik antar-layanan; tidak di repo, bundel, atau log | T21, `check-secrets` |
| 4 | Sesi lokal baru setiap login dengan `auth_source` ditetapkan backend; cookie `__Host-` (atau `__Secure-<svc>_`), `HttpOnly`, `Secure`, `SameSite=Lax`, **tanpa `Domain`** | T23, kit |
| 5 | Back-channel logout menerima `typ="mysuka_backchannel_logout"` dan hanya mencabut sesi `auth_source="mysuka"` secara idempoten | T10, kit |
| 6 | Widget: identitas hanya dari `sub` token `typ="mysuka_widget"`; abaikan `user_id` klien (anti-IDOR) | T01–T05 |
| 7 | Tidak ada open redirect (`next`/`returnTo` hanya path internal di bawah `/<service>/`) | T09, `safe_next` |
| 8 | Header: `nosniff`, anti-framing, `Referrer-Policy`, HSTS, CSP tanpa `unsafe-eval` | T11–T17 |
| 9 | CORS tidak memantulkan origin asing; tanpa wildcard berkredensial | T11 |
| 10 | `.env`, `.git`, kunci service account tidak terpapar; galat tanpa stack trace | T20, T22 |
| 11 | Sinkronisasi idle timeout via `CentralSessionSync` (`/api/sso/session/check` non-sliding & `/api/sso/session/activity` throttled) | kit |
| 12 | Jalankan >1 instance: ganti `MemoryReplayCache` dengan `RedisReplayCache` | kit |

## Per Layanan
- **SISKA**: origin terpisah (`https://siska.mysuka.web.id`), `--sensitive`, tanpa access log, tanpa Service Worker untuk data pengaduan; alur anonim mandiri dipisah dari SSO.
- **PaaS**: sandbox mahasiswa wajib pada origin terpisah (`*.sandbox.mysuka.web.id`), kontainer terisolasi.
- **TERAS-SC**: integrasi memakai Pola A (`mysuka_user_id` + `auth_source`) tanpa menimpa `local_role`.
- **Box Archive / CampusFix / SukaKetemu**: validasi unggahan server-side, `Content-Disposition: attachment` pada unduhan pengguna.
