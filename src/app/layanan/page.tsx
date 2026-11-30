import type { Metadata } from "next";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import PageContainer from "@/components/ui/PageContainer";
import ServiceCard from "@/components/ui/ServiceCard";
import { SERVICES } from "@/lib/services";

export const metadata: Metadata = {
  title: "Layanan",
  description: "Daftar layanan digital UIN Sunan Kalijaga: SukaKetemu, CampusFix, SISKA, Archive, dan PaaS Praktikum.",
  alternates: { canonical: "/layanan" },
};

export default function LayananPage() {
  return (
    <>
      <SiteHeader active="layanan" />
      <main id="konten" className="py-[clamp(56px,7vw,88px)]">
        <PageContainer>
          <h1 className="text-[length:var(--ms-text-title)] font-extrabold tracking-[-0.5px] text-ink">
            Layanan kampus
          </h1>
          <p className="mt-2 max-w-[680px] text-[length:var(--ms-text-lead)] text-ink-muted">
            Pilih layanan yang Anda butuhkan. Masuk satu kali, berpindah layanan tanpa login ulang.
          </p>
          <ul className="mt-7 grid grid-cols-1 gap-[18px] sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((s, i) => (
              <ServiceCard key={s.id} service={s} index={i} />
            ))}
          </ul>
        </PageContainer>
      </main>
      <SiteFooter />
    </>
  );
}
