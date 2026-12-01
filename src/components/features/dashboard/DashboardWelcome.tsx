"use client";

import { useId } from "react";
import { Search } from "lucide-react";

interface DashboardWelcomeProps {
  userName: string;
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

export default function DashboardWelcome({
  userName,
  searchQuery,
  onSearchChange,
}: DashboardWelcomeProps) {
  const searchId = useId();
  const firstName = userName.trim().split(/\s+/)[0] || "Pengguna";

  return (
    <section
      className="relative isolate overflow-hidden rounded-[16px] bg-brand-primary-dark px-5 py-7 text-page sm:px-9 sm:py-10 lg:min-h-[437px] lg:px-[50px] lg:py-[52px]"
      aria-labelledby="dashboard-title"
    >
      {/* Gradien dasar hero */}
      <div
        className="pointer-events-none absolute inset-0 -z-40 bg-[linear-gradient(145.43deg,var(--ms-color-primary-dark)_6.46%,var(--ms-color-primary)_50.4%,var(--ms-color-primary-dark)_93.51%)]"
        aria-hidden="true"
      />

      {/* Aksen cahaya kuning bergerak sesuai motion context Figma */}
      <div
        className="pointer-events-none absolute -bottom-[252px] -left-[187px] -z-30 size-[384px] rounded-full bg-[rgba(255,223,152,0.15)] blur-[64px] will-change-transform animate-[heroOrbYellow_2s_ease-in-out_infinite] motion-reduce:animate-none"
        aria-hidden="true"
      />

      {/* Lapisan pola batik hero dashboard */}
      <div
        className="pointer-events-none absolute inset-0 -z-20 overflow-hidden"
        aria-hidden="true"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/images/batik-pattern-dash.png"
          alt=""
          width={5444}
          height={1748}
          className="block size-full object-cover object-top"
        />
      </div>

      {/* Ilustrasi mahasiswa di sisi kanan */}
      <div
        className="pointer-events-none absolute right-0 bottom-0 -z-10 hidden aspect-[644/353] w-[min(54%,644px)] overflow-hidden opacity-45 md:block lg:opacity-75"
        aria-hidden="true"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/images/illustration-dash.png"
          alt=""
          width={2576}
          height={1412}
          className="block size-full object-cover object-right-bottom"
        />
      </div>

      <div className="relative z-10 flex w-full max-w-[764px] flex-col items-start gap-4 sm:gap-5 lg:gap-[25px]">
        <p className="text-[20px] leading-tight text-page sm:text-[24px] lg:text-[28px]">
          <span className="font-normal">Halo</span>
          <span className="font-bold">, {firstName}! &#x1F44B;</span>
        </p>

        <h1
          id="dashboard-title"
          className="max-w-[440px] text-[28px] font-bold leading-[1.15] text-page sm:text-[38px] lg:text-[46px]"
        >
          Selamat Datang di{" "}
          <span className="bg-[linear-gradient(179.7deg,var(--ms-color-page)_26.95%,var(--ms-color-primary)_212.72%)] bg-clip-text text-transparent forced-colors:bg-none forced-colors:text-[CanvasText]">
            MySuka
          </span>
        </h1>

        <p className="max-w-[486px] text-sm font-normal leading-[1.45] text-page sm:text-base lg:text-[20px]">
          Akses semua layanan kampus dalam satu akun, lebih mudah, cepat, dan aman.
        </p>

        <div className="w-full">
          <label htmlFor={searchId} className="sr-only">
            Cari layanan MySuka
          </label>
          <div className="flex h-[52px] w-full items-center gap-3.5 rounded-full bg-page px-5 shadow-[0_2px_4px_rgba(0,0,0,0.2)] transition-shadow focus-within:ring-2 focus-within:ring-focus sm:h-[64px] sm:gap-[18px] sm:px-[31px]">
            <Search className="size-5 shrink-0 text-ink-muted" strokeWidth={2} aria-hidden="true" />
            <input
              id={searchId}
              type="search"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Cari layanan di sini..."
              className="min-w-0 flex-1 bg-transparent text-sm font-normal text-ink placeholder:text-ink-muted/80 focus:outline-none sm:text-base lg:text-[20px]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
