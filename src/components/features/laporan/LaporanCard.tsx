import Link from "next/link";
import { Calendar, MapPin } from "lucide-react";
import { STATUS_STYLE, type ReportItem } from "@/constants/laporan";

export default function LaporanCard({ report }: { report: ReportItem }) {
  const badge = STATUS_STYLE[report.status];
  const isLost = report.category === "Barang Hilang";

  return (
    <li className="min-w-0">
      <Link
        href={`/laporan/${report.id}`}
        aria-label={`Lihat detail ${report.title}`}
        className="group flex h-full flex-col overflow-hidden rounded-[8px] bg-surface shadow-[0_4px_10px_rgba(0,0,0,0.1)] no-underline transition duration-200 hover:-translate-y-0.5 hover:shadow-elevation-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
      >
        <div className="relative h-[208px] w-full overflow-hidden bg-page">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={report.image}
            alt={report.title}
            loading="lazy"
            decoding="async"
            className="block size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
          <span
            className={`absolute top-4 left-3 inline-flex items-center gap-1 rounded-[12px] bg-page/95 px-3 py-1 text-[11px] font-bold leading-[14px] tracking-[0.55px] shadow-[0_1px_2px_rgba(0,0,0,0.05)] ${badge.text}`}
          >
            <span className={`size-[6px] shrink-0 rounded-full ${badge.dot}`} aria-hidden="true" />
            <span>{report.status}</span>
          </span>
        </div>

        <div className="flex flex-1 flex-col justify-between gap-4 p-4">
          <div className="flex flex-col gap-1">
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-semibold leading-[14px] tracking-[0.55px] ${
                isLost ? "text-brand-primary" : "text-brand-primary-dark"
              }`}
            >
              <span
                className={`size-[6px] shrink-0 rounded-full ${
                  isLost ? "bg-brand-primary" : "bg-brand-primary-dark"
                }`}
                aria-hidden="true"
              />
              <span>{report.category}</span>
            </span>

            <h2 className="line-clamp-1 text-[18px] font-bold leading-7 tracking-[-0.3px] text-ink sm:text-[20px]">
              {report.title}
            </h2>

            <p className="line-clamp-2 text-[13px] font-normal leading-5 text-ink-muted">
              {report.description}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 text-[11px] font-semibold leading-[14px] tracking-[0.55px] text-ink-muted">
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPin className="size-3.5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
              <span className="truncate">{report.location}</span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-1">
              <Calendar className="size-3.5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
              <span>{report.dateLabel}</span>
            </span>
          </div>
        </div>
      </Link>
    </li>
  );
}
