# Deployment My-SUKA di jaringan kampus

Dokumen ini menambahkan mode LAN tanpa mengubah konfigurasi deployment publik:

- `infra/docker-compose.yml` tetap menjadi Compose utama.
- `infra/docker-compose.lan.yml` hanya mengganti konfigurasi Caddy.
- `infra/Caddyfile.lan` memakai TLS internal Caddy untuk hostname privat.
- `ENV=production` tetap aktif; cookie `__Host-`, validasi startup, dan kontrol keamanan tidak dilonggarkan.

## 1. Topologi

```text
PC server / PC praktikum / laptop / ponsel
                  |
             LAN / Wi-Fi kampus
                  |
       mysuka.home.arpa :443
                  |
              Caddy
          /       |       \
      Portal    Portal    Micro-app
       Web       API      upstream
                  |
            Identity API
                  |
        PostgreSQL + Redis
```

SISKA tetap memakai origin terpisah `siska.mysuka.home.arpa` untuk mempertahankan batas Same-Origin.

## 2. Prasyarat jaringan

1. Server Ubuntu mempunyai IP LAN tetap atau DHCP reservation.
2. DNS internal kampus memiliki dua record A:
   - `mysuka.home.arpa` -> IP LAN server.
   - `siska.mysuka.home.arpa` -> IP LAN server.
3. Jika DNS internal belum tersedia, tambahkan kedua hostname tersebut ke file `hosts` setiap perangkat klien. Ini hanya cocok untuk uji coba terbatas.
4. Port TCP 80 dan 443 pada server hanya boleh diakses dari subnet LAN kampus. Jangan membuat port forwarding dari router ke server.
5. Pastikan semua perangkat klien benar-benar dapat menjangkau IP server (VLAN/isolasi Wi-Fi kampus dapat membatasi komunikasi antarklien).

Contoh IP `192.168.202.3` hanya boleh dipakai jika masih merupakan IP server saat deployment.

## 3. Konfigurasi environment

Pertahankan seluruh secret yang sudah ada di `.env.production`. Ubah nilai URL/origin berikut sesuai lingkungan:

```env
ENV=production
APP_BASE_URL=https://mysuka.home.arpa
SSO_ISSUER=https://mysuka.home.arpa

SISKA_PUBLIC_HOST=siska.mysuka.home.arpa
SISKA_PUBLIC_ORIGIN=https://siska.mysuka.home.arpa

# Setiap upstream harus benar-benar dapat dijangkau dari container Caddy.
# Jika micro-app berjalan di host Ubuntu, gunakan alamat host/port yang dapat dijangkau container.
SUKAKETEMU_ORIGIN=http://HOST_UPSTREAM:PORT
CAMPUSFIX_ORIGIN=http://HOST_UPSTREAM:PORT
ARCHIVE_ORIGIN=http://HOST_UPSTREAM:PORT
PAAS_ORIGIN=http://HOST_UPSTREAM:PORT
TERASSC_ORIGIN=http://HOST_UPSTREAM:PORT
SISKA_ORIGIN=http://HOST_UPSTREAM:PORT
```

Jangan menyalin placeholder `HOST_UPSTREAM:PORT` secara literal. Isi sesuai port aplikasi sebenarnya. Repository portal saat ini tidak mendefinisikan container untuk semua micro-app; masing-masing upstream harus sudah berjalan dan dapat dijangkau Caddy.

Jangan menghapus atau mengganti `POSTGRES_PASSWORD`, `REDIS_PASSWORD`, `IDENTITY_LOOKUP_API_KEY`, `IDENTITY_ADMIN_API_KEY`, `IDENTITY_HMAC_SECRET`, `SSO_PRIVATE_KEY_PEM`, maupun secret client SSO yang sudah digunakan.

## 4. Validasi dan jalankan

Jalankan dari root repository:

```bash
# Periksa hasil gabungan Compose tanpa menjalankan container.
docker compose \
  --env-file .env.production \
  -f infra/docker-compose.yml \
  -f infra/docker-compose.lan.yml \
  config -q

# Jalankan stack LAN.
docker compose \
  --env-file .env.production \
  -f infra/docker-compose.yml \
  -f infra/docker-compose.lan.yml \
  up -d --build

docker compose \
  --env-file .env.production \
  -f infra/docker-compose.yml \
  -f infra/docker-compose.lan.yml \
  ps
```

Pastikan portal-api, identity-api, identity-db, redis, portal-web, dan caddy sehat/berjalan sebelum menguji browser.

## 5. Distribusikan root CA Caddy

`tls internal` membuat sertifikat yang hanya dipercaya perangkat yang mempercayai root CA Caddy. Ambil sertifikat publik root CA dari container:

```bash
CID=$(docker compose \
  --env-file .env.production \
  -f infra/docker-compose.yml \
  -f infra/docker-compose.lan.yml \
  ps -q caddy)

docker cp "$CID:/data/caddy/pki/authorities/local/root.crt" ./caddy-local-root.crt
```

Salin `caddy-local-root.crt` ke perangkat kampus melalui kanal administrasi yang aman, lalu pasang sebagai CA tepercaya sesuai sistem operasi/browser. File ini adalah sertifikat publik; **jangan pernah menyalin atau membagikan `root.key`**.

Simpan backup root CA privat secara terpisah dan terbatas. Volume `caddy_data` harus dipertahankan agar Caddy tidak membuat CA baru yang menyebabkan perangkat kehilangan kepercayaan.

## 6. Firewall

Tentukan subnet kampus yang benar terlebih dahulu. Contoh berikut hanya ilustrasi untuk subnet `192.168.202.0/24`:

```bash
sudo ufw allow from 192.168.202.0/24 to any port 80 proto tcp
sudo ufw allow from 192.168.202.0/24 to any port 443 proto tcp
sudo ufw status numbered
```

Jangan jalankan contoh tersebut sebelum memastikan subnet aktual dan kebijakan firewall server. Pastikan tidak ada aturan lebih luas yang membuka port 80/443 ke internet.

Database, Redis, Identity API, Portal API, dan Portal Web tetap hanya berada di jaringan Docker internal; jangan menambahkan `ports` untuk layanan-layanan tersebut.

## 7. Pemeriksaan

```bash
curl -kI https://mysuka.home.arpa
curl -k https://mysuka.home.arpa/.well-known/jwks.json
curl -kI https://mysuka.home.arpa/healthz
curl -kI https://siska.mysuka.home.arpa/siska/
```

Ekspektasi:

- Portal merespons melalui Caddy.
- JWKS dapat dibaca dan tidak memuat private key.
- `/healthz` dari sisi klien mendapat 404; healthcheck tetap dilakukan dari jaringan internal Docker.
- SISKA hanya tersedia melalui hostname SISKA dan mengirim `Cache-Control: no-store`.
- Browser tanpa root CA akan menampilkan peringatan sertifikat; selesaikan trust CA, jangan menonaktifkan validasi TLS.

Setelah root CA terpasang, ulangi tes tanpa `-k` dari perangkat klien.

## 8. Catatan penting autentikasi Google

Konfigurasi ini mengaktifkan HTTPS internal untuk `mysuka.home.arpa`, tetapi **belum menjamin Google OAuth dapat dipakai dengan hostname tersebut**. Google OAuth membutuhkan redirect URI dan konfigurasi domain yang memenuhi kebijakan Google; domain privat `.home.arpa` bukan domain kampus yang dapat diverifikasi sebagai domain milik organisasi.

Sebelum mengaktifkan login Google, verifikasi redirect URI pada Google Cloud Console. Untuk produksi kampus, pilihan yang lebih tepat adalah hostname di domain resmi kampus (mis. subdomain yang dikelola institusi), DNS internal yang mengarah ke IP LAN server, dan sertifikat TLS tepercaya yang diterbitkan untuk domain tersebut. Sertifikat publik dapat diperoleh dengan metode DNS-01 tanpa membuka server ke internet, jika pengelola domain menyediakan akses DNS yang diperlukan.

Jangan mengubah `ENV=production` menjadi `development` untuk mengatasi masalah OAuth atau sertifikat. Jika autentikasi password melalui Identity API menjadi metode login yang dipilih, uji alur password dan sesi secara terpisah.

## 9. Batas cakupan

Overlay ini menyiapkan edge portal untuk jaringan kampus. Ia tidak otomatis memindahkan atau menjalankan micro-app ke Ubuntu. Setiap micro-app tetap harus dideploy, diuji, dan dihubungkan melalui nilai `*_ORIGIN` yang dapat dijangkau dari Caddy. Jangan menganggap layanan sudah lokal hanya karena portal dapat dibuka.

Konfigurasi publik `infra/Caddyfile` dan `infra/docker-compose.yml` tidak dihapus atau ditimpa. Untuk kembali ke konfigurasi utama, jalankan Compose tanpa `-f infra/docker-compose.lan.yml`.
