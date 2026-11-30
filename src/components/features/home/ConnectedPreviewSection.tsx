import PortalMockup from "@/components/features/home/PortalMockup";

const BENEFITS = [
  "Fleksibel di berbagai perangkat",
  "Satu akun untuk akses berbagai layanan",
];

function MockupBrandBadge() {
  return (
    <div
      className="relative h-[30px] w-[121px] shrink-0 will-change-[transform,opacity] animate-[heroFadeSlideUp_12s_infinite] motion-reduce:animate-none motion-reduce:opacity-100 motion-reduce:transform-none"
      data-node-id="259:601"
    >
      <div className="relative ml-[14.5px] -mt-0.5 h-[34px] w-[98px]" data-node-id="259:602">
        <div
          className="pointer-events-none absolute top-0 left-0 flex h-[34px] w-[94px] items-center justify-center"
          data-node-id="259:603"
          aria-hidden="true"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/mockup/4efde.svg"
            alt=""
            width={93}
            height={31}
            className="block h-[31px] w-[93px] rotate-[1.97deg]"
          />
        </div>
        <span
          className="absolute top-1.5 left-6 w-[73px] text-left text-[length:var(--ms-text-button)] font-semibold leading-normal text-brand-primary-dark [text-shadow:0_2px_5px_rgba(0,0,0,0.25)]"
          data-node-id="259:604"
        >
          MySuka
        </span>
      </div>
      <div
        className="absolute top-0 left-0 flex items-center rounded-[20.5px] bg-page px-[5px] py-1 drop-shadow-[0_4px_2.25px_rgba(0,0,0,0.1)]"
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
        className="mx-auto grid max-w-[1032px] grid-cols-1 items-center gap-8 md:grid-cols-[minmax(0,578px)_minmax(0,420px)] md:gap-8"
        data-node-id="259:587"
      >
        <PortalMockup />

        <div
          className="flex flex-col items-start gap-6 pt-2.5 pb-10 md:pb-6"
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
