import Link from "next/link";

type Active = "home" | "layanan" | "tentang";

export default function SiteHeader({ active }: { active?: Active }) {
  const cur = (k: Active) => (active === k ? "page" : undefined);
  return (
    <header className="relative z-20 border-b border-border bg-surface">
      <div className="mx-auto flex min-h-[66px] w-[min(100%-24px,1200px)] items-center gap-3 sm:w-[min(100%-40px,1200px)] md:min-h-[76px] md:gap-[22px]">
        <Link
          className="inline-flex items-center gap-2.5 text-base font-extrabold text-brand-primary no-underline md:text-[18px]"
          href="/"
        >
          <span
            className="grid size-[30px] place-items-center rounded-md bg-brand-primary text-sm text-on-primary md:size-[34px]"
            aria-hidden="true"
          >
            M
          </span>
          <span>MySuka</span>
        </Link>
        <nav aria-label="Navigasi utama" className="ml-auto flex gap-0 md:gap-2">
          <Link
            href="/"
            aria-current={cur("home")}
            className="rounded-[9px] px-1.5 py-[9px] text-[10px] font-semibold text-ink-muted no-underline transition-colors hover:bg-brand-primary-soft hover:text-brand-primary aria-[current=page]:bg-brand-primary-soft aria-[current=page]:text-brand-primary sm:px-2 sm:text-[11px] md:px-[13px] md:py-2.5 md:text-[13px]"
          >
            Beranda
          </Link>
          <Link
            href="/layanan"
            aria-current={cur("layanan")}
            className="rounded-[9px] px-1.5 py-[9px] text-[10px] font-semibold text-ink-muted no-underline transition-colors hover:bg-brand-primary-soft hover:text-brand-primary aria-[current=page]:bg-brand-primary-soft aria-[current=page]:text-brand-primary sm:px-2 sm:text-[11px] md:px-[13px] md:py-2.5 md:text-[13px]"
          >
            Layanan
          </Link>
          <Link
            href="/tentang"
            aria-current={cur("tentang")}
            className="rounded-[9px] px-1.5 py-[9px] text-[10px] font-semibold text-ink-muted no-underline transition-colors hover:bg-brand-primary-soft hover:text-brand-primary aria-[current=page]:bg-brand-primary-soft aria-[current=page]:text-brand-primary sm:px-2 sm:text-[11px] md:px-[13px] md:py-2.5 md:text-[13px]"
          >
            Tentang
          </Link>
        </nav>
        <Link
          className="inline-flex min-h-[42px] items-center justify-center rounded-md bg-brand-primary px-2.5 text-[11px] font-bold text-on-primary no-underline transition-colors hover:bg-brand-primary-dark sm:px-[18px] sm:text-[13px]"
          href="/login"
        >
          Masuk
        </Link>
      </div>
    </header>
  );
}
