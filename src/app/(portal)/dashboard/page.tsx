import type { Metadata } from "next";
import { redirect } from "next/navigation";
import DashboardInfoGrid from "@/components/features/dashboard/DashboardInfoGrid";
import IdentityProviderPanel from "@/components/features/dashboard/IdentityProviderPanel";
import DashboardWelcome from "@/components/features/dashboard/DashboardWelcome";
import WidgetSummaryGrid from "@/components/features/dashboard/WidgetSummaryGrid";
import DashboardNavbar from "@/components/layout/DashboardNavbar";
import PageContainer from "@/components/ui/PageContainer";
import SectionHeading from "@/components/ui/SectionHeading";
import ServiceCard from "@/components/ui/ServiceCard";
import { SERVICES } from "@/constants/services";
import { getSessionUser } from "@/lib/sso/session";

export const metadata: Metadata = { title: "Beranda Saya", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?returnTo=%2Fdashboard");

  return (
    <>
      <DashboardNavbar user={user} />
      <main id="konten" className="min-h-[calc(100svh-72px)] bg-page pt-[clamp(34px,5vw,62px)] pb-[84px]">
        <PageContainer>
          <DashboardWelcome userName={user.name} />

          <section className="mt-[clamp(48px,6vw,72px)]" aria-labelledby="dashboard-services-title">
            <SectionHeading
              id="dashboard-services-title"
              eyebrow="JELAJAHI EKOSISTEM KAMPUS"
              title="Layanan My-SUKA"
              description="Pilih layanan sesuai kebutuhan Anda. Satu akun untuk mengakses seluruh layanan."
              action={
                <span className="whitespace-nowrap rounded-pill border border-border bg-surface px-[11px] py-[7px] text-[11px] font-bold text-brand-primary">
                  {SERVICES.length} layanan tersedia
                </span>
              }
            />
            <ul className="grid list-none grid-cols-1 gap-[13px] p-0 sm:grid-cols-2 sm:gap-[18px] lg:grid-cols-3">
              {SERVICES.map((service, index) => (
                <ServiceCard key={service.id} service={service} index={index} />
              ))}
            </ul>
          </section>

          <IdentityProviderPanel user={user} />
          <DashboardInfoGrid />
          <WidgetSummaryGrid />
        </PageContainer>
      </main>
    </>
  );
}
