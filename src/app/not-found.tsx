import Link from "next/link";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import PageContainer from "@/components/ui/PageContainer";

export const metadata = { title: "Halaman tidak ditemukan", robots: { index: false } };

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="konten" className="py-[clamp(56px,7vw,88px)]">
        <PageContainer narrow>
          <h1 className="text-[length:var(--ms-text-title)] font-extrabold tracking-[-0.5px] text-ink">
            Halaman tidak ditemukan
          </h1>
          <p className="mt-2 mb-6 text-[length:var(--ms-text-lead)] text-ink-muted">
            Alamat yang Anda buka tidak tersedia.
          </p>
          <Link
            className="inline-flex min-h-[42px] items-center justify-center rounded-md bg-brand-primary px-[18px] text-[13px] font-bold text-on-primary no-underline transition-colors hover:bg-brand-primary-dark"
            href="/"
          >
            Kembali ke beranda
          </Link>
        </PageContainer>
      </main>
      <SiteFooter />
    </>
  );
}
