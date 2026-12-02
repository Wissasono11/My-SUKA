import { ChevronRight } from "lucide-react";
import sukaketemuSvg from "@/assets/svg/sukaketemu.svg";
import campusfixSvg from "@/assets/svg/campusfix.svg";
import siskaSvg from "@/assets/svg/siska.svg";
import archiveSvg from "@/assets/svg/archieve.svg";
import paasSvg from "@/assets/svg/paas.svg";
import ServiceIcon from "@/components/ui/ServiceIcon";
import type { Service, ServiceId } from "@/constants/services";

interface CardSvgSpec {
  src: string;
  width: number;
  height: number;
  className: string;
}

// Menyeragamkan ukuran visual (~40x34px) serta mengkompensasi margin viewBox tiap SVG agar benar-benar di tengah kotak 75x75.
const CARD_BADGE_ICONS: Partial<Record<ServiceId, CardSvgSpec>> = {
  sukaketemu: { src: sukaketemuSvg.src, width: 138, height: 70, className: "h-auto w-[68px] shrink-0 max-w-none -translate-x-px translate-y-px" },
  campusfix: { src: campusfixSvg.src, width: 158, height: 78, className: "h-auto w-[74px] shrink-0 max-w-none -translate-x-px -translate-y-[1.5px]" },
  siska: { src: siskaSvg.src, width: 158, height: 79, className: "h-auto w-[87px] shrink-0 max-w-none -translate-y-[3px]" },
  archive: { src: archiveSvg.src, width: 84, height: 65, className: "h-auto w-[42px] shrink-0 max-w-none" },
  paas: { src: paasSvg.src, width: 138, height: 60, className: "h-auto w-[83px] shrink-0 max-w-none" },
};

export default function ServiceCard({ service }: { service: Service; index?: number }) {
  const svg = CARD_BADGE_ICONS[service.id];
  const launchHref = `/api/sso/launch?app=${service.id}`;

  const iconContent = svg ? (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img src={svg.src} alt="" width={svg.width} height={svg.height} className={svg.className} />
  ) : (
    <span className="text-brand-primary">
      <ServiceIcon id={service.id} size={34} />
    </span>
  );

  return (
    <li className="group relative flex min-w-0 flex-col sm:pt-[50px]">
      {/* Tampilan mobile: ikon 75x75 + nama layanan tanpa informasi kartu */}
      <a
        href={launchHref}
        className="flex w-[78px] flex-col items-center gap-[6px] rounded-[6px] no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 sm:hidden"
      >
        <span
          className="flex size-[75px] items-center justify-center overflow-hidden rounded-[6px] border-[1.5px] border-brand-primary bg-surface transition-transform duration-200 active:scale-95"
          aria-hidden="true"
        >
          {iconContent}
        </span>
        <span className="w-full text-center text-[11px] font-normal leading-normal text-brand-primary-dark">
          {service.name}
        </span>
        <span className="sr-only"> (masuk otomatis)</span>
      </a>

      {/* Tampilan tablet & desktop: kartu lengkap dengan ikon mengambang */}
      <div
        className="pointer-events-none absolute top-0 left-[31px] z-10 hidden size-[75px] items-center justify-center overflow-hidden rounded-[6px] border-[1.5px] border-brand-primary bg-surface transition-transform duration-200 group-hover:-translate-y-0.5 sm:flex"
        aria-hidden="true"
      >
        {iconContent}
      </div>

      <div className="hidden min-h-[226px] flex-1 flex-col rounded-[10px] bg-surface px-6 pt-[54px] pb-[26px] shadow-[0_4px_5px_rgba(0,0,0,0.1)] transition duration-200 group-hover:-translate-y-0.5 group-hover:shadow-elevation-2 sm:flex sm:pl-[34px] sm:pr-6">
        <h3 className="text-[18px] font-bold leading-snug text-brand-primary-dark">{service.title}</h3>
        <p className="mt-4 text-[15px] font-normal leading-[1.45] text-ink-muted sm:text-[16px]">
          {service.description}
        </p>

        {/* Dibuka lewat launcher SSO agar masuk tanpa form login kedua. */}
        <div className="mt-auto pt-5">
          <div className="h-px w-full bg-ink-muted/25" aria-hidden="true" />
          <a
            className="mt-4 flex items-center justify-between text-[16px] font-medium text-brand-primary-dark no-underline hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2"
            href={launchHref}
          >
            <span>Buka {service.name}</span>
            <ChevronRight
              className="size-4 shrink-0 text-brand-primary-dark transition-transform duration-200 group-hover:translate-x-0.5"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span className="sr-only"> (masuk otomatis)</span>
          </a>
        </div>
      </div>
    </li>
  );
}
