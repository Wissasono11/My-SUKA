import HeroSection from "@/components/features/hero/HeroSection";
import ConnectedPreviewSection from "@/components/features/home/ConnectedPreviewSection";
import ServiceShowcase from "@/components/features/services/ServiceShowcase";
import SiteFooter from "@/components/layout/SiteFooter";
import SectionHeading from "@/components/ui/SectionHeading";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "MySuka",
  inLanguage: "id-ID",
  description: "Portal layanan digital civitas akademika UIN Sunan Kalijaga.",
};

export default function HomePage() {
  return (
    <>
      <main id="konten" className="overflow-x-clip bg-page">
        <HeroSection />

        <section
          className="relative isolate overflow-hidden bg-page px-[clamp(20px,4vw,48px)] pt-14 pb-12 md:pt-[63px] md:pb-16"
          aria-labelledby="layanan-title"
          data-node-id="259:579"
          data-name="Layanan Section"
        >
          {/* Pola batik geometris latar belakang sesuai Figma */}
          <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" data-node-id="259:580" aria-hidden="true">
            <div
              className="absolute inset-x-[-11px] top-[131px] bottom-0 opacity-20 [mask-image:url('/layanan/4c852.svg')] [mask-position:center_top] [mask-repeat:no-repeat] [mask-size:100%_100%]"
              data-node-id="259:582"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/layanan/6ce42.png" alt="" className="block size-full object-cover" />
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

        <ConnectedPreviewSection />
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
