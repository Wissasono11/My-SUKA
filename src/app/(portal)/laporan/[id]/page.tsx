import type { Metadata } from "next";
import { notFound } from "next/navigation";
import LaporanDetail from "@/components/features/laporan/LaporanDetail";
import DashboardNavbar from "@/components/layout/DashboardNavbar";
import SiteFooter from "@/components/layout/SiteFooter";
import PageContainer from "@/components/ui/PageContainer";
import { getReportById } from "@/constants/laporan";
import { requirePortalUser } from "@/lib/portal-user";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const report = getReportById(id);
  return {
    title: report ? `Detail Laporan ${report.code}` : "Detail Laporan",
    robots: { index: false, follow: false },
  };
}

export default async function DetailLaporanPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requirePortalUser(`/laporan/${id}`);
  const report = getReportById(id);
  if (!report) notFound();

  return (
    <>
      <DashboardNavbar user={user} />
      <main id="konten" className="min-h-[calc(100svh-106px)] bg-page pt-5 pb-[84px]">
        <PageContainer>
          <LaporanDetail report={report} />
        </PageContainer>
      </main>
      <SiteFooter />
    </>
  );
}
