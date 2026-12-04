export default function PortalMockup() {
  return (
    <div
      className="relative z-0 order-2 mx-auto -mb-[10%] aspect-[1920/1660] w-full max-w-[620px] self-end md:order-none"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/images/mockup-section.webp"
        alt="Pratinjau portal MySuka pada layar desktop iMac 24 inci dan ponsel"
        width={1920}
        height={1660}
        loading="lazy"
        decoding="async"
        className="pointer-events-none block size-full object-contain"
      />
    </div>
  );
}
