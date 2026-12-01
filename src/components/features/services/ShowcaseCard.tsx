import ServiceIllustration from "@/components/features/services/ServiceIllustration";
import type { Service } from "@/constants/services";

const POSITION_CLASSES: Record<string, string> = {
  center: "z-[6] -translate-x-1/2 -translate-y-1/2",
  "left-1":
    "z-[4] -translate-x-[calc(50%+132px)] -translate-y-1/2 md:-translate-x-[calc(50%+190px)]",
  "left-2":
    "hidden md:flex z-[2] -translate-x-[calc(50%+333px)] -translate-y-1/2",
  "right-1":
    "z-[4] translate-x-[calc(-50%+132px)] -translate-y-1/2 md:translate-x-[calc(-50%+190px)]",
  "right-2":
    "hidden md:flex z-[2] translate-x-[calc(-50%+333px)] -translate-y-1/2",
};

interface ShowcaseCardProps {
  service: Service;
  index: number;
  count: number;
  position: string;
  visible: boolean;
  isActive: boolean;
}

export default function ShowcaseCard({
  service,
  index,
  count,
  position,
  visible,
  isActive,
}: ShowcaseCardProps) {
  const isOuter = position === "left-2" || position === "right-2";
  const posClass = visible
    ? (POSITION_CLASSES[position] ?? "")
    : "pointer-events-none -translate-x-1/2 -translate-y-1/2 scale-[0.72] opacity-0";

  const sizeClass = isActive
    ? "h-[329px] w-[240px] rounded-[12px] bg-[#104e2e] px-6 pt-9 pb-6 text-on-primary shadow-[0_2px_6px_0_rgba(9,31,19,0.1),0_12px_28px_-5px_rgba(9,31,19,0.2)]"
    : isOuter
      ? "h-[232px] w-[170px] rounded-[8.586px] bg-surface px-4 pt-5 pb-4 text-ink shadow-[0_1px_3px_0_rgba(9,31,19,0.06),0_4px_12px_-2px_rgba(9,31,19,0.1)]"
      : "h-[264px] w-[198px] rounded-[10px] bg-surface px-5 pt-6 pb-5 text-ink shadow-[0_1px_4px_0_rgba(9,31,19,0.08),0_6px_18px_-3px_rgba(9,31,19,0.14)]";

  return (
    <li
      className={`absolute top-[47%] left-1/2 flex flex-col justify-between overflow-hidden backface-hidden will-change-[transform,opacity,box-shadow] transition-[transform,opacity,box-shadow,width,height] duration-[620ms] ease-[cubic-bezier(.22,.75,.25,1)] ${sizeClass} ${posClass} ${visible ? "opacity-100" : "opacity-0"}`}
      aria-hidden={!visible}
      aria-label={`${index + 1} dari ${count}: ${service.name}`}
      aria-current={isActive ? "true" : undefined}
      role="group"
    >
      {isActive && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[inherit] bg-[linear-gradient(150.86deg,var(--ms-color-primary-dark)_20.43%,#197041_119.77%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-[-12px] top-[196px] h-[142px] opacity-15 [mask-image:url('/layanan/57c21.svg')] [mask-repeat:no-repeat] [mask-size:240px_329px]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/layanan/835df.png" alt="" className="block size-full object-cover" />
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-[55px] -right-5 size-32 rounded-full bg-[rgba(255,223,152,0.15)] blur-[24px] [mask-image:url('/layanan/4241f.svg')]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[215px] -left-32 size-32 rounded-full bg-[rgba(255,223,152,0.15)] blur-[24px] [mask-image:url('/layanan/4241f.svg')]"
          />
        </>
      )}

      <span
        className={`absolute right-4 top-3.5 z-10 text-right font-bold ${
          isActive
            ? "right-6 top-[15px] text-[9px] leading-3 text-brand-primary-soft"
            : isOuter
              ? "text-[7px] leading-[10px] text-brand-primary"
              : "right-[18px] top-4 text-[8px] leading-normal text-brand-primary"
        }`}
      >
        {String(index + 1).padStart(2, "0")}
      </span>

      <div
        className={`relative z-10 flex w-full items-center justify-center ${
          isActive ? "h-[100px]" : isOuter ? "h-[60px]" : "h-[76px]"
        }`}
      >
        <ServiceIllustration id={service.id} isActive={isActive} />
      </div>

      <div className={`relative z-10 flex flex-col items-start ${isActive ? "gap-2.5" : isOuter ? "gap-1.5" : "gap-2"}`}>
        <h3
          className={`font-bold ${
            isActive
              ? "text-[17px] leading-[23px] text-surface"
              : isOuter
                ? "text-[12px] leading-4 text-brand-primary-dark"
                : "text-[14px] leading-[19px] text-brand-primary-dark"
          }`}
        >
          {service.title}
        </h3>
        <p
          className={`font-normal ${
            isActive
              ? "text-xs leading-[17px] text-brand-primary-soft"
              : isOuter
                ? "text-[9px] leading-3 text-ink-muted"
                : "text-[10px] leading-[14px] text-ink-muted"
          }`}
        >
          {service.description}
        </p>
      </div>

      <div className={`relative z-10 flex w-full flex-col items-start ${isActive ? "gap-2.5" : isOuter ? "gap-[7px]" : "gap-2"}`}>
        <span
          aria-hidden="true"
          className={`block h-px w-full ${isActive ? "bg-white/25" : "bg-border"}`}
        />
        <a
          className={`w-full font-bold no-underline hover:underline ${
            isActive
              ? "text-[11px] leading-[15px] text-surface"
              : isOuter
                ? "text-[8px] leading-[11px] text-brand-primary"
                : "text-[9px] leading-3 text-brand-primary"
          }`}
          tabIndex={isActive ? 0 : -1}
          href={`/api/sso/launch?app=${service.id}`}
        >
          {service.name}
          <span className="sr-only"> (masuk otomatis)</span>
        </a>
      </div>
    </li>
  );
}
