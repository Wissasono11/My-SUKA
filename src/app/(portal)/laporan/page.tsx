import type { Metadata } from "next";
import LaporanExplorer from "@/components/features/laporan/LaporanExplorer";
import DashboardNavbar from "@/components/layout/DashboardNavbar";
import SiteFooter from "@/components/layout/SiteFooter";
import PageContainer from "@/components/ui/PageContainer";
import { requirePortalUser } from "@/lib/portal-user";

export const metadata: Metadata = {
  title: "Laporan Kampus",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function LaporanPage() {
  const user = await requirePortalUser("/laporan");

  return (
    <>
      <DashboardNavbar user={user} />
      <main id="konten" className="min-h-[calc(100svh-106px)] bg-page pt-5 pb-[84px]">
        <PageContainer>
          <LaporanExplorer />
        </PageContainer>
      </main>
      <SiteFooter />
    </>
  );
}
