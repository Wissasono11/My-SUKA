import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import mysukaLoginSvg from "@/assets/svg/mysuka-login.svg";
import Toaster from "@/components/ui/Toaster";
import "@/styles/globals.css";

const jakarta = localFont({
  src: "../assets/fonts/PlusJakartaSans-latin.woff2",
  weight: "200 800",
  display: "swap",
  variable: "--font-jakarta",
  fallback: ["ui-sans-serif", "system-ui", "Segoe UI", "sans-serif"],
});

const siteUrl = (process.env.APP_BASE_URL ?? "http://localhost:3000").replace(/\/+$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "MySuka | Portal Layanan UIN Sunan Kalijaga", template: "%s | MySuka" },
  description: "Akses SukaKetemu, CampusFix, SISKA, Archive, dan PaaS Praktikum UIN Sunan Kalijaga dengan satu akun.",
  applicationName: "MySuka",
  icons: { icon: [{ url: mysukaLoginSvg.src, type: "image/svg+xml" }] },
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "MySuka",
    url: "/",
    title: "MySuka | Portal Layanan UIN Sunan Kalijaga",
    description: "Akses SukaKetemu, CampusFix, SISKA, Archive, dan PaaS Praktikum UIN Sunan Kalijaga dengan satu akun.",
  },
  twitter: {
    card: "summary",
    title: "MySuka | Portal Layanan UIN Sunan Kalijaga",
    description: "Akses layanan kampus UIN Sunan Kalijaga dengan satu akun.",
  },
};

export const viewport: Viewport = { themeColor: "#155E38", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={jakarta.variable}>
      <body>
        <a
          className="fixed -top-[100px] left-4 z-[100] rounded-md bg-surface px-4 py-3 text-ink shadow-elevation-2 focus:top-3"
          href="#konten"
        >
          Lewati ke konten utama
        </a>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
