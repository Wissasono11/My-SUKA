import Link from "next/link";
import {
  AlignLeft,
  ArrowLeft,
  Calendar,
  Camera,
  ChevronRight,
  Layers,
  MapPin,
  PackageSearch,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { STATUS_STYLE, type ReportItem } from "@/constants/laporan";

export default function LaporanDetail({ report }: { report: ReportItem }) {
  const badge = STATUS_STYLE[report.status];
  const isLost = report.category === "Barang Hilang";
  const CategoryIcon = isLost ? PackageSearch : Wrench;

  return (
    <div>
      {/* Breadcrumb & tombol kembali */}
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-brand-primary-soft pb-2.5 text-xs sm:text-[13px]"
      >
        <ol className="hidden list-none items-center gap-1.5 p-0 text-[12px] font-medium tracking-[0.24px] text-ink-muted sm:flex">
          <li>
            <Link
              href="/dashboard"
              className="text-ink-muted no-underline transition-colors hover:text-brand-primary"
            >
              Beranda
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="size-3.5" />
          </li>
          <li>
            <Link
              href="/laporan"
              className="text-ink-muted no-underline transition-colors hover:text-brand-primary"
            >
              Laporan Kampus
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="size-3.5" />
          </li>
          <li aria-current="page" className="max-w-[320px] truncate font-semibold text-ink">
            Detail Laporan {report.code}
          </li>
        </ol>

        <Link
          href="/laporan"
          className="inline-flex items-center gap-1.5 text-[13px] font-bold tracking-[0.14px] text-ink no-underline transition-colors hover:text-brand-primary sm:text-[14px]"
        >
          <ArrowLeft className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>Kembali ke Laporan Kampus</span>
        </Link>
      </nav>

      {/* Kartu Detail Laporan */}
      <article className="rounded-[8px] bg-surface p-4 shadow-[0_4px_5px_rgba(0,0,0,0.05)] sm:p-6 lg:pb-[38px]">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Sisi Kiri: Foto Dokumentasi Utama */}
          <div className="flex flex-col gap-2.5 lg:col-span-6">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[8px] bg-page shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={report.image}
                alt={report.title}
                className="block size-full object-cover"
              />

              <span
                className={`absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-[12px] border border-page bg-surface/95 px-[13px] py-[5px] text-[11px] font-bold leading-[14px] tracking-[0.55px] uppercase shadow-[0_1px_1px_rgba(0,0,0,0.05)] backdrop-blur-md ${badge.text}`}
              >
                <span className={`size-2 shrink-0 rounded-full ${badge.dot}`} aria-hidden="true" />
                <span>STATUS: {report.status}</span>
              </span>

              <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-[2px] bg-black/60 px-2.5 py-1 text-[12px] font-normal leading-6 tracking-[-0.075px] text-surface backdrop-blur-[4px]">
                <Camera className="size-3.5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
                <span>{report.photoCaption}</span>
              </span>
            </div>

            <p className="flex items-center justify-center gap-1.5 pt-1 text-center text-[11px] font-semibold leading-[14px] tracking-[0.55px] text-ink-muted">
              <ShieldCheck className="size-3.5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
              <span>ID Laporan: {report.code} • Terverifikasi Sistem Kampus</span>
            </p>
          </div>

          {/* Sisi Kanan: Informasi Inti Terstruktur */}
          <div className="flex flex-col gap-4 lg:col-span-6">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-[12px] px-3 py-1 text-[11px] font-semibold leading-[14px] tracking-[0.55px] text-surface ${
                  isLost ? "bg-brand-primary" : "bg-brand-primary-dark"
                }`}
              >
                <CategoryIcon className="size-3 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>{report.category}</span>
              </span>

              <span className="inline-flex items-center gap-1 rounded-[12px] px-2.5 py-1 text-[11px] leading-[14px] tracking-[0.55px]">
                <Layers className="size-3 shrink-0 text-ink-muted" strokeWidth={2} aria-hidden="true" />
                <span className="font-semibold text-ink-muted">Sumber:</span>
                <strong className="font-bold text-ink">{report.source}</strong>
              </span>
            </div>

            <h1 className="text-[24px] font-bold leading-tight tracking-[-0.6px] text-ink sm:text-[28px] lg:text-[32px] lg:leading-[40px] lg:tracking-[-0.8px]">
              {report.title}
            </h1>

            <div className="flex flex-col gap-3 rounded-[4px] px-2 pt-2 pb-2">
              <div className="flex items-start gap-2.5">
                <Calendar className="mt-0.5 size-4 shrink-0 text-ink-muted" strokeWidth={1.8} aria-hidden="true" />
                <div className="flex flex-col gap-0.5">
                  <span className="text-[11px] font-semibold leading-[14px] tracking-[0.55px] uppercase text-ink-muted">
                    WAKTU PELAPORAN
                  </span>
                  <span className="text-[13px] font-semibold leading-5 text-ink">
                    {report.reportedAt}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 pt-1">
                <MapPin className="mt-0.5 size-4 shrink-0 text-ink-muted" strokeWidth={1.8} aria-hidden="true" />
                <div className="flex flex-col gap-0.5">
                  <span className="text-[11px] font-semibold leading-[14px] tracking-[0.55px] uppercase text-ink-muted">
                    LOKASI KAMPUS
                  </span>
                  <span className="text-[13px] font-semibold leading-5 text-ink">
                    {report.fullLocation}
                  </span>
                  <span className="text-[11px] font-normal leading-6 tracking-[-0.075px] text-ink-muted">
                    {report.campusArea}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5">
                <AlignLeft className="size-3.5 shrink-0 text-ink" strokeWidth={2} aria-hidden="true" />
                <h2 className="text-[14px] font-bold leading-5 tracking-[0.14px] text-ink">
                  Deskripsi Laporan
                </h2>
              </div>
              <p className="text-justify text-[15px] font-normal leading-[24.38px] tracking-[-0.075px] text-ink-muted">
                {report.fullDescription}
              </p>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
