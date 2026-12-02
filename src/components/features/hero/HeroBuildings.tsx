export default function HeroBuildings() {
  return (
    <div
      className="pointer-events-none absolute inset-0 -z-10 will-change-[transform,opacity] animate-[heroFadeSlideUp_12s_infinite] motion-reduce:animate-none motion-reduce:opacity-100 motion-reduce:transform-none"
      aria-hidden="true"
    >
      <div
        className="absolute bottom-0 left-[clamp(-60px,-2.5vw,-36px)] aspect-[657/386] w-[clamp(260px,45.6vw,657px)]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/images/75ab0.webp"
          alt=""
          width={657}
          height={386}
          decoding="async"
          className="block size-full object-cover"
        />
      </div>
      <div
        className="absolute right-[clamp(-60px,-3.2vw,-46px)] bottom-0 aspect-[657/386] w-[clamp(260px,45.6vw,657px)]"
      >
        <div className="size-full -scale-y-100 rotate-180">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/images/75ab0.webp"
            alt=""
            width={657}
            height={386}
            decoding="async"
            className="block size-full object-cover"
          />
        </div>
      </div>
    </div>
  );
}
