import type { Metadata } from "next";
import DashboardReportsSection from "@/components/features/dashboard/DashboardReportsSection";
import DashboardServiceExplorer from "@/components/features/dashboard/DashboardServiceExplorer";
import DashboardNavbar from "@/components/layout/DashboardNavbar";
import SiteFooter from "@/components/layout/SiteFooter";
import PageContainer from "@/components/ui/PageContainer";
import { requirePortalUser } from "@/lib/portal-user";

export const metadata: Metadata = { title: "Beranda Saya", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requirePortalUser("/dashboard");

  return (
    <>
      <DashboardNavbar user={user} />
      <main id="konten" className="min-h-[calc(100svh-106px)] bg-page pt-[clamp(24px,4vw,42px)] pb-[84px]">
        <PageContainer>
          <DashboardServiceExplorer userName={user.name} />
          <DashboardReportsSection />
        </PageContainer>
      </main>
      <SiteFooter />
    </>
  );
}
