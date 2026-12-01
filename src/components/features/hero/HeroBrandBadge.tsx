export default function HeroBrandBadge() {
  return (
    <div
      className="relative inline-flex h-[32px] shrink-0 items-center will-change-[transform,opacity] animate-[heroFadeSlideUp_12s_infinite] motion-reduce:animate-none motion-reduce:opacity-100 motion-reduce:transform-none"
      data-node-id="259:517"
    >
      <div
        className="relative z-10 size-[30px] shrink-0"
        data-node-id="259:521"
        aria-hidden="true"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/svg/mysuka.svg"
          alt=""
          width={39}
          height={39}
          className="pointer-events-none absolute -top-[0.5px] -left-[4.5px] block size-[39px] max-w-none"
        />
      </div>
      <div
        className="-ml-[15px] flex h-[32px] items-center rounded-r-full border border-l-0 border-white/30 bg-[linear-gradient(125deg,rgba(255,255,255,0.26)_0%,rgba(255,255,255,0.08)_100%)] pl-[23px] pr-4 shadow-[0_4px_4.5px_rgba(0,0,0,0.1)] backdrop-blur-[10px]"
        data-node-id="259:518"
      >
        <span
          className="whitespace-nowrap text-[14px] font-semibold leading-none text-surface [text-shadow:0_2px_5px_rgba(0,0,0,0.25)]"
          data-node-id="259:520"
        >
          MySuka
        </span>
      </div>
    </div>
  );
}
