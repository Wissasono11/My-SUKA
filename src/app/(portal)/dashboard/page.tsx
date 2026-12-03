import type { Metadata } from "next";
import { redirect } from "next/navigation";
import DashboardReportsSection from "@/components/features/dashboard/DashboardReportsSection";
import DashboardServiceExplorer from "@/components/features/dashboard/DashboardServiceExplorer";
import SessionIdleMonitor from "@/components/features/dashboard/SessionIdleMonitor";
import DashboardNavbar from "@/components/layout/DashboardNavbar";
import SiteFooter from "@/components/layout/SiteFooter";
import PageContainer from "@/components/ui/PageContainer";
import { getSessionMetadata } from "@/lib/sso/session";

export const metadata: Metadata = { title: "Beranda Saya", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getSessionMetadata();
  if (!session) redirect("/login?returnTo=%2Fdashboard");
  const { user, idleExpiresAt, absExpiresAt, warnBeforeSeconds } = session;

  return (
    <>
      <DashboardNavbar user={user} />
      <SessionIdleMonitor
        idleExpiresAt={idleExpiresAt}
        absExpiresAt={absExpiresAt}
        warnBeforeSeconds={warnBeforeSeconds}
      />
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
