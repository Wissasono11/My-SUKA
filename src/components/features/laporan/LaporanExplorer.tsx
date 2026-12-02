"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import LaporanCard from "./LaporanCard";
import LaporanFilterBar from "./LaporanFilterBar";
import {
  CATEGORIES,
  REPORTS,
  type ReportCategory,
  type ReportSort,
  type ReportStatus,
} from "@/constants/laporan";

const PAGE_SIZE = 6;

export default function LaporanExplorer() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"Semua" | ReportCategory>("Semua");
  const [status, setStatus] = useState<"Semua" | ReportStatus>("Semua");
  const [sort, setSort] = useState<ReportSort>("newest");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return REPORTS.filter((item) => {
      if (category !== "Semua" && item.category !== category) return false;
      if (status !== "Semua" && item.status !== status) return false;
      if (q && !`${item.title} ${item.location} ${item.description}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    }).sort((a, b) => (sort === "newest" ? b.timestamp - a.timestamp : a.timestamp - b.timestamp));
  }, [category, query, sort, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div>
      {/* Breadcrumb & tombol kembali */}
      <nav
        aria-label="Breadcrumb"
        className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-3.5 text-xs sm:text-[13px]"
      >
        <ol className="hidden list-none items-center gap-2 p-0 text-ink-muted sm:flex">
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
          <li aria-current="page" className="font-semibold text-ink">
            Laporan Kampus
          </li>
        </ol>

        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 font-semibold text-ink no-underline transition-colors hover:text-brand-primary"
        >
          <ArrowLeft className="size-4" strokeWidth={2} aria-hidden="true" />
          <span>Kembali ke Beranda</span>
        </Link>
      </nav>

      {/* Banner Hero Laporan Kampus + Search & Filter Bar mengambang */}
      <LaporanFilterBar
        query={query}
        status={status}
        sort={sort}
        onQueryChange={(value) => {
          setQuery(value);
          setPage(1);
        }}
        onStatusChange={(value) => {
          setStatus(value);
          setPage(1);
        }}
        onSortChange={(value) => {
          setSort(value);
          setPage(1);
        }}
      />

      {/* Pill kategori & jumlah hasil */}
      <div className="mt-6 flex flex-col gap-2.5 px-1 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 lg:px-[47px]">
        <div
          className="flex flex-nowrap items-center gap-1.5 overflow-x-auto [scrollbar-width:none] sm:flex-wrap sm:gap-2 sm:overflow-visible [&::-webkit-scrollbar]:hidden"
          role="group"
          aria-label="Filter kategori laporan"
        >
          {CATEGORIES.map((item) => {
            const active = category === item;
            return (
              <button
                key={item}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setCategory(item);
                  setPage(1);
                }}
                className={`shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] leading-4 tracking-[0.2px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus sm:px-4 sm:text-[12px] sm:tracking-[0.24px] ${
                  active
                    ? "bg-brand-primary-dark font-semibold text-surface shadow-[0_1px_1px_rgba(0,0,0,0.05)]"
                    : "border border-brand-primary-soft bg-surface font-medium text-ink hover:bg-brand-primary-soft/60"
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>

        <p className="text-[12px] font-medium leading-4 tracking-[0.24px] text-ink-muted">
          {filtered.length} laporan ditemukan
        </p>
      </div>

      {/* Grid Kartu Laporan */}
      {pageItems.length > 0 ? (
        <ul className="mt-6 grid list-none grid-cols-1 gap-6 p-0 md:grid-cols-2 lg:grid-cols-3 lg:px-[47px]">
          {pageItems.map((report) => (
            <LaporanCard key={report.id} report={report} />
          ))}
        </ul>
      ) : (
        <div className="mt-6 rounded-[10px] bg-surface p-10 text-center shadow-[0_4px_10px_rgba(0,0,0,0.08)] lg:mx-[47px]">
          <p className="text-sm font-medium text-ink">Tidak ada laporan yang cocok dengan filter saat ini.</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCategory("Semua");
              setStatus("Semua");
              setPage(1);
            }}
            className="mt-3 cursor-pointer rounded-full border border-border bg-page px-4 py-1.5 text-xs font-semibold text-brand-primary transition-colors hover:bg-brand-primary-soft"
          >
            Reset filter
          </button>
        </div>
      )}

      {/* Navigasi Halaman */}
      {totalPages > 1 && (
        <nav aria-label="Navigasi halaman laporan" className="mt-10 flex items-center justify-center gap-1.5">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] px-3 py-1.5 text-[12px] font-medium leading-4 tracking-[0.24px] text-ink-muted transition-colors hover:text-brand-primary-dark disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="size-3.5" strokeWidth={2} aria-hidden="true" />
            <span>Sebelumnya</span>
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNumber) => {
            const active = pageNumber === currentPage;
            return (
              <button
                key={pageNumber}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => setPage(pageNumber)}
                className={`grid size-8 cursor-pointer place-items-center rounded-[4px] text-[12px] leading-4 tracking-[0.24px] shadow-[0_2px_5px_rgba(0,0,0,0.05)] transition-colors ${
                  active
                    ? "bg-brand-primary-dark font-bold text-surface"
                    : "bg-surface font-medium text-brand-primary-dark hover:bg-brand-primary-soft/60"
                }`}
              >
                {pageNumber}
              </button>
            );
          })}

          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] px-3 py-1.5 text-[12px] font-medium leading-4 tracking-[0.24px] text-ink-muted transition-colors hover:text-brand-primary-dark disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>Berikutnya</span>
            <ChevronRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  );
}
