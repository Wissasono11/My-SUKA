import type { Service } from "@/constants/services";

interface ShowcaseControlsProps {
  services: readonly Service[];
  activeIndex: number;
  onSelect: (index: number) => void;
}

export default function ShowcaseControls({
  services,
  activeIndex,
  onSelect,
}: ShowcaseControlsProps) {
  return (
    <div
      data-carousel-controls="true"
      className="absolute bottom-0 left-1/2 z-[12] flex -translate-x-1/2 items-center gap-3.5 md:bottom-[1px]"
    >
      <span
        className="text-[11px] font-extrabold tracking-[0.08em] text-brand-primary tabular-nums"
        aria-live="polite"
      >
        {String(activeIndex + 1).padStart(2, "0")} / {String(services.length).padStart(2, "0")}
      </span>
      <div className="flex items-center gap-1.5" aria-label="Pilih layanan">
        {services.map((service, index) => (
          <button
            key={service.id}
            type="button"
            className={`relative h-[9px] flex-none cursor-pointer appearance-none rounded-pill border border-transparent p-0 transition-all before:absolute before:-inset-[7px] before:content-[''] ${
              index === activeIndex ? "w-7 bg-brand-primary" : "w-[9px] bg-border-strong"
            }`}
            onClick={() => onSelect(index)}
            aria-label={`Tampilkan ${service.name}${index === activeIndex ? ", layanan aktif" : ""}`}
            aria-current={index === activeIndex ? "true" : undefined}
            aria-pressed={index === activeIndex}
            data-index={index}
          />
        ))}
      </div>
    </div>
  );
}
