import GoogleIcon from "@/components/features/auth/GoogleIcon";

interface LoginCardProps {
  target: string;
  errorMessage?: string;
}

export default function LoginCard({ target, errorMessage }: LoginCardProps) {
  return (
    <section
      className="w-[min(100%,510px)] rounded-[22px] border border-border bg-surface px-6 pt-[38px] pb-8 text-center shadow-elevation-3 sm:px-[46px] sm:pt-12 sm:pb-[42px]"
      aria-labelledby="login-title"
    >
      <span
        className="mx-auto mb-5 grid size-[58px] place-items-center rounded-[18px] bg-brand-primary-soft text-[28px] text-brand-primary"
        aria-hidden="true"
      >
        ✦
      </span>
      <p className="text-[10px] font-extrabold tracking-[0.12em] text-brand-primary">
        PORTAL TERPADU UIN SUNAN KALIJAGA
      </p>
      <h1
        id="login-title"
        className="mt-3 text-[clamp(29px,4vw,36px)] font-extrabold leading-[1.2] tracking-[-0.8px] text-ink"
      >
        Masuk ke <span className="text-brand-primary">MySuka</span>
      </h1>
      <p className="mx-auto mt-3.5 max-w-[370px] text-sm leading-[1.65] text-ink-muted">
        Gunakan akun Google resmi UIN Sunan Kalijaga untuk mengakses seluruh layanan digital kampus.
      </p>
      {errorMessage && (
        <p
          role="alert"
          className="mt-5 rounded-md border border-warning-border bg-warning-soft px-3.5 py-3 text-left text-[13px] text-warning"
        >
          {errorMessage}
        </p>
      )}
      <a
        className="mt-[30px] flex min-h-[54px] items-center justify-center gap-3 rounded-xl bg-brand-primary px-5 text-sm font-bold text-on-primary no-underline shadow-elevation-2 transition duration-200 hover:-translate-y-0.5 hover:bg-brand-primary-dark hover:shadow-elevation-3"
        href={`/api/sso/login?returnTo=${encodeURIComponent(target)}`}
      >
        <GoogleIcon />
        Masuk dengan akun Google UIN
        <span aria-hidden="true" className="ml-auto text-xl">→</span>
      </a>
      <p className="mt-[19px] text-[11px] text-ink-muted">Akses aman melalui Single Sign-On (SSO)</p>
    </section>
  );
}
