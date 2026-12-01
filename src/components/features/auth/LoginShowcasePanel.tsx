const BENEFITS = [
  "Sekali masuk, semua layanan terbuka",
  "Privasi dan data tetap terlindungi",
  "Bisa dibuka melalui HP dan Laptop",
] as const;

export default function LoginShowcasePanel() {
  return (
    <aside
      aria-label="Informasi ekosistem layanan MySuka"
      data-node-id="401:3202"
      className="relative isolate flex h-full min-h-[480px] flex-col justify-between overflow-hidden rounded-[16px] bg-[linear-gradient(160.93deg,#1d7849_7%,var(--ms-color-primary-dark)_94.08%)] px-7 py-10 text-surface sm:px-10 sm:py-12 lg:min-h-0 lg:px-12 lg:pt-[163px] lg:pb-[74px]"
    >
      {/* Lapisan pola logo UIN bermasker di bagian atas (proporsi tepat sesuai Figma 401:3225) */}
      <div
        className="pointer-events-none absolute -top-[6.51%] -left-[32.69%] -z-20 h-[106.51%] w-[142.2%] overflow-hidden [mask-image:url('/login/abc81.svg')] [mask-position:left_top] [mask-repeat:no-repeat] [mask-size:100%_100%]"
        data-node-id="401:3225"
        aria-hidden="true"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/login/6ce42.png"
          alt=""
          className="mt-[-0.78%] ml-[-31.01%] block h-[45.07%] w-[151.26%] max-w-none -rotate-[0.38deg] skew-x-[0.3deg] object-cover"
        />
      </div>

      {/* Lapisan foto gedung kampus UIN Sunan Kalijaga dengan tint hijau hanya pada siluet bangunan */}
      <div
        className="pointer-events-none absolute inset-x-0 top-[36.42%] -z-10 h-[41.09%] overflow-hidden [mask-image:linear-gradient(179deg,rgba(255,255,255,0.85)_0%,transparent_100%)]"
        data-node-id="401:3230"
        aria-hidden="true"
      >
        <div className="relative h-full w-[106.84%]" data-node-id="401:3234">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/login/dc57c.png"
            alt=""
            width={719}
            height={404}
            className="block size-full object-cover object-left-top"
          />
          <div
            className="absolute inset-0 bg-[#0b3520] mix-blend-color [mask-image:url('/login/dc57c.png')] [mask-position:left_top] [mask-repeat:no-repeat] [mask-size:100%_100%]"
            data-node-id="401:3238"
          />
        </div>
      </div>

      {/* Aksen cahaya ambien bawah sesuai posisi grid 401:3228–3229 */}
      <div
        className="pointer-events-none absolute top-[137%] -left-[32.69%] -z-20 h-[34.5%] w-[71.1%] rounded-full bg-[rgba(135,198,149,0.2)] blur-[64px]"
        data-node-id="401:3228"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-[137%] left-[38.4%] -z-20 h-[34.5%] w-[71.1%] rounded-full bg-[rgba(177,242,190,0.15)] blur-[64px]"
        data-node-id="401:3229"
        aria-hidden="true"
      />

      {/* Salinan utama & daftar manfaat */}
      <div className="relative z-10 max-w-[593px]" data-node-id="401:3207">
        <h2
          className="text-[28px] font-bold leading-[1.25] tracking-[-0.9px] text-surface sm:text-[34px] lg:text-[36px]"
          data-node-id="401:3209"
        >
          Semua Layanan Kampus dalam{" "}
          <span className="bg-[linear-gradient(266deg,var(--ms-color-surface)_64.8%,var(--ms-color-primary-soft)_105.21%)] bg-clip-text text-transparent forced-colors:bg-none forced-colors:text-[CanvasText]">
            Satu Akses
          </span>
          .
        </h2>
        <p
          className="mt-5 max-w-[552px] text-sm font-normal leading-[22px] text-brand-primary-soft"
          data-node-id="401:3211"
        >
          Ekosistem terintegrasi untuk layanan akademik, administrasi kampus, dan keselamatan civitas secara aman dan terpercaya.
        </p>
      </div>

      <ul className="relative z-10 mt-14 flex max-w-[410px] flex-col gap-2.5 lg:mt-0" data-node-id="401:3212">
        {BENEFITS.map((benefit) => (
          <li key={benefit} className="flex items-center gap-2 text-sm font-semibold text-brand-primary-soft">
            <span className="grid size-6 shrink-0 place-items-center text-sm" aria-hidden="true">
              ✓
            </span>
            <span>{benefit}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
