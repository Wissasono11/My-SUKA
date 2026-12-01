import HeroBrandBadge from "@/components/features/hero/HeroBrandBadge";
import HeroBuildings from "@/components/features/hero/HeroBuildings";
import HeroLoginButton from "@/components/features/hero/HeroLoginButton";

const HERO_TITLE_LINE_CLASS =
  "block pt-[0.04em] pb-[0.14em] -mt-[0.04em] -mb-[0.14em] bg-[linear-gradient(179.9deg,var(--ms-color-surface)_18.31%,var(--ms-color-primary)_259.55%)] bg-clip-text text-transparent will-change-[transform,opacity] animate-[heroTitleReveal_12s_infinite] motion-reduce:animate-none motion-reduce:opacity-100 motion-reduce:transform-none forced-colors:bg-none forced-colors:text-[CanvasText]";

export default function HeroSection() {
  return (
    <section
      className="relative isolate flex min-h-[460px] items-center justify-center overflow-hidden bg-brand-primary-dark px-3 pt-4 pb-6 text-on-primary sm:min-h-[520px] sm:px-4 sm:pt-6 sm:pb-8 md:min-h-[716px] md:px-[clamp(20px,5.2vw,75px)] md:pt-[73px] md:pb-[75px]"
      aria-labelledby="hero-title"
      data-node-id="259:500"
      data-name="Hero Section"
    >
      {/* Lapisan gradien dasar & pola logo UIN */}
      <div
        className="absolute inset-0 -z-40 bg-[linear-gradient(145.43deg,var(--ms-color-primary-dark)_6.46%,var(--ms-color-primary)_50.4%,var(--ms-color-primary-dark)_93.51%)]"
        data-node-id="259:501"
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute inset-0 -z-30 overflow-hidden" data-node-id="385:6576" aria-hidden="true">
        <div
          className="absolute -inset-x-[120px] -top-3 -bottom-[54px] opacity-10 [mask-image:url('/hero/d9c0b.svg')] [mask-position:center] [mask-repeat:no-repeat] [mask-size:100%_100%]"
          data-node-id="385:6578"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/hero/6ce42.png" alt="" className="block size-full object-cover" />
        </div>
      </div>

      {/* Aksen cahaya ambien bergerak */}
      <div
        className="pointer-events-none absolute -top-[3px] -right-[31px] -z-20 size-[240px] rounded-full bg-[rgba(255,223,152,0.2)] blur-[64px] will-change-transform animate-[heroOrbYellow_12s_ease-in-out_infinite] motion-reduce:animate-none md:size-[384px]"
        data-node-id="259:513"
        data-name="Aksen Lingkaran Kuning"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-[2px] left-0 -z-20 size-[200px] rounded-full bg-[rgba(143,214,166,0.2)] blur-[64px] will-change-transform animate-[heroOrbGreen_12s_ease-in-out_infinite] motion-reduce:animate-none md:size-[320px]"
        data-node-id="259:514"
        data-name="Aksen Lingkaran Hijau"
        aria-hidden="true"
      />

      <HeroBuildings />

      {/* Bingkai konten utama */}
      <div
        className="relative flex min-h-[380px] w-full max-w-[1288px] items-center justify-center rounded-lg border border-white/[0.16] px-3.5 py-7 drop-shadow-[0_2px_3px_rgba(0,0,0,0.15)] sm:min-h-[420px] sm:px-5 sm:py-9 md:min-h-[568px] md:px-8 md:py-16"
        data-node-id="363:2592"
      >
        <div
          className="flex w-full max-w-[860px] flex-col items-center gap-[18px] text-center md:gap-[23px]"
          data-node-id="259:516"
          data-name="Text"
        >
          <HeroBrandBadge />
          <h1
            id="hero-title"
            className="m-0 w-full max-w-[860px] text-center text-[1.625rem] font-bold leading-[1.18] tracking-normal text-balance drop-shadow-[0_2px_5px_rgba(0,0,0,0.25)] sm:text-[clamp(1.75rem,7vw,2.25rem)] md:text-[clamp(1.875rem,1.25rem+2.3vw,2.875rem)]"
            data-node-id="259:575"
          >
            <span className={HERO_TITLE_LINE_CLASS}>Satu Ruang Digital untuk Civitas</span>{" "}
            <span className={HERO_TITLE_LINE_CLASS}>Akademika UIN Sunan Kalijaga</span>
          </h1>
          <p
            className="m-0 max-w-[656px] text-[0.9375rem] font-normal leading-[1.45] tracking-normal text-surface will-change-[transform,opacity] animate-[heroFadeSlideUpDelay250_12s_infinite] motion-reduce:animate-none motion-reduce:opacity-100 motion-reduce:transform-none md:text-[length:var(--ms-text-lead)]"
            data-node-id="259:576"
          >
            Layanan digital kampus yang terintegrasi, dirancang untuk mendukung aktivitas seluruh
            civitas akademika UIN Sunan Kalijaga.
          </p>
          <HeroLoginButton />
        </div>
      </div>
    </section>
  );
}
