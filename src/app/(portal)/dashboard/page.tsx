import type { Metadata } from "next";
import { redirect } from "next/navigation";
import DashboardInfoGrid from "@/components/features/dashboard/DashboardInfoGrid";
import DashboardServiceExplorer from "@/components/features/dashboard/DashboardServiceExplorer";
import WidgetSummaryGrid from "@/components/features/dashboard/WidgetSummaryGrid";
import DashboardNavbar from "@/components/layout/DashboardNavbar";
import PageContainer from "@/components/ui/PageContainer";
import { getSessionUser, type SsoUser } from "@/lib/sso/session";
import type { PrimaryRole } from "@/lib/sso/verify";

export const metadata: Metadata = { title: "Beranda Saya", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const DEV_DEBUG_USER: SsoUser = {
  id: "dev-debug",
  nim_nip: "22106050001",
  email: "hannah.khairunnisa@student.uin-suka.ac.id",
  name: "Hannah Khairunnisa F.",
  primary_role: "MAHASISWA" satisfies PrimaryRole,
  faculty: "Sains dan Teknologi",
  department: "Informatika",
};

export default async function DashboardPage() {
  const sessionUser = await getSessionUser();
  // Akses sementara tanpa portal-api hanya di mode development untuk debugging UI; produksi tetap mewajibkan sesi.
  const user = sessionUser ?? (process.env.NODE_ENV !== "production" ? DEV_DEBUG_USER : null);
  if (!user) redirect("/login?returnTo=%2Fdashboard");

  return (
    <>
      <DashboardNavbar user={user} />
      <main id="konten" className="min-h-[calc(100svh-106px)] bg-page pt-[clamp(24px,4vw,42px)] pb-[84px]">
        <PageContainer>
          <DashboardServiceExplorer userName={user.name} />
          <DashboardInfoGrid />
          <WidgetSummaryGrid />
        </PageContainer>
      </main>
    </>
  );
}
