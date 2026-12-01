import HeroSection from "@/components/features/hero/HeroSection";
import ConnectedPreviewSection from "@/components/features/home/ConnectedPreviewSection";
import ServicesSection from "@/components/features/services/ServicesSection";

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
      <main id="konten" className="relative z-0 overflow-x-clip bg-page">
        <HeroSection />
        <ServicesSection />
        <ConnectedPreviewSection />
      </main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
