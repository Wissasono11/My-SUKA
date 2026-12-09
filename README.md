<div align="center">
  <img src="src/assets/svg/mysuka.svg" alt="Logo My-SUKA" width="84" height="84" />
  <h1>My-SUKA Portal</h1>
  <p>
    Gerbang tunggal (<em>superapp portal</em>) untuk layanan digital civitas akademika UIN Sunan Kalijaga — menyatukan autentikasi SSO, navigasi lintas aplikasi, dan design system dalam satu ekosistem.
  </p>
  <p>
    <a href="#ekosistem-layanan">Layanan</a> •
    <a href="#tech-stack">Tech Stack</a> •
    <a href="#tim--pembagian-peran">Tim &amp; Peran</a> •
    <a href="#arsitektur">Arsitektur</a> •
    <a href="#setup-lokal">Setup Lokal</a> •
    <a href="./docs/">Dokumentasi</a>
  </p>
</div>

---

## Ekosistem Layanan

Portal menghubungkan 6 layanan independen sesuai **Kontrak SSO Final v1.1.0**:

| Layanan | ID | Path / Origin | Fungsi |
| :--- | :--- | :--- | :--- |
| **SISKA** | `siska` | `/siska` | Layanan pengaduan dan perlindungan (isolasi ketat &amp; dukungan pelapor anonim) |
| **CampusFix** | `campusfix` | `/campusfix` | Pelaporan dan pelacakan kerusakan fasilitas kampus |
| **SukaKetemu** | `sukaketemu` | `/sukaketemu` | Pencarian dan pelaporan barang hilang/temu |
| **TERAS-SC** | `terassc` | `/terassc` | Administrasi dan operasional Student Center |
| **Box Archive** | `archive` | `/archive` | Manajemen materi dan arsip akademik |
| **PaaS** | `paas` | `/paas` | Manajemen praktikum dan lingkungan kontainer |

---

## Tech Stack

<div align="center">
  <img src="https://skillicons.dev/icons?i=nextjs,react,ts,tailwind,nodejs,python,fastapi,postgres,docker,githubactions" alt="Next.js, React, TypeScript, Tailwind CSS, Node.js, Python, FastAPI, PostgreSQL, Docker, GitHub Actions" />
</div>

---

## Tim &amp; Pembagian Peran

| Nama | Peran | Fokus &amp; Tanggung Jawab Utama |
| :--- | :--- | :--- |
| **Bayu** | **Project Manager &amp; Frontend Lead** | Memimpin koordinasi teknis lintas tim layanan mitra, penyusunan kontrak integrasi (SSO, context-aware theming, dan standar adopsi micro-app), serta mengawal pengembangan antarmuka Portal Web (Next.js App Router, React, TypeScript), design system, komponen navigasi bersama (<superapp-navbar>), dan jaminan kualitas rilis ekosistem My-SUKA. |
| **Hannah** | **UI/UX &amp; Design System Lead** | Perancangan antarmuka Portal Utama (Login, Katalog, Dashboard, Profil), penyusunan Design System, dan pengujian UAT ([Figma](https://www.figma.com/design/27qAYGDZ57f8ROJE6HzU9H/SuperApp-UIN?node-id=4-59&p=f&t=PMufsC75nBhae4C7-0)). |
| **Zamroni** | **Backend Lead &amp; CI/CD Lead** | Merancang dan mengimplementasikan arsitektur autentikasi terpusat (SSO/OIDC dengan Authorization Code + PKCE S256 dan JWT RS256/JWKS), direktori identitas terpusat (identity-server berbasis PostgreSQL), layanan portal-api (FastAPI) beserta agregator widget BFF, serta SDK integrasi (microapp-kit) dan suite pengujian keamanan untuk menghubungkan seluruh layanan mitra dalam ekosistem My-SUKA. |
| **Chairul** | **Frontend (Support)** | Membantu Frontend Lead dalam mengimplementasikan komponen dan fungsionalitas frontend, serta membantu dalam pengembangan fitur-fitur baru Portal Utama, katalog layanan, dashboard, profil pengguna, dan komponen navigasi lintas layanan. |
| **Salman** | **Tester** | Melakukan pengujian fungsionalitas dan keamanan aplikasi, serta membantu dalam pengembangan fitur-fitur baru Portal Utama, katalog layanan, dashboard, profil pengguna, dan komponen navigasi lintas layanan. |

---

## Arsitektur

<p align="center">
  <img src="./docs/architecture.svg" alt="Diagram Arsitektur My-SUKA Portal" width="100%" />
</p>

| Komponen | Teknologi | Peran |
| :--- | :--- | :--- |
| **Portal Web** | Next.js 15, React 19, TypeScript, Tailwind CSS | Halaman publik, dashboard, verifikasi sesi JWKS, navigasi, dan widget |
| **Portal API** | Python 3.12, FastAPI, PyJWT, HTTPX | Google OIDC, penerbitan JWT RS256, JWKS, silent launch, back-channel logout, dan agregasi widget |
| **Edge / VPS** | Caddy 2, Docker Compose | TLS otomatis, routing origin, header keamanan, dan pembersihan cookie portal |
| **Navbar Bersama** | Web Component / Shadow DOM | Navigasi lintas layanan melalui `/assets/superapp-navbar.js` |
| **Design System** | `design-system/build.mjs` + `tokens.json` | Generator token CSS (`--ms-*`), TypeScript, Dart, dan audit kontras WCAG AA |
| **Micro-app Kit** | Python &amp; Node.js SDK (`microapp-kit/`) | Helper PKCE S256, verifikasi handoff JWT, replay cache, dan conformance checker |

---

## Struktur Repository

```text
src/
  app/                 Halaman App Router: beranda, login, dashboard, layanan, laporan
  components/          Header, footer, kartu, dan ikon layanan
  lib/                 Konfigurasi layanan, sesi, JWT, widget, dan redirect aman
  middleware.ts        Stripping cookie portal sebelum request diteruskan ke micro-app
portal-api/
  app/                 API FastAPI: SSO, identitas, kunci RS256, token, dan widget
  tests/               Suite pytest untuk API, keamanan, identitas, dan widget
design-system/         Sumber tokens.json dan generator token lintas frontend
navbar/                Implementasi komponen <superapp-navbar>
microapp-kit/          SDK Python & Node.js + conformance checker untuk 6 layanan
scripts/               Build navbar, audit secrets, dan mock upstream
public/assets/         Aset bersama, bundle navbar, dan tokens.css hasil build
infra/                 Docker Compose produksi dan Caddyfile
docs/                  Kontrak SSO v1.1.0, adopsi micro-app, identitas, dan panduan deploy
tests/                 Suite test Node/TypeScript untuk cookie, navbar, token, dan JWKS
```

---

## Alur Singkat Sistem

1. **Login Portal:** Pengguna masuk lewat `/api/sso/login` (Google OIDC + `state`, `nonce`, PKCE) → `portal-api` menerbitkan cookie sesi `HttpOnly` bertanda tangan `RS256` → Next.js memverifikasi via JWKS tanpa menyimpan private key.
2. **Launch ke Layanan (PKCE S256):** Dashboard memanggil `/api/sso/launch?app=<service>` → micro-app membuat `state` + `code_challenge` → `portal-api` mengecek status `active` di `identity-server` dan mengirim kode sekali pakai (maks 30 detik) → micro-app menukar kode via `POST /api/sso/exchange` menjadi Handoff JWT 60 detik (`typ="mysuka_sso"`, `sub` UUID global).
3. **Dashboard Widget:** `/api/widget/summary` mengambil ringkasan tiap layanan secara paralel (timeout 1,5 detik, cache in-memory 45 detik). SISKA sengaja dikecualikan.

> Detail kontrak lengkap tersedia di [`docs/KONTRAK-SSO-v1.1.0.md`](./docs/KONTRAK-SSO-v1.1.0.md), [`docs/ADOPSI-MICROAPP.md`](./docs/ADOPSI-MICROAPP.md), dan [`docs/IDENTITAS-DAN-DATA-PENGGUNA.md`](./docs/IDENTITAS-DAN-DATA-PENGGUNA.md).

---

## Setup Lokal

### Prasyarat
- **Node.js** `20.9+` (Docker memakai Node 22)
- **Python** `3.12+`

### 1. Konfigurasi Environment
```bash
cp .env.example .env.local
```

Variabel minimal untuk development (`DEV_LOGIN=1` tidak memerlukan kredensial Google OAuth):
```env
ENV=development
APP_BASE_URL=http://localhost:3000
SSO_ISSUER=http://localhost:3000
API_ORIGIN=http://127.0.0.1:8000
SSO_JWKS_URL=http://127.0.0.1:8000/.well-known/jwks.json
DEV_LOGIN=1
```

### 2. Instal &amp; Jalankan
```bash
npm install
npm run api:install

# Terminal 1 — Backend API
npm run api:dev

# Terminal 2 — Frontend Portal
npm run dev
```
Buka `http://localhost:3000`.

---

## Perintah Pengembangan

| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev` | Build aset lalu jalankan Next.js dev server |
| `npm run build` | Cek secrets, validasi &amp; build aset, lalu build Next.js produksi |
| `npm run lint` | Jalankan ESLint di seluruh workspace |
| `npm run typecheck` | Pemeriksaan TypeScript (`tsc --noEmit`) |
| `npm run test` | Jalankan unit/integration test Node (`tests/*.test.ts`) |
| `npm run kit:test` | Jalankan test `microapp-kit` &amp; conformance checker |
| `npm run api:test` | Jalankan `pytest` pada `portal-api/tests` |
| `npm run quality` | Jalankan seluruh pemeriksaan (secrets, assets, typecheck, tests, build) |
| `npm run assets` | Build `tokens.css` / `tokens.ts` / `tokens.dart` dan bundle `<superapp-navbar>` |
| `npm run assets:check` | Pastikan hasil build aset sinkron dengan sumber |

---

## Deployment &amp; Keamanan

- **Deployment VPS:** Gunakan `infra/docker-compose.yml` dan `infra/Caddyfile` (validasi dengan `caddy validate --config infra/Caddyfile --adapter caddyfile`). Panduan lengkap ada di [`docs/DEPLOY-VPS.md`](./docs/DEPLOY-VPS.md).
- **Keamanan inti:** Cookie sesi `HttpOnly; SameSite=Lax; Secure` (`__Host-mysuka_session`), JWT `RS256` dengan validasi `jti` anti-replay, isolasi origin terpisah untuk SISKA, CSP/HSTS/`X-Frame-Options: DENY` oleh Next/Caddy, serta pemisahan private key hanya di `portal-api`.

---

## Kontribusi

1. Pastikan `npm run quality` dan `npm run lint` lulus sebelum membuka PR.
2. Jalankan `npm run assets:check` setiap kali mengubah `design-system/tokens.json` atau `navbar/`.
3. Ikuti panduan [`docs/ADOPSI-MICROAPP.md`](./docs/ADOPSI-MICROAPP.md) saat mengintegrasikan atau memperbarui micro-app.
