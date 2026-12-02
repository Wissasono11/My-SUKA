import Link from "next/link";
import { ArrowRight, Calendar, ChevronRight, MapPin } from "lucide-react";
import { REPORTS } from "@/constants/laporan";

const LATEST_REPORTS = REPORTS.slice(0, 3);

export default function DashboardReportsSection() {
  return (
    <section className="mt-[clamp(48px,6vw,72px)]" aria-labelledby="dashboard-reports-title">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-[10px]">
          <h2
            id="dashboard-reports-title"
            className="text-[24px] font-bold leading-normal text-brand-primary sm:text-[30px]"
          >
            Laporan Kampus
          </h2>
          <p className="text-sm font-normal leading-normal text-ink-muted sm:text-[18px]">
            Lihat laporan fasilitas rusak dan barang hilang terbaru di lingkungan kampus.
          </p>
        </div>

        <Link
          href="/laporan"
          className="inline-flex shrink-0 items-center gap-[6px] rounded-[8px] px-3 py-2 text-[14px] font-semibold leading-5 text-brand-primary-dark no-underline transition-colors hover:bg-brand-primary-soft/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          <span>Lihat Semua</span>
          <ArrowRight className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        </Link>
      </div>

      <ul className="mt-7 grid list-none grid-cols-1 gap-6 p-0 sm:mt-8 md:grid-cols-2 lg:grid-cols-3">
        {LATEST_REPORTS.map((report) => {
          const isLost = report.category === "Barang Hilang";
          return (
            <li key={report.id} className="min-w-0">
              <Link
                href={`/laporan/${report.id}`}
                aria-label={`Lihat detail ${report.title}`}
                className="group flex h-full flex-col justify-between overflow-hidden rounded-[10px] border border-surface bg-surface shadow-[0_4px_10px_rgba(0,0,0,0.1)] no-underline transition duration-200 hover:-translate-y-0.5 hover:shadow-elevation-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              >
                <div>
                  <div className="h-[190px] w-full overflow-hidden bg-brand-primary-soft">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={report.image}
                      alt={report.title}
                      loading="lazy"
                      decoding="async"
                      className="block size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>

                  <div className="flex flex-col items-start gap-1.5 px-5 pt-[22px] pb-5">
                    <span
                      className={`inline-flex items-center gap-[6px] py-1 text-[12px] font-semibold leading-4 ${
                        isLost ? "text-[#1b7a43]" : "text-brand-primary-dark"
                      }`}
                    >
                      <span
                        className={`size-[6px] shrink-0 rounded-full ${
                          isLost ? "bg-[#1b7a43]" : "bg-brand-primary-dark"
                        }`}
                        aria-hidden="true"
                      />
                      <span>{report.category}</span>
                    </span>

                    <h3 className="line-clamp-1 w-full text-[16px] font-bold leading-6 text-ink">
                      {report.title}
                    </h3>

                    <p className="line-clamp-2 w-full text-[14px] font-normal leading-[22.75px] text-ink-muted">
                      {report.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-brand-primary-soft px-5 pt-[13px] pb-5">
                  <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 text-[12px] leading-4 text-ink-muted">
                    <span className="inline-flex min-w-0 items-center gap-1 font-medium">
                      <MapPin className="size-[14px] shrink-0" strokeWidth={1.8} aria-hidden="true" />
                      <span className="truncate">{report.location}</span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-normal">
                      <Calendar className="size-[14px] shrink-0" strokeWidth={1.8} aria-hidden="true" />
                      <span>{report.dateLabel}</span>
                    </span>
                  </div>

                  <span
                    className="grid size-8 shrink-0 place-items-center rounded-full border border-surface bg-page text-ink-muted transition-colors group-hover:bg-brand-primary-soft group-hover:text-brand-primary-dark"
                    aria-hidden="true"
                  >
                    <ChevronRight className="size-4" strokeWidth={2} />
                  </span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
