"use client";

import type { CSSProperties } from "react";
import { Loader2 } from "lucide-react";
import ServiceIllustration from "@/components/features/services/ServiceIllustration";
import { useServiceLaunch } from "@/hooks/useServiceLaunch";
import type { Service } from "@/constants/services";

interface ShowcaseCardProps {
  service: Service;
  index: number;
  count: number;
  offset: number;
  isDragging: boolean;
  isActive: boolean;
  onSelect: () => void;
}

const MOTION_TRANSITION = "duration-[400ms] ease-in-out motion-reduce:transition-none";

/** Dua kondisi desain Figma (259:583): kartu tengah hijau gradient vs kartu samping putih. */
const CARD_THEMES = {
  active: {
    surface:
      "bg-[#104e2e] text-on-primary shadow-[0_2px_6px_0_rgba(9,31,19,0.1),0_12px_28px_-5px_rgba(9,31,19,0.2)]",
    number: "text-brand-primary-soft",
    title: "text-surface",
    description: "text-brand-primary-soft",
    divider: "bg-brand-primary-soft/30",
    label: "text-surface",
  },
  inactive: {
    number: "text-brand-primary",
    title: "text-brand-primary-dark",
    description: "text-ink-muted",
    divider: "bg-brand-primary/[0.22]",
    label: "text-brand-primary",
  },
} as const;

const INACTIVE_SHADOW = {
  inner:
    "bg-surface text-ink shadow-[0_1px_4px_0_rgba(9,31,19,0.08),0_6px_18px_-3px_rgba(9,31,19,0.14)] hover:shadow-[0_8px_22px_-3px_rgba(21,94,56,0.2)]",
  outer:
    "bg-surface text-ink shadow-[0_1px_3px_0_rgba(9,31,19,0.06),0_4px_12px_-2px_rgba(9,31,19,0.1)] hover:shadow-[0_6px_18px_-2px_rgba(21,94,56,0.18)]",
} as const;

function getCardTransformMetrics(offset: number): { xExpr: string; scale: number; zIndex: number } {
  const abs = Math.abs(offset);
  const sign = offset < 0 ? -1 : 1;

  let xExpr = "0px";
  if (abs <= 1) {
    xExpr = `calc(var(--step-1) * ${offset.toFixed(4)})`;
  } else if (abs <= 2) {
    xExpr = `calc(${sign} * (var(--step-1) + (var(--step-2) - var(--step-1)) * ${(abs - 1).toFixed(4)}))`;
  } else {
    xExpr = `calc(${sign} * (var(--step-2) + (var(--step-3) - var(--step-2)) * ${Math.min(1, abs - 2).toFixed(4)}))`;
  }

  let scale = 1;
  if (abs <= 1) {
    scale = 1 - 0.195 * abs;
  } else if (abs <= 2) {
    scale = 0.805 - 0.1 * (abs - 1);
  } else {
    scale = Math.max(0.46, 0.705 - 0.245 * Math.min(1, abs - 2));
  }

  return { xExpr, scale, zIndex: Math.max(1, Math.round(30 - abs * 10)) };
}

function getVisibilityClass(absOffset: number): string {
  if (absOffset <= 1.25) return "opacity-100";
  if (absOffset <= 2.25) return "opacity-0 pointer-events-none md:opacity-100 md:pointer-events-auto";
  return "opacity-0 pointer-events-none";
}

export default function ShowcaseCard({
  service,
  index,
  count,
  offset,
  isDragging,
  isActive,
  onSelect,
}: ShowcaseCardProps) {
  const { status, isLaunching, statusLabel, handleActiveClick, handleUnavailableClick } =
    useServiceLaunch(service, isActive);

  const absOffset = Math.abs(offset);
  const isVisible = absOffset <= 2.25;
  const theme = isActive ? CARD_THEMES.active : CARD_THEMES.inactive;
  const surfaceClass = isActive
    ? CARD_THEMES.active.surface
    : absOffset > 1.5
      ? INACTIVE_SHADOW.outer
      : INACTIVE_SHADOW.inner;
  const { xExpr, scale, zIndex } = getCardTransformMetrics(offset);

  const motionStyle: CSSProperties = {
    transform: `translate3d(calc(-50% + ${xExpr}), -50%, 0) scale(${scale.toFixed(4)})`,
    zIndex,
  };

  const transitionClass = isDragging
    ? "transition-none"
    : `transition-[transform,opacity,box-shadow,background-color] ${MOTION_TRANSITION}`;

  return (
    <li
      style={motionStyle}
      className={`group absolute top-1/2 left-1/2 flex h-[290px] w-[212px] origin-center flex-col justify-between overflow-hidden rounded-[11px] backface-hidden will-change-[transform,opacity] md:top-[164.5px] md:h-[329px] md:w-[240px] md:rounded-[12px] ${surfaceClass} ${transitionClass} ${getVisibilityClass(absOffset)}`}
      aria-hidden={!isVisible}
      inert={!isVisible || undefined}
    >
      <article
        aria-label={`${index + 1} dari ${count}: ${service.name}`}
        className="relative flex size-full flex-col justify-between px-[21px] pt-8 pb-[21px] md:px-6 md:pt-9 md:pb-6"
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity ${MOTION_TRANSITION} ${isActive ? "opacity-100" : "opacity-0"
            }`}
        >
          <div className="absolute inset-0 rounded-[inherit] bg-[linear-gradient(150.86deg,var(--ms-color-primary-dark)_20.43%,#197041_119.77%)]" />
          <div className="absolute top-[196px] -left-3 h-[142px] w-[272px] opacity-15 [mask-image:linear-gradient(25deg,white_0%,transparent_100%)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/images/835df.webp"
              alt=""
              width={272}
              height={142}
              loading="lazy"
              decoding="async"
              className="block size-full object-cover"
            />
          </div>
          <div className="absolute -top-[55px] -right-5 size-32 rounded-full bg-[rgba(255,223,152,0.15)] blur-[24px]" />
          <div className="absolute top-[215px] -left-32 size-32 rounded-full bg-[rgba(255,223,152,0.15)] blur-[24px]" />
        </div>

        <span
          className={`absolute right-[21px] top-[13px] z-10 text-right text-[8px] font-bold leading-[11px] tabular-nums transition-colors md:right-6 md:top-[15px] md:text-[9px] md:leading-3 ${MOTION_TRANSITION} ${theme.number}`}
        >
          {String(index + 1).padStart(2, "0")}
        </span>

        <div className="relative z-10 flex h-[88px] w-full items-center justify-center md:h-[100px]">
          <ServiceIllustration id={service.id} isActive={isActive} />
        </div>

        <div className="relative z-10 flex h-[94px] flex-col items-start gap-2 md:h-[107px] md:gap-2.5">
          <h3 className={`text-[15px] font-bold leading-[20px] transition-colors md:text-[17px] md:leading-[23px] ${MOTION_TRANSITION} ${theme.title}`}>
            {service.title}
          </h3>
          <p className={`text-[11px] font-normal leading-[15px] transition-colors md:text-xs md:leading-[17px] ${MOTION_TRANSITION} ${theme.description}`}>
            {service.description}
          </p>
        </div>

        <div className="relative z-10 flex w-full flex-col items-start gap-2 md:gap-2.5">
          <span
            aria-hidden="true"
            className={`block h-px w-full transition-colors ${MOTION_TRANSITION} ${theme.divider}`}
          />
          {isActive ? (
            service.enabled ? (
              <a
                className={`relative inline-flex w-full items-center gap-1.5 text-[10px] font-bold leading-[13px] no-underline transition-colors after:absolute after:-inset-x-6 after:-top-3 after:-bottom-6 after:content-[''] md:text-[11px] md:leading-[15px] ${MOTION_TRANSITION} hover:underline focus-visible:rounded focus-visible:outline-2 focus-visible:outline-focus-dark ${isLaunching ? "cursor-progress opacity-85" : ""} ${theme.label}`}
                href={`/api/sso/launch?app=${service.id}`}
                onClick={handleActiveClick}
                aria-busy={isLaunching || undefined}
              >
                {isLaunching ? (
                  <>
                    <Loader2
                      className="size-3.5 shrink-0 animate-spin motion-reduce:hidden"
                      strokeWidth={2.25}
                      aria-hidden="true"
                    />
                    <span>
                      {status === "slow"
                        ? `Masih mengalihkan ke ${service.name}...`
                        : `Membuka ${service.name}...`}
                    </span>
                  </>
                ) : (
                  <span>
                    {service.name}
                    <span className="sr-only"> (masuk otomatis)</span>
                  </span>
                )}
              </a>
            ) : (
              <button
                type="button"
                data-carousel-controls="true"
                onClick={handleUnavailableClick}
                className={`relative inline-flex w-full cursor-pointer items-center border-0 bg-transparent p-0 text-left text-[10px] font-bold leading-[13px] transition-colors after:absolute after:-inset-x-6 after:-top-3 after:-bottom-6 after:content-[''] md:text-[11px] md:leading-[15px] ${MOTION_TRANSITION} hover:underline focus-visible:rounded focus-visible:outline-2 focus-visible:outline-focus-dark ${theme.label}`}
              >
                <span>
                  {service.name}
                  <span className="sr-only"> (belum tersedia)</span>
                </span>
              </button>
            )
          ) : (
            <span className={`w-full text-[10px] font-bold leading-[13px] transition-colors md:text-[11px] md:leading-[15px] ${MOTION_TRANSITION} ${theme.label}`}>
              {service.name}
            </span>
          )}
        </div>

        <span className="sr-only" aria-live="polite">
          {isActive ? statusLabel : ""}
        </span>

        {!isActive && (
          <button
            type="button"
            onClick={onSelect}
            tabIndex={isVisible ? 0 : -1}
            aria-label={`Tampilkan ${service.name}: ${service.title}`}
            className="absolute inset-0 z-20 cursor-pointer rounded-[inherit] border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus"
          />
        )}
      </article>
    </li>
  );
}
