export type ServiceId = "sukaketemu" | "campusfix" | "siska" | "archive" | "paas" | "terassc";

export interface Service {
  id: ServiceId;
  name: string;
  title: string;
  description: string;
  href: string;
  /** SISKA dikecualikan dari widget demi kerahasiaan penyintas (kontrak 4.1). */
  widget: boolean;
  originEnv: string;
  /** Sinkronkan dengan konfigurasi aktif backend (SSO_SERVICE_ENABLED_*). */
  enabled: boolean;
}

export const SERVICES: readonly Service[] = [
  { id: "sukaketemu", name: "SukaKetemu", title: "Pencarian & Pelaporan Barang", description: "Temukan dan laporkan barang hilang atau ditemukan di lingkungan kampus.", href: "/sukaketemu", widget: true, originEnv: "SUKAKETEMU_ORIGIN", enabled: false },
  { id: "campusfix", name: "CampusFix", title: "Pelaporan Kerusakan Fasilitas", description: "Laporkan kerusakan fasilitas kampus agar dapat segera ditindaklanjuti.", href: "/campusfix", widget: true, originEnv: "CAMPUSFIX_ORIGIN", enabled: false },
  { id: "siska", name: "SISKA", title: "Layanan Pengaduan & Perlindungan", description: "Akses layanan pengaduan kekerasan seksual dengan mengutamakan privasi.", href: "/siska", widget: false, originEnv: "SISKA_ORIGIN", enabled: true },
  { id: "archive", name: "Box Archive", title: "Akses Materi & Arsip Akademik", description: "Temukan dan unduh materi serta arsip untuk mendukung kegiatan belajar mengajar.", href: "/archive", widget: true, originEnv: "ARCHIVE_ORIGIN", enabled: false },
  { id: "paas", name: "PaaS", title: "Manajemen Praktikum & Lingkungan Uji Coba", description: "Kelola kebutuhan praktikum dan lingkungan uji coba dalam satu tempat.", href: "/paas", widget: true, originEnv: "PAAS_ORIGIN", enabled: false },
  { id: "terassc", name: "TERAS-SC", title: "Reservasi Ruang Student Center", description: "Temukan ruang, cek jadwal, dan ajukan pinjaman secara terintegrasi.", href: "/terassc", widget: false, originEnv: "TERASSC_ORIGIN", enabled: true },
] as const;
