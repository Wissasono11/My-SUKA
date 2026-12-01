"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import ShowcaseCard from "@/components/features/services/ShowcaseCard";
import ShowcaseControls from "@/components/features/services/ShowcaseControls";
import { mod, useCarousel } from "@/hooks/useCarousel";
import { SERVICES, type Service, type ServiceId } from "@/constants/services";

const SHOWCASE_ORDER: readonly ServiceId[] = ["siska", "archive", "paas", "sukaketemu", "campusfix"];
const featuredServices: readonly Service[] = SHOWCASE_ORDER.map((id) =>
  SERVICES.find((service) => service.id === id),
).filter((service): service is Service => Boolean(service));

const WINDOW_OFFSETS = [-4, -3, -2, -1, 0, 1, 2, 3, 4] as const;

const ARROW_BUTTON_CLASS =
  "absolute top-[44%] z-40 flex h-[44px] w-[43px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border/80 bg-surface/95 p-0 shadow-elevation-1 backdrop-blur-xs transition-[transform,background-color] hover:scale-105 hover:bg-brand-primary-soft/80 active:scale-95 focus-visible:outline-3 focus-visible:outline-focus md:top-[136px] md:translate-y-0";

export default function ServiceShowcase() {
  const count = featuredServices.length;
  const { activeIndex, trackIndex, dragCards, isDragging, wasDraggedRef, move, goTo, handlers } =
    useCarousel(count, 0);
  const activeService = featuredServices[activeIndex];
  const virtualPosition = trackIndex - dragCards;

  return (
    <div
      className="relative mx-auto mt-10 flex h-[390px] w-full max-w-[980px] select-none touch-pan-y cursor-grab items-center justify-center overflow-hidden active:cursor-grabbing md:mt-[54px] md:h-[417px] md:overflow-visible"
      aria-label="Layanan digital MySuka"
      role="region"
      aria-roledescription="carousel"
      data-node-id="259:583"
      data-name="Component 2"
      data-active-index={activeIndex}
      data-active-service={activeService?.id}
      tabIndex={0}
      {...handlers}
    >
      <button
        className={`${ARROW_BUTTON_CLASS} left-0`}
        type="button"
        data-carousel-arrow="true"
        onClick={() => move(-1)}
        onPointerDown={(event) => event.stopPropagation()}
        data-node-id="I259:583;149:671"
        aria-label="Tampilkan layanan sebelumnya"
      >
        <ChevronLeft className="pointer-events-none size-5 text-brand-primary-dark" strokeWidth={2.25} aria-hidden="true" />
      </button>

      <ul
        className="relative size-full [--step-1:132px] [--step-2:220px] [--step-3:270px] md:[--step-1:168px] md:[--step-2:256px] md:[--step-3:335px] lg:[--step-1:190px] lg:[--step-2:333px] lg:[--step-3:420px]"
        aria-live="polite"
        aria-atomic="false"
      >
        {WINDOW_OFFSETS.map((delta) => {
          const track = trackIndex + delta;
          const index = mod(track, count);
          const service = featuredServices[index];
          const offset = track - virtualPosition;
          const isActive = Math.round(offset) === 0;

          return (
            <ShowcaseCard
              key={track}
              service={service}
              index={index}
              count={count}
              offset={offset}
              isDragging={isDragging}
              isActive={isActive}
              onSelect={() => {
                if (wasDraggedRef.current) return;
                goTo(index);
              }}
            />
          );
        })}
      </ul>

      <button
        className={`${ARROW_BUTTON_CLASS} right-0`}
        type="button"
        data-carousel-arrow="true"
        onClick={() => move(1)}
        onPointerDown={(event) => event.stopPropagation()}
        data-node-id="I259:583;149:673"
        aria-label="Tampilkan layanan berikutnya"
      >
        <ChevronRight className="pointer-events-none size-5 text-brand-primary-dark" strokeWidth={2.25} aria-hidden="true" />
      </button>

      <ShowcaseControls services={featuredServices} activeIndex={activeIndex} onSelect={goTo} />
      <span className="sr-only">Layanan aktif: {activeService.name}</span>
    </div>
  );
}
