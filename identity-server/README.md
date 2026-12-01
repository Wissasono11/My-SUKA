# My-SUKA Identity Directory — deployment runbook

## Arsitektur
Container `identity-api` dan `identity-db` berjalan pada VM yang sama dengan My-SUKA, tetapi terpisah dari portal. PostgreSQL hanya `expose` di jaringan Docker; tidak ada port host. Google OIDC dan login password NIM/NIP tersedia sebagai dua metode autentikasi. Identity Directory menjadi sumber kebenaran profil, role, status, serta verifikasi password lokal (hash Argon2id).

## 1. Provision Ubuntu 24.04
```bash
sudo apt update && sudo apt full-upgrade -y
sudo apt install -y ca-certificates curl ufw fail2ban unattended-upgrades
sudo adduser deploy && sudo usermod -aG sudo deploy
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```
Gunakan SSH key, uji login key sebelum mematikan password login, dan batasi SSH ke IP admin jika memungkinkan. Jangan membuka port 5432, 6379, 8000, atau 8100. Docker dapat melewati aturan UFW untuk port container yang dipublikasikan; compose ini sengaja tidak memakai `ports` untuk database/API.

## 2. Install Docker Engine resmi
Ikuti [Docker Engine Ubuntu install](https://docs.docker.com/engine/install/ubuntu/). Ringkasan repository APT:
```bash
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
. /etc/os-release
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $VERSION_CODENAME stable" | sudo tee /etc/apt/sources.list.d/docker.list >/dev/null
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker
sudo docker run --rm hello-world
docker compose version
```
Akses grup `docker` setara root; jangan memberikannya ke akun yang tidak dipercaya.

## 3. Secrets
Di root repo:
```bash
cp .env.example .env.production
chmod 600 .env.production
openssl rand -hex 32
```
Generate secret terpisah untuk PostgreSQL, `IDENTITY_LOOKUP_API_KEY`, `IDENTITY_ADMIN_API_KEY`, Redis, dan `IDENTITY_HMAC_SECRET`. Set `IDENTITY_API_KEY` sama persis dengan lookup key. Jangan commit `.env.production`. Lengkapi domain portal, Google OAuth, `APP_BASE_URL`, `SITE_ADDRESS`, kunci RS256, dan rahasia layanan SSO yang sudah diwajibkan oleh konfigurasi My-SUKA.

## 4. Build dan start
```bash
docker compose --env-file .env.production -f infra/docker-compose.yml config --quiet
docker compose --env-file .env.production -f infra/docker-compose.yml up -d --build
docker compose --env-file .env.production -f infra/docker-compose.yml exec identity-api python -m app.migrate
docker compose --env-file .env.production -f infra/docker-compose.yml ps
```
Pastikan `identity-db`, `identity-api`, `portal-api`, `redis`, dan `portal-web` sehat. Caddy tetap menangani TLS domain My-SUKA; Identity API tidak memerlukan domain publik.

## 5. Seeder development saja
Dummy tidak dapat login Google karena memakai `example.test`. Jangan jalankan seeder di production.
```bash
docker compose --env-file .env.development -f infra/docker-compose.yml exec -e ENV=development -e ALLOW_DUMMY_SEED=1 identity-api python -m scripts.seed_users
```
Menghasilkan 100 data idempotent: 70 mahasiswa, 15 dosen, 10 staf, 5 admin. 90 ACTIVE, 7 INACTIVE, 3 SUSPENDED. Semua `is_dummy=true` dan memiliki hash password Argon2id. Password default development: `MySuka@2026!`; dapat diganti melalui `DUMMY_USER_PASSWORD`. Hanya 90 akun ACTIVE yang dapat login. Jangan gunakan kredensial ini di production.
Untuk menghapus hanya dummy:
```bash
docker compose --env-file .env.development -f infra/docker-compose.yml exec -e CONFIRM_DELETE_DUMMY=YES identity-api python -m scripts.clear_dummy_users
```

## 6. API dan hak akses
- `POST /internal/v1/identity/resolve`: lookup email, hanya `IDENTITY_LOOKUP_API_KEY`; hanya mengembalikan pengguna ACTIVE.\n- `POST /internal/v1/identity/authenticate`: verifikasi identifier (email/NIM/NIP) dan password, hanya `IDENTITY_LOOKUP_API_KEY`; respons tidak pernah memuat hash password.
- `GET /internal/v1/users`: daftar dengan pagination/filter, hanya `IDENTITY_ADMIN_API_KEY`.
- `POST /internal/v1/users`: membuat pengguna, hanya admin key.
- `PATCH /internal/v1/users/{uuid}`: memperbarui profil/status, hanya admin key.
- `GET /healthz`: healthcheck internal tanpa detail database.

Contoh lookup dari container portal-api:
```bash
docker compose --env-file .env.production -f infra/docker-compose.yml exec portal-api python -c 'import os,urllib.request; r=urllib.request.Request(os.environ["IDENTITY_API_URL"]+"/healthz"); print(urllib.request.urlopen(r).read().decode())'
```

## 7. Backup dan restore
Backup logical ke file lokal dengan permission terbatas, lalu kirim terenkripsi ke storage off-host:
```bash
sudo install -d -m 0700 /var/backups/mysuka
umask 077
docker compose --env-file .env.production -f infra/docker-compose.yml exec -T identity-db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > /var/backups/mysuka/identity-$(date +%F-%H%M).dump
```
Lakukan restore test ke database terpisah secara berkala. Jangan restore ke database aktif tanpa maintenance window dan backup pre-restore. Simpan encryption key terpisah dari backup.

## 8. Checklist produksi
- [ ] DNS domain portal dan TLS Caddy aktif; Google redirect URI `https://DOMAIN/api/sso/callback`.
- [ ] Semua secret berbeda, kuat, dan file env permission 0600.
- [ ] Port DB/API/Redis tidak dipublikasikan.
- [ ] Migration berhasil; data kampus asli diimpor dan diverifikasi.
- [ ] Tidak ada data dummy di production.
- [ ] Uji akun ACTIVE, INACTIVE, SUSPENDED, tidak terdaftar, key salah, API timeout.
- [ ] Backup off-host terenkripsi dan restore test berhasil.
- [ ] Pantau audit admin; jangan log Authorization, email lengkap, NIM/NIP, atau payload identitas.

## Integrasi SSO
Saat Google OIDC callback berhasil, My-SUKA mengirim email terverifikasi ke Identity API. UUID database menjadi `campus_id` permanen, lalu My-SUKA membentuk opaque HMAC ID yang sudah dipakai sistem. Role tidak lagi ditebak dari domain email. Login gagal tertutup saat API tidak tersedia atau akun tidak terdaftar/tidak aktif. SISKA tetap memperoleh klaim minimal melalui `PRIVACY_SERVICES`.

## Login password (development dan production setelah data kredensial disiapkan)

Login form My-SUKA menerima email/NIM/NIP dan password. Browser mengirim ke Next.js BFF `/api/auth/password`, yang meneruskan permintaan ke Portal API `POST /api/sso/password`. Portal API memeriksa Origin, menerapkan rate limit per IP dan identifier, lalu memanggil Identity Directory melalui jaringan Docker privat. Jika berhasil, Portal API menerbitkan cookie sesi `HttpOnly`; password tidak disimpan di Portal API dan hash tidak pernah dikirim ke browser.

Kolom `password_hash` nullable agar akun kampus yang belum memiliki password lokal tetap dapat menggunakan Google SSO. Pengguna riil perlu diberi kredensial melalui proses administrasi/reset password yang terkontrol; jangan menjalankan seeder dummy pada database production.
