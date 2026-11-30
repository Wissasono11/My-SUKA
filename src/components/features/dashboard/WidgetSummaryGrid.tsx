import { Suspense } from "react";
import SectionHeading from "@/components/ui/SectionHeading";
import { SERVICES } from "@/constants/services";
import { loadWidgets } from "@/services/widgets";

async function Widgets() {
  const widgets = await loadWidgets();
  return widgets.map((w) => {
    const serviceName = SERVICES.find((s) => s.id === w.app_id)?.name ?? w.app_id;
    return (
      <li className="min-w-0 rounded-[14px] border border-border bg-surface p-[21px]" key={w.app_id}>
        <h3 className="text-sm font-bold text-ink">{serviceName}</h3>
        <p className="mt-3 text-xs text-ink-muted">
          <strong className="text-[25px] text-brand-primary">{w.active_count}</strong> {w.count_label}
        </p>
        {w.badge_label && (
          <p className="mt-2 inline-block rounded-pill bg-brand-primary-soft px-2.5 py-0.5 text-[11px] font-bold text-brand-primary">
            {w.badge_label}
          </p>
        )}
        <ul className="mt-3">
          {w.recent_items.slice(0, 3).map((i) => (
            <li key={i.id} className="border-t border-border py-[9px]">
              <span className="block text-xs font-bold text-ink">{i.title}</span>
              <small className="text-[11px] text-ink-muted">{i.subtitle}</small>
            </li>
          ))}
        </ul>
        <a
          className="mt-3 inline-flex items-center gap-2 text-xs font-extrabold text-brand-primary no-underline hover:underline"
          href={`/api/sso/launch?app=${w.app_id}`}
        >
          Buka {serviceName}
        </a>
      </li>
    );
  });
}

export default function WidgetSummaryGrid() {
  return (
    <section className="mt-[clamp(48px,6vw,72px)]" aria-labelledby="dashboard-activity-title">
      <SectionHeading
        id="dashboard-activity-title"
        eyebrow="PEMBARUAN LAYANAN"
        title="Ringkasan aktivitas layanan"
        description="Informasi ringkas dari layanan yang menyediakan widget aktivitas."
      />
      <ul className="grid list-none grid-cols-1 gap-[13px] p-0 sm:grid-cols-2 sm:gap-[18px] lg:grid-cols-3">
        <Suspense
          fallback={
            <li
              className="h-44 animate-pulse rounded-[14px] border border-border bg-surface p-[21px]"
              aria-hidden="true"
            />
          }
        >
          <Widgets />
        </Suspense>
      </ul>
    </section>
  );
}
