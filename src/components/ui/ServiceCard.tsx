import ServiceIcon from "@/components/ui/ServiceIcon";
import type { Service } from "@/constants/services";

export default function ServiceCard({ service, index }: { service: Service; index: number }) {
  return (
    <li className="relative flex min-h-[220px] min-w-0 flex-col items-start rounded-[15px] border border-border bg-surface p-6 shadow-[0_3px_12px_rgba(25,65,42,0.035)] transition duration-200 hover:-translate-y-[3px] hover:border-border-strong hover:shadow-elevation-2 sm:min-h-[244px]">
      <span className="grid size-[46px] place-items-center rounded-xl bg-brand-primary-soft text-brand-primary [&_svg]:block">
        <ServiceIcon id={service.id} />
      </span>
      <span
        className="absolute top-[25px] right-6 text-[11px] font-bold text-ink-muted"
        aria-hidden="true"
      >
        {String(index + 1).padStart(2, "0")}
      </span>
      <h3 className="mt-[19px] text-[15px] font-bold leading-[1.4] text-ink">{service.title}</h3>
      <p className="mt-2 text-xs leading-[1.6] text-ink-muted">{service.description}</p>
      {/* Dibuka lewat launcher SSO agar masuk tanpa form login kedua. */}
      <a
        className="mt-auto inline-flex items-center gap-2 pt-[15px] text-xs font-extrabold text-brand-primary no-underline hover:underline"
        href={`/api/sso/launch?app=${service.id}`}
      >
        Buka {service.name}
        <span className="sr-only"> (masuk otomatis)</span>
      </a>
    </li>
  );
}
