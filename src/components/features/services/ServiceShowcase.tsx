"use client";

import ShowcaseCard from "@/components/features/services/ShowcaseCard";
import ShowcaseControls from "@/components/features/services/ShowcaseControls";
import { useCarousel } from "@/components/features/services/useCarousel";
import { SERVICES } from "@/lib/services";

const featuredServices = SERVICES;
const initialIndex = Math.max(0, featuredServices.findIndex((service) => service.id === "siska"));

const ARROW_BUTTON_CLASS =
  "absolute top-[36%] z-20 flex size-[44px] cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 transition-transform hover:scale-105 active:scale-95 focus-visible:outline-3 focus-visible:outline-focus";

export default function ServiceShowcase() {
  const count = featuredServices.length;
  const { activeIndex, move, goTo, handlers } = useCarousel(count, initialIndex);
  const activeService = featuredServices[activeIndex];

  return (
    <div
      className="relative mx-auto mt-10 flex h-[390px] w-full max-w-[980px] touch-pan-y cursor-grab items-center justify-center overflow-hidden will-change-[transform,opacity] animate-[heroFadeSlideUp_12s_infinite] motion-reduce:animate-none motion-reduce:opacity-100 motion-reduce:transform-none active:cursor-grabbing md:mt-[54px] md:h-[417px] md:overflow-visible"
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
        onClick={() => move(-1)}
        data-node-id="I259:583;149:671"
        aria-label="Tampilkan layanan sebelumnya"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/layanan/4afb9.svg" alt="" width={43} height={44} className="block h-[44px] w-[43px]" />
      </button>

      <ul className="relative size-full" aria-live="polite" aria-atomic="false">
        {featuredServices.map((service, index) => {
          let offset = (index - activeIndex + count) % count;
          if (offset > count / 2) offset -= count;
          const visible = Math.abs(offset) <= 2;
          const position =
            offset === 0 ? "center" : offset < 0 ? `left-${Math.abs(offset)}` : `right-${offset}`;

          return (
            <ShowcaseCard
              key={service.id}
              service={service}
              index={index}
              count={count}
              position={position}
              visible={visible}
              isActive={offset === 0}
            />
          );
        })}
      </ul>

      <button
        className={`${ARROW_BUTTON_CLASS} right-0`}
        type="button"
        onClick={() => move(1)}
        data-node-id="I259:583;149:673"
        aria-label="Tampilkan layanan berikutnya"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/layanan/f1c16.svg" alt="" width={43} height={44} className="block h-[44px] w-[43px]" />
      </button>

      <ShowcaseControls services={featuredServices} activeIndex={activeIndex} onSelect={goTo} />
      <span className="sr-only">Layanan aktif: {activeService.name}</span>
    </div>
  );
}
