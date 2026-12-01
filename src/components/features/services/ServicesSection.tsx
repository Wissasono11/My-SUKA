import ServiceShowcase from "@/components/features/services/ServiceShowcase";
import SectionHeading from "@/components/ui/SectionHeading";

export default function ServicesSection() {
  return (
    <section
      className="relative isolate overflow-hidden bg-page px-[clamp(20px,4vw,48px)] pt-14 pb-12 md:pt-[63px] md:pb-16"
      aria-labelledby="layanan-title"
      data-node-id="259:579"
      data-name="Layanan Section"
    >
      {/* Pola batik geometris latar belakang */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" data-node-id="259:580" aria-hidden="true">
        <div
          className="absolute inset-x-[-11px] top-1/2 h-[clamp(240px,42vw,584px)] -translate-y-1/2 md:top-[131px] md:bottom-0 md:h-auto md:translate-y-0"
          data-node-id="259:582"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/images/batik-patterns.png"
            alt=""
            width={5752}
            height={2336}
            className="block size-full object-cover object-center"
          />
          </div>
        </div>

      <SectionHeading
        id="layanan-title"
        align="center"
        eyebrow="Layanan MySuka"
        title={
          <>
            Semua Kebutuhan Kampus,{" "}
            <span className="bg-[linear-gradient(87.6deg,var(--ms-color-primary)_84.41%,#37cc80_113.65%)] bg-clip-text text-transparent forced-colors:bg-none forced-colors:text-[CanvasText]">
              Satu Ruang
            </span>
          </>
        }
        description="Temukan berbagai layanan digital yang dirancang untuk mendukung aktivitas civitas akademika UIN Sunan Kalijaga"
      />

      <ServiceShowcase />
    </section>
  );
}
