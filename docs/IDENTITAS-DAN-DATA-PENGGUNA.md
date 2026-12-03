# Identitas dan Data Pengguna Lintas Layanan (Kontrak v1.1.0)

## Prinsip Utama
1. **Sumber kebenaran identitas berada di `identity-server` (PostgreSQL)**: tabel `users` menyimpan `id` (UUID), `nim_nip` (nullable), `email`, `name`, `role`, `faculty`, `department`, `status` (`active` | `inactive` | `suspended`), `photo_url`, dan `is_dummy`.
2. **Standar `sub` global**: seluruh Handoff JWT (`typ="mysuka_sso"`) dan Back-Channel Logout JWT (`typ="mysuka_backchannel_logout"`) menggunakan `sub` = UUID `users.id` yang stabil di keenam layanan (termasuk pengguna terautentikasi SISKA; pelapor anonim SISKA tidak melewati SSO).
3. **Microapp owns authorization**: peran operasional lokal microapp (`USER`, `PETUGAS`, `ADMIN`, `REVIEWER`) dikelola lokal di masing-masing microapp dan tidak ditimpa saat login SSO berikutnya.

## Pola Pemetaan Database Microapp (Kontrak § 7)

### Pola A — Menambahkan Kolom pada Tabel `users` Eksisting
Cocok untuk layanan yang sudah memiliki tabel pengguna (mis. `TERAS-SC`, `CampusFix`, `SukaKetemu`):

```sql
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS mysuka_user_id UUID UNIQUE,
  ADD COLUMN IF NOT EXISTS auth_source VARCHAR(30) NOT NULL DEFAULT 'local';
```

### Pola B — Tabel Pemetaan Terpisah (`service_users`)
Cocok untuk layanan yang ingin memisahkan data profil SSO dari tabel internal atau menyimpan beberapa penyedia identitas:

```sql
CREATE TABLE IF NOT EXISTS service_users (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mysuka_user_id UUID NOT NULL UNIQUE,
  local_user_id  TEXT NOT NULL,
  auth_source    VARCHAR(30) NOT NULL DEFAULT 'mysuka',
  email          TEXT,
  display_name   TEXT,
  local_role     TEXT NOT NULL DEFAULT 'USER',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

## 10 Invarian Pemetaan (§ 7.3)
1. Kunci tautan kanonis adalah `mysuka_user_id` (`claims.sub`, bertipe UUID); jangan memakai `email` atau `nim_nip` sebagai primary key permanen.
2. Tolak token jika `profile.status !== "active"`.
3. Nilai `auth_source` ditetapkan oleh backend microapp (`"mysuka"` saat melalui `/sso-callback`, `"local"` saat login lokal petugas), bukan dari input browser.
4. JIT provisioning hanya membuat/memperbarui data profil (`name`, `email`, `nim_nip`, `photo_url`) dan **tidak pernah menimpa `local_role`** akun yang sudah ada.
5. Pengguna baru hasil JIT provisioning mendapat peran lokal terendah (`USER` / default non-istimewa), bukan `ADMIN`.
6. Penautan otomatis ke akun lokal lama berdasarkan `email` hanya boleh dilakukan jika email sudah terverifikasi dan tidak menimpa akun `ADMIN` secara diam-diam.
7. Sesi lokal hasil SSO wajib menyimpan `portal_sid` (`claims.sid`) dan `sub` agar back-channel logout dan `/api/sso/session/check` dapat bekerja.
8. Back-channel logout hanya mencabut sesi dengan `auth_source = "mysuka"` dan tidak boleh mencabut sesi petugas lokal (`auth_source = "local"`).
9. Untuk akun tanpa NIM/NIP (`nim_nip = NULL`), UI layanan wajib menanganinya dengan aman tanpa gagal validasi.
10. Data profil di microapp disinkronkan secara oportunistik setiap login SSO baru atau saat sesi dibuka kembali.
