export type ReportCategory = "Kerusakan Fasilitas" | "Barang Hilang";
export type ReportStatus = "Baru" | "Diproses" | "Selesai";
export type ReportSort = "newest" | "oldest";

export interface ReportItem {
  id: string;
  code: string;
  title: string;
  description: string;
  fullDescription: string;
  category: ReportCategory;
  source: "CampusFix" | "SukaKetemu";
  status: ReportStatus;
  location: string;
  fullLocation: string;
  campusArea: string;
  dateLabel: string;
  reportedAt: string;
  timestamp: number;
  image: string;
  photoCaption: string;
  href: string;
}

export const STATUS_STYLE: Record<ReportStatus, { dot: string; text: string }> = {
  Baru: { dot: "bg-[#5e6e63]", text: "text-[#5e6e63]" },
  Diproses: { dot: "bg-[#1c5da8]", text: "text-[#1c5da8]" },
  Selesai: { dot: "bg-[#1b7a43]", text: "text-[#1b7a43]" },
};

export const CATEGORIES: readonly ("Semua" | ReportCategory)[] = [
  "Semua",
  "Kerusakan Fasilitas",
  "Barang Hilang",
];

const CAMPUS_AREA_DEFAULT = "Kampus 1 UIN Sunan Kalijaga Yogyakarta";

// ponytail: daftar statis sementara memakai foto lokal yang sudah ada hingga endpoint laporan tersedia.
export const REPORTS: readonly ReportItem[] = [
  {
    id: "meja-gedung-a",
    code: "#CF-2026-1184",
    title: "Meja kelas rusak di Gedung A",
    description:
      "Meja kuliah berbahan kayu mengalami patah pada sambungan kursi di ruang kuliah A-204, berpotensi membahayakan mahasiswa.",
    fullDescription:
      "Meja kuliah berbahan kayu dengan rangka besi pada baris kedua ruang kuliah FST-204 mengalami patah dan retak struktural pada sambungan penopang kursi. Kondisi ini menyebabkan dudukan tidak stabil dan berpotensi mencederai mahasiswa atau mengganggu kenyamanan proses belajar mengajar. Kerusakan telah terdokumentasi dan membutuhkan penggantian baut penyangga atau penggantian unit meja kursi kuliah baru oleh teknisi sarana dan prasarana.",
    category: "Kerusakan Fasilitas",
    source: "CampusFix",
    status: "Baru",
    location: "Gedung A, Ruang 204",
    fullLocation: "Gedung A (Fakultas Saintek), Lantai 2, Ruang A-204",
    campusArea: CAMPUS_AREA_DEFAULT,
    dateLabel: "28 Nov 2026",
    reportedAt: "28 November 2026, 09:42 WIB",
    timestamp: 20261128,
    image: "/assets/images/report-meja-rusak.png",
    photoCaption: "Dokumentasi Meja Kelas",
    href: "/api/sso/launch?app=campusfix",
  },
  {
    id: "tas-hitam-perpus",
    code: "#SK-2026-0412",
    title: "Tas hitam ditemukan di perpustakaan",
    description:
      "Ransel hitam merek Jansport tertinggal di meja baca lantai 2 perpustakaan pusat, telah diamankan di loker petugas.",
    fullDescription:
      "Ransel hitam merek Jansport ditemukan tertinggal di meja baca area timur lantai 2 Perpustakaan Pusat setelah jam layanan sore. Petugas perpustakaan telah mencatat dan mengamankan tas di loker barang temuan lantai 1. Pemilik dapat mengambil dengan menunjukkan KTM serta menyebutkan ciri isi tas.",
    category: "Barang Hilang",
    source: "SukaKetemu",
    status: "Diproses",
    location: "Perpustakaan Pusat Lt. 2",
    fullLocation: "Perpustakaan Pusat, Lantai 2, Area Baca Timur",
    campusArea: CAMPUS_AREA_DEFAULT,
    dateLabel: "27 Nov 2026",
    reportedAt: "27 November 2026, 16:15 WIB",
    timestamp: 20261127,
    image: "/assets/images/report-tas-hitam.png",
    photoCaption: "Dokumentasi Barang Temuan",
    href: "/api/sso/launch?app=sukaketemu",
  },
  {
    id: "saluran-air-ft",
    code: "#CF-2026-1179",
    title: "Saluran air mampet di area parkir FT",
    description:
      "Genangan air dan tumpukan sedimen menghambat aliran drainase utama area parkir timur FT, telah ditindaklanjuti.",
    fullDescription:
      "Genangan air hujan dan tumpukan dedaunan serta sedimen menghambat aliran drainase utama di sisi timur area parkir Fakultas Saintek. Tim sarana prasarana telah melakukan pembersihan gorong-gorong dan memastikan aliran air kembali lancar.",
    category: "Kerusakan Fasilitas",
    source: "CampusFix",
    status: "Selesai",
    location: "Parkir Timur FT",
    fullLocation: "Area Parkir Timur, Fakultas Saintek",
    campusArea: CAMPUS_AREA_DEFAULT,
    dateLabel: "25 Nov 2026",
    reportedAt: "25 November 2026, 13:20 WIB",
    timestamp: 20261125,
    image: "/assets/images/report-saluran-air.png",
    photoCaption: "Dokumentasi Saluran Drainase",
    href: "/api/sso/launch?app=campusfix",
  },
  {
    id: "ac-bocor-perpus",
    code: "#CF-2026-1175",
    title: "Unit AC bocor dan menetes di Ruang Baca",
    description:
      "AC split di ruang baca perpustakaan lantai 1 mengalami kebocoran air terus menerus dan membasahi karpet sekitar.",
    fullDescription:
      "Unit AC split pada dinding barat ruang baca lantai 1 Perpustakaan Pusat mengalami kebocoran air dari saluran pembuangan kondensasi sehingga membasahi area karpet di bawahnya. Laporan sedang ditangani teknisi pendingin ruangan.",
    category: "Kerusakan Fasilitas",
    source: "CampusFix",
    status: "Diproses",
    location: "Perpustakaan Lt. 1",
    fullLocation: "Perpustakaan Pusat, Lantai 1, Ruang Baca Barat",
    campusArea: CAMPUS_AREA_DEFAULT,
    dateLabel: "24 Nov 2026",
    reportedAt: "24 November 2026, 11:05 WIB",
    timestamp: 20261124,
    image: "/assets/images/report-meja-rusak.png",
    photoCaption: "Dokumentasi Unit AC",
    href: "/api/sso/launch?app=campusfix",
  },
  {
    id: "tumbler-gedung-b",
    code: "#SK-2026-0408",
    title: "Tumbler stainless silver tertinggal di kelas",
    description:
      "Botol minum tumbler bahan aluminium stainless ditemukan di meja baris ketiga bersama satu buah buku catatan.",
    fullDescription:
      "Botol minum tumbler warna silver berbahan stainless steel tertinggal di meja baris ketiga ruang kuliah B-102 bersama sebuah buku catatan bersampul polos. Barang saat ini dititipkan di meja informasi lantai 1 Gedung B.",
    category: "Barang Hilang",
    source: "SukaKetemu",
    status: "Baru",
    location: "Gedung B, Ruang B-102",
    fullLocation: "Gedung B, Lantai 1, Ruang Kuliah B-102",
    campusArea: CAMPUS_AREA_DEFAULT,
    dateLabel: "24 Nov 2026",
    reportedAt: "24 November 2026, 10:30 WIB",
    timestamp: 20261124,
    image: "/assets/images/report-tas-hitam.png",
    photoCaption: "Dokumentasi Tumbler Temuan",
    href: "/api/sso/launch?app=sukaketemu",
  },
  {
    id: "proyektor-fst-303",
    code: "#CF-2026-1168",
    title: "Braket proyektor LCD goyang dan kendur",
    description:
      "Penyangga proyektor gantung di plafon ruang kuliah FST 303 kendur dan perlu pengecekan teknisi segera.",
    fullDescription:
      "Baut pengunci pada braket proyektor gantung di plafon Lab Komputasi FST 303 terlihat kendur dan proyektor sedikit miring saat dinyalakan. Penjadwalan perbaikan oleh teknisi AV sedang berlangsung.",
    category: "Kerusakan Fasilitas",
    source: "CampusFix",
    status: "Diproses",
    location: "FST, Lab Komputasi 303",
    fullLocation: "Gedung Fakultas Saintek, Lantai 3, Lab Komputasi 303",
    campusArea: CAMPUS_AREA_DEFAULT,
    dateLabel: "22 Nov 2026",
    reportedAt: "22 November 2026, 14:10 WIB",
    timestamp: 20261122,
    image: "/assets/images/report-saluran-air.png",
    photoCaption: "Dokumentasi Proyektor LCD",
    href: "/api/sso/launch?app=campusfix",
  },
  {
    id: "lampu-koridor-c",
    code: "#CF-2026-1160",
    title: "Lampu koridor Gedung C padam",
    description:
      "Tiga titik lampu LED di lorong lantai 3 Gedung C tidak menyala saat sore hari sehingga area cukup gelap.",
    fullDescription:
      "Tiga titik lampu LED di sepanjang lorong timur lantai 3 Gedung C tidak menyala sejak dua hari terakhir. Pencahayaan menjadi kurang memadai saat perkuliahan sore hari dan memerlukan penggantian lampu.",
    category: "Kerusakan Fasilitas",
    source: "CampusFix",
    status: "Baru",
    location: "Gedung C, Lantai 3",
    fullLocation: "Gedung C, Lantai 3, Koridor Timur",
    campusArea: CAMPUS_AREA_DEFAULT,
    dateLabel: "20 Nov 2026",
    reportedAt: "20 November 2026, 17:05 WIB",
    timestamp: 20261120,
    image: "/assets/images/report-meja-rusak.png",
    photoCaption: "Dokumentasi Koridor Gedung C",
    href: "/api/sso/launch?app=campusfix",
  },
  {
    id: "kunci-motor-sc",
    code: "#SK-2026-0399",
    title: "Kunci motor ditemukan dekat Student Center",
    description:
      "Satu set kunci motor dengan gantungan biru ditemukan di bangku taman depan gedung Student Center.",
    fullDescription:
      "Satu set kunci sepeda motor dengan gantungan karet berwarna biru ditemukan di bangku taman depan Student Center dan telah diserahkan kembali kepada pemiliknya melalui pos keamanan.",
    category: "Barang Hilang",
    source: "SukaKetemu",
    status: "Selesai",
    location: "Student Center",
    fullLocation: "Taman Depan Gedung Student Center",
    campusArea: CAMPUS_AREA_DEFAULT,
    dateLabel: "19 Nov 2026",
    reportedAt: "19 November 2026, 12:40 WIB",
    timestamp: 20261119,
    image: "/assets/images/report-tas-hitam.png",
    photoCaption: "Dokumentasi Kunci Temuan",
    href: "/api/sso/launch?app=sukaketemu",
  },
  {
    id: "pintu-toilet-fst",
    code: "#CF-2026-1154",
    title: "Kunci pintu toilet lantai 2 rusak",
    description:
      "Engsel dan kunci slot pintu bilik kedua di toilet lantai 2 tidak bisa dikunci dengan rapat.",
    fullDescription:
      "Slot kunci pintu bilik kedua pada toilet lantai 2 Gedung FST sebelumnya patah dan engsel bawah longgar. Teknisi telah mengganti kunci slot dan mengencangkan kembali engsel pintu.",
    category: "Kerusakan Fasilitas",
    source: "CampusFix",
    status: "Selesai",
    location: "Gedung FST Lt. 2",
    fullLocation: "Gedung Fakultas Saintek, Lantai 2, Toilet Barat",
    campusArea: CAMPUS_AREA_DEFAULT,
    dateLabel: "18 Nov 2026",
    reportedAt: "18 November 2026, 08:50 WIB",
    timestamp: 20261118,
    image: "/assets/images/report-saluran-air.png",
    photoCaption: "Dokumentasi Pintu Toilet",
    href: "/api/sso/launch?app=campusfix",
  },
  {
    id: "kartu-mahasiswa-lab",
    code: "#SK-2026-0391",
    title: "KTM tertinggal di ruang praktikum",
    description:
      "Kartu Tanda Mahasiswa ditemukan di meja komputer nomor 12 setelah sesi praktikum sore selesai.",
    fullDescription:
      "Kartu Tanda Mahasiswa tertinggal di meja komputer nomor 12 Lab Terpadu lantai 1 setelah sesi praktikum sore. KTM saat ini disimpan oleh laboran di ruang admin laboratorium.",
    category: "Barang Hilang",
    source: "SukaKetemu",
    status: "Baru",
    location: "Lab Terpadu Lt. 1",
    fullLocation: "Laboratorium Terpadu, Lantai 1, Ruang Praktikum",
    campusArea: CAMPUS_AREA_DEFAULT,
    dateLabel: "17 Nov 2026",
    reportedAt: "17 November 2026, 16:45 WIB",
    timestamp: 20261117,
    image: "/assets/images/report-tas-hitam.png",
    photoCaption: "Dokumentasi KTM Temuan",
    href: "/api/sso/launch?app=sukaketemu",
  },
  {
    id: "kursi-auditorium",
    code: "#CF-2026-1149",
    title: "Sandaran kursi auditorium patah",
    description:
      "Dua kursi pada barisan tengah auditorium mengalami kerusakan baut sandaran dan perlu perbaikan.",
    fullDescription:
      "Dua unit kursi pada barisan tengah Auditorium Utama mengalami kerusakan baut pengikat sandaran sehingga sandaran tidak tegak dan berisiko lepas saat digunakan peserta kegiatan.",
    category: "Kerusakan Fasilitas",
    source: "CampusFix",
    status: "Diproses",
    location: "Auditorium Utama",
    fullLocation: "Auditorium Utama Prof. R.H.A. Soenarjo, Baris Tengah",
    campusArea: CAMPUS_AREA_DEFAULT,
    dateLabel: "16 Nov 2026",
    reportedAt: "16 November 2026, 15:10 WIB",
    timestamp: 20261116,
    image: "/assets/images/report-meja-rusak.png",
    photoCaption: "Dokumentasi Kursi Auditorium",
    href: "/api/sso/launch?app=campusfix",
  },
  {
    id: "charger-laptop-r201",
    code: "#SK-2026-0385",
    title: "Charger laptop USB-C ditemukan di ruang 201",
    description:
      "Adaptor pengisi daya warna hitam tertinggal di stop kontak dinding sisi kanan ruang kuliah 201.",
    fullDescription:
      "Adaptor pengisi daya laptop USB-C warna hitam masih tercolok di stop kontak dinding sisi kanan ruang kuliah D-201 setelah kelas berakhir. Barang telah diamankan petugas gedung.",
    category: "Barang Hilang",
    source: "SukaKetemu",
    status: "Diproses",
    location: "Gedung D, Ruang 201",
    fullLocation: "Gedung D, Lantai 2, Ruang Kuliah 201",
    campusArea: CAMPUS_AREA_DEFAULT,
    dateLabel: "15 Nov 2026",
    reportedAt: "15 November 2026, 14:35 WIB",
    timestamp: 20261115,
    image: "/assets/images/report-tas-hitam.png",
    photoCaption: "Dokumentasi Charger Temuan",
    href: "/api/sso/launch?app=sukaketemu",
  },
];

export function getReportById(id: string): ReportItem | undefined {
  return REPORTS.find((item) => item.id === id);
}
