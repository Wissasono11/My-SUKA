import type { Metadata } from "next";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import PageContainer from "@/components/ui/PageContainer";

export const metadata: Metadata = {
  title: "Tentang",
  description: "Tentang MySuka, portal terpadu layanan digital civitas akademika UIN Sunan Kalijaga.",
  alternates: { canonical: "/tentang" },
};

export default function TentangPage() {
  return (
    <>
      <SiteHeader active="tentang" />
      <main id="konten" className="py-[clamp(56px,7vw,88px)]">
        <PageContainer className="max-w-[72ch] space-y-4 text-ink">
          <h1 className="text-[length:var(--ms-text-title)] font-extrabold tracking-[-0.5px] text-ink">
            Tentang MySuka
          </h1>
          <p className="text-[length:var(--ms-text-lead)] leading-[1.65] text-ink-muted">
            MySuka adalah portal terpadu yang menghubungkan layanan digital kampus. Setiap layanan tetap berjalan di sistem dan basis datanya sendiri; portal hanya menyediakan pintu masuk, login tunggal, dan ringkasan aktivitas.
          </p>
          <h2 className="pt-4 text-xl font-extrabold text-ink">Privasi</h2>
          <p className="text-[length:var(--ms-text-lead)] leading-[1.65] text-ink-muted">
            Ringkasan aktivitas di beranda hanya memuat data non-sensitif. Layanan SISKA sengaja tidak menampilkan ringkasan apa pun di portal untuk melindungi kerahasiaan penyintas.
          </p>
          <h2 className="pt-4 text-xl font-extrabold text-ink">Masuk dengan akun kampus</h2>
          <p className="text-[length:var(--ms-text-lead)] leading-[1.65] text-ink-muted">
            Masuk memakai akun Google UIN Sunan Kalijaga. Setelah itu Anda dapat membuka layanan lain tanpa mengisi form login lagi.
          </p>
        </PageContainer>
      </main>
      <SiteFooter />
    </>
  );
}
