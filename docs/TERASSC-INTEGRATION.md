# Integrasi TERAS-SC ke My-SUKA (Kontrak SSO v1.1.0)

TERAS-SC (`terassc`) terdaftar sebagai salah satu dari 6 layanan resmi pada portal My-SUKA (`https://mysuka.web.id/terassc`).

## 1. Environment Variable di Portal
```env
TERASSC_ORIGIN=https://terassc.vercel.app
SSO_CLIENT_SECRET_TERASSC=<rahasia-unik-min-32-karakter>
TERASSC_BACKCHANNEL_LOGOUT_URL=https://mysuka.web.id/terassc/api/backchannel-logout
```
Isi `TERASSC_ORIGIN` dengan origin saja (tanpa `/terassc`, tanpa trailing slash). Untuk menonaktifkan peluncuran sementara tanpa deploy ulang, set `SSO_SERVICE_ENABLED_TERASSC=0`.

## 2. Alur Autentikasi SSO (Kontrak § 5 & § 7)
1. TERAS-SC menyediakan `GET /terassc/sso-start`, `GET /terassc/sso-callback`, dan `POST /terassc/api/backchannel-logout` menggunakan `microapp-kit/node/mysuka-sso.mjs` (atau kompatibel penuh).
2. Saat `sso-callback`, backend memvalidasi `state`, menukar `code` + `code_verifier` + `redirect_uri` di `POST https://mysuka.web.id/api/sso/exchange`, lalu memverifikasi Handoff JWT RS256 (`typ="mysuka_sso"`, `service_id="terassc"`, `sub` UUID, `profile.status="active"`).
3. Pemetaan akun menggunakan Pola A (`mysuka_user_id` + `auth_source="mysuka"`):
   - Tautkan berdasarkan `claims.sub` (atau tautan terverifikasi sekali pada migrasi awal).
   - Jangan menimpa `local_role` (`admin`/`user`) atau hash password lokal.
   - Akun baru hasil JIT provisioning mendapat peran lokal terendah (`user`).
4. Pasca-login, arahkan ke `/terassc/dashboard` dengan `<superapp-navbar active-app="terassc" auth-source="mysuka" ...>` yang menampilkan **Kembali ke My-SUKA** tanpa memanggil global logout.
5. Login petugas/admin lokal tetap didukung pada sesi ber-`auth_source="local"`, yang logout lokalnya tidak menyentuh sesi My-SUKA.

## 3. Widget Dashboard
`terassc` memiliki `widget: false` pada registry portal sehingga tidak memanggil `/terassc/api/widget/summary`.
