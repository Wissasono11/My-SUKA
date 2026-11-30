import PortalMockup from "@/components/features/home/PortalMockup";

const BENEFITS = [
  "Fleksibel di berbagai perangkat",
  "Satu akun untuk akses berbagai layanan",
];

function MockupBrandBadge() {
  return (
    <div
      className="relative inline-flex h-[32px] shrink-0 items-center"
      data-node-id="259:601"
    >
      <div
        className="relative z-10 flex size-[30px] shrink-0 items-center justify-center rounded-full bg-page drop-shadow-[0_4px_2.25px_rgba(0,0,0,0.1)]"
        data-node-id="259:605"
        aria-hidden="true"
      >
        <div className="relative h-[22px] w-5 shrink-0" data-node-id="259:606">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/mockup/10e64.svg"
            alt=""
            width={20}
            height={22}
            className="block h-[22px] w-5"
          />
          <div className="absolute inset-[16.92%_17.4%_18.96%_17.71%]" data-node-id="259:615">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/mockup/00e5f.svg"
              alt=""
              width={13}
              height={14}
              className="block size-full"
            />
          </div>
        </div>
      </div>
      <div
        className="-ml-[15px] flex h-[32px] items-center rounded-r-full border border-l-0 border-border/80 bg-surface/95 pl-[23px] pr-4 shadow-[0_4px_10px_rgba(9,31,19,0.08)] backdrop-blur-[10px]"
        data-node-id="259:602"
      >
        <span
          className="whitespace-nowrap text-[length:var(--ms-text-button)] font-semibold leading-none text-brand-primary-dark"
          data-node-id="259:604"
        >
          MySuka
        </span>
      </div>
    </div>
  );
}

export default function ConnectedPreviewSection() {
  return (
    <section
      className="bg-page px-[clamp(20px,4vw,48px)] pt-10 pb-0 md:pt-[clamp(36px,5vw,64px)]"
      aria-labelledby="genggam-title"
      data-node-id="259:585"
      data-name="Mockup Section"
    >
      <div
        className="mx-auto grid max-w-[1060px] grid-cols-1 items-center gap-8 md:grid-cols-[minmax(0,620px)_minmax(0,400px)] md:gap-10"
        data-node-id="259:587"
      >
        <PortalMockup />

        <div
          className="flex flex-col items-start gap-6 pt-2.5 pb-10 md:pb-16"
          data-node-id="259:589"
          data-name="Akses kapan saja"
        >
          <MockupBrandBadge />
          <h2
            id="genggam-title"
            className="text-[26px] font-bold leading-normal tracking-normal text-ink sm:text-[32px]"
            data-node-id="259:590"
          >
            Di mana saja,{" "}
            <span className="bg-gradient-to-b from-[#1d7849] to-brand-primary-dark bg-clip-text text-transparent forced-colors:bg-none forced-colors:text-[CanvasText]">
              Kapan saja,
            </span>{" "}
            Tetap terhubung.
          </h2>
          <p
            className="max-w-[444px] text-[length:var(--ms-text-lead)] font-normal leading-normal text-ink-muted"
            data-node-id="259:591"
          >
            Dari ruang kelas hingga rumah, akses layanan kampus melalui laptop atau ponsel. MySuka hadir mengikuti aktivitas Anda.
          </p>
          <ul className="grid w-full max-w-[410px] gap-2.5" data-node-id="259:592">
            {BENEFITS.map((item) => (
              <li key={item} className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="grid size-6 flex-none place-items-center rounded-full bg-brand-primary-soft text-[length:var(--ms-text-button)] font-semibold text-brand-primary"
                >
                  ✓
                </span>
                <span className="text-[length:var(--ms-text-button)] font-semibold leading-normal text-ink">
                  {item}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
