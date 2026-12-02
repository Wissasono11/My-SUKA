"use client";

import { useId } from "react";
import { ArrowUpDown, ChevronDown, Filter, Search } from "lucide-react";
import type { ReportSort, ReportStatus } from "@/constants/laporan";

interface LaporanFilterBarProps {
  query: string;
  status: "Semua" | ReportStatus;
  sort: ReportSort;
  onQueryChange: (value: string) => void;
  onStatusChange: (value: "Semua" | ReportStatus) => void;
  onSortChange: (value: ReportSort) => void;
}

export default function LaporanFilterBar({
  query,
  status,
  sort,
  onQueryChange,
  onStatusChange,
  onSortChange,
}: LaporanFilterBarProps) {
  const searchId = useId();
  const statusId = useId();
  const sortId = useId();

  return (
    <section aria-labelledby="laporan-title">
      <div className="relative isolate overflow-hidden rounded-[16px] bg-brand-primary-dark px-6 pt-8 pb-20 text-page sm:px-10 sm:pt-10 sm:pb-24 lg:px-[47px] lg:pt-[48px] lg:pb-[96px]">
        <div
          className="pointer-events-none absolute inset-0 -z-40 bg-[linear-gradient(145.43deg,var(--ms-color-primary-dark)_6.46%,var(--ms-color-primary)_50.4%,var(--ms-color-primary-dark)_93.51%)]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-[110px] -left-[160px] -z-30 size-[340px] rounded-full bg-[rgba(255,223,152,0.15)] blur-[64px] will-change-transform md:animate-[heroOrbYellow_2s_ease-in-out_infinite] motion-reduce:animate-none"
          aria-hidden="true"
        />
        <div className="pointer-events-none absolute inset-0 -z-20 overflow-hidden" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/images/batik-pattern-dash.webp"
            alt=""
            width={1920}
            height={616}
            className="block size-full object-cover object-top"
          />
        </div>

        <h1
          id="laporan-title"
          className="text-[30px] font-bold leading-tight text-page sm:text-[38px] lg:text-[46px]"
        >
          Laporan Kampus
        </h1>
        <p className="mt-2.5 max-w-[749px] text-sm font-normal leading-normal text-page/95 sm:text-base lg:text-[20px]">
          Lihat laporan fasilitas rusak dan barang hilang terbaru di lingkungan kampus.
        </p>
      </div>

      <div className="relative z-10 mx-2 -mt-10 rounded-[16px] bg-surface px-4 py-3.5 shadow-[0_4px_5px_rgba(0,0,0,0.1)] sm:mx-6 sm:-mt-11 sm:px-5 sm:py-4 lg:mx-[47px]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-5">
          <div className="relative min-w-0 flex-1">
            <label htmlFor={searchId} className="sr-only">
              Cari laporan atau lokasi
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-muted"
              strokeWidth={2}
              aria-hidden="true"
            />
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Cari laporan atau lokasi..."
              className="h-[44px] w-full rounded-full border border-brand-primary-soft bg-page pr-4 pl-10 text-[15px] text-ink placeholder:text-ink-muted focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-focus/30"
            />
          </div>

          <div className="grid grid-cols-2 gap-1.5 sm:flex sm:items-center sm:gap-3 lg:shrink-0 lg:gap-4">
            <div className="relative flex h-[40px] min-w-0 items-center lg:border-l lg:border-border lg:pl-4">
              <label htmlFor={statusId} className="sr-only">
                Filter status laporan
              </label>
              <Filter
                className="pointer-events-none absolute left-2 size-3.5 text-ink-muted sm:left-3 lg:left-7"
                strokeWidth={2}
                aria-hidden="true"
              />
              <select
                id={statusId}
                value={status}
                onChange={(e) => onStatusChange(e.target.value as "Semua" | ReportStatus)}
                className="h-full w-full min-w-0 cursor-pointer appearance-none rounded-full bg-transparent pr-6 pl-7 text-[12px] font-semibold text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-focus sm:w-auto sm:pr-9 sm:pl-9 sm:text-[14px] sm:tracking-[0.14px]"
              >
                <option value="Semua">Semua Status</option>
                <option value="Baru">Baru</option>
                <option value="Diproses">Diproses</option>
                <option value="Selesai">Selesai</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-1.5 size-3.5 text-ink-muted sm:right-3 sm:size-4"
                strokeWidth={2}
                aria-hidden="true"
              />
            </div>

            <div className="relative flex h-[40px] min-w-0 items-center lg:border-l lg:border-border lg:pl-4">
              <label htmlFor={sortId} className="sr-only">
                Urutkan waktu laporan
              </label>
              <ArrowUpDown
                className="pointer-events-none absolute left-2 size-3.5 text-ink-muted sm:left-3 lg:left-7"
                strokeWidth={2}
                aria-hidden="true"
              />
              <select
                id={sortId}
                value={sort}
                onChange={(e) => onSortChange(e.target.value as ReportSort)}
                className="h-full w-full min-w-0 cursor-pointer appearance-none rounded-full bg-transparent pr-6 pl-7 text-[12px] font-semibold text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-focus sm:w-auto sm:pr-9 sm:pl-9 sm:text-[14px] sm:tracking-[0.14px]"
              >
                <option value="newest">Waktu: Terbaru</option>
                <option value="oldest">Waktu: Terlama</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-1.5 size-3.5 text-ink-muted sm:right-3 sm:size-4"
                strokeWidth={2}
                aria-hidden="true"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
