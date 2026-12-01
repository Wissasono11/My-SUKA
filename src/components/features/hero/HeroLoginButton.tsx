import Link from "next/link";

export default function HeroLoginButton() {
  return (
    <div
      className="will-change-[transform,opacity] animate-[heroFadeSlideUpDelay400_12s_infinite] motion-reduce:animate-none motion-reduce:opacity-100 motion-reduce:transform-none"
      data-node-id="259:577"
    >
      <Link
        href="/login"
        className="inline-block h-10 w-[237px] rounded-pill no-underline transition duration-200 hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-focus-dark focus-visible:outline-offset-4"
        data-node-id="40:19"
      >
        <span
          className="flex size-full items-center justify-center rounded-pill bg-surface py-[9px] pr-[17px] pl-[26px] drop-shadow-[0_8px_5px_rgba(0,0,0,0.25)] drop-shadow-[0_20px_12.5px_rgba(0,0,0,0.25)]"
          data-node-id="40:2"
        >
          <span className="inline-flex items-center gap-3" data-node-id="40:3">
            <span
              className="whitespace-nowrap text-[length:var(--ms-text-button)] font-semibold leading-none tracking-normal text-ink-muted"
              data-node-id="40:4"
            >
              Masuk Dengan Akun UIN
            </span>
            <span className="inline-flex h-[22px] w-5 shrink-0 items-center justify-center" data-node-id="40:5" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/hero/d39d2.svg"
                alt=""
                width={20}
                height={22}
                className="block h-[22px] w-5"
              />
            </span>
          </span>
        </span>
      </Link>
    </div>
  );
}
