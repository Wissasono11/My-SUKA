"use client";

import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Eye, EyeOff } from "lucide-react";

interface LoginCardProps {
  target: string;
  errorMessage?: string;
}

interface FieldErrors {
  identifier?: string;
  password?: string;
}

function fieldBoxClass(hasError?: string): string {
  return [
    "flex items-center gap-2 rounded-[8px] border bg-surface px-4 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-colors focus-within:ring-2 focus-within:ring-focus/30",
    hasError
      ? "border-danger focus-within:border-danger"
      : "border-brand-primary-soft focus-within:border-brand-primary",
  ].join(" ");
}

function validateIdentifier(value: string): string | undefined {
  if (!value.trim()) return "Masukkan email, NIM, atau NIP Anda.";
  return undefined;
}

function validatePassword(value: string): string | undefined {
  if (!value) return "Masukkan kata sandi Anda.";
  return undefined;
}

export default function LoginCard({ target, errorMessage }: LoginCardProps) {
  const router = useRouter();
  const headingId = useId();
  const identifierId = useId();
  const identifierErrorId = useId();
  const passwordId = useId();
  const passwordErrorId = useId();
  const toggleWarningId = useId();
  const rememberId = useId();
  const forgotHelpId = useId();

  const identifierRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [dirty, setDirty] = useState({ identifier: false, password: false });
  const [forgotOpen, setForgotOpen] = useState(false);
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const ssoHref = `/api/sso/login?returnTo=${encodeURIComponent(target)}`;

  function handleIdentifierChange(value: string) {
    setIdentifier(value);
    setDirty((prev) => ({ ...prev, identifier: true }));
    if (errors.identifier && !validateIdentifier(value)) {
      setErrors((prev) => ({ ...prev, identifier: undefined }));
    }
    if (serverError) setServerError("");
  }

  function handlePasswordChange(value: string) {
    setPassword(value);
    setDirty((prev) => ({ ...prev, password: true }));
    if (errors.password && !validatePassword(value)) {
      setErrors((prev) => ({ ...prev, password: undefined }));
    }
    if (serverError) setServerError("");
  }

  function handleBlur(field: "identifier" | "password") {
    if (!dirty[field]) return;
    setErrors((prev) => ({
      ...prev,
      [field]: field === "identifier" ? validateIdentifier(identifier) : validatePassword(password),
    }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const nextErrors: FieldErrors = {
      identifier: validateIdentifier(identifier),
      password: validatePassword(password),
    };
    setErrors(nextErrors);

    if (nextErrors.identifier) {
      identifierRef.current?.focus();
      return;
    }
    if (nextErrors.password) {
      passwordRef.current?.focus();
      return;
    }

    setSubmitting(true);
    setServerError("");
    try {
      const response = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        const messages: Record<string, string> = {
          invalid_credentials: "NIM/NIP, email, atau kata sandi tidak sesuai, atau akun tidak aktif.",
          rate_limited: "Terlalu banyak percobaan login. Silakan coba kembali beberapa saat lagi.",
          identity_unavailable: "Layanan autentikasi sementara tidak tersedia. Silakan coba lagi.",
          unavailable: "Sesi tidak dapat dibuat saat ini. Silakan coba lagi.",
        };
        setServerError(messages[result.error] ?? "Login gagal. Silakan periksa kembali data Anda.");
        return;
      }
      setPassword("");
      router.replace(target);
      router.refresh();
    } catch {
      setServerError("Tidak dapat terhubung ke layanan login. Periksa koneksi dan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      className="mx-auto flex w-full max-w-[420px] flex-col gap-[23px]"
      aria-labelledby={headingId}
      data-node-id="212:2884"
    >
      <div className="flex flex-col gap-1 text-center" data-node-id="212:2885">
        <h1
          id={headingId}
          className="bg-[linear-gradient(121.27deg,#1d7849_34.6%,var(--ms-color-primary-dark)_64.22%)] bg-clip-text text-[28px] font-bold leading-tight text-transparent forced-colors:bg-none forced-colors:text-[CanvasText]"
          data-node-id="212:2887"
        >
          Selamat Datang Kembali
        </h1>
        <p className="text-sm font-normal leading-[22px] text-ink-muted" data-node-id="212:2889">
          Masuk menggunakan akun UIN Sunan Kalijaga Anda untuk mengakses layanan kampus
        </p>
      </div>

      {errorMessage && (
        <p
          role="alert"
          className="rounded-md border border-warning-border bg-warning-soft px-3.5 py-3 text-left text-[13px] text-warning"
        >
          {errorMessage}
        </p>
      )}

      <form
        onSubmit={handleSubmit}
        method="POST"
        noValidate
        aria-labelledby={headingId}
        className="flex flex-col gap-4 pt-2"
        data-node-id="212:2890"
      >
        {/* Email / NIM */}
        <div className="flex flex-col gap-1" data-node-id="212:2891">
          <label htmlFor={identifierId} className="text-sm font-semibold leading-5 text-ink" data-node-id="212:2893">
            Email / NIM
          </label>
          <div className={fieldBoxClass(errors.identifier)} data-node-id="212:2894">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/login/4221f.svg"
              alt=""
              width={14}
              height={14}
              className="size-[13.333px] shrink-0"
              aria-hidden="true"
            />
            <input
              ref={identifierRef}
              id={identifierId}
              name="identifier"
              type="text"
              inputMode="text"
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              required
              value={identifier}
              onChange={(e) => handleIdentifierChange(e.target.value)}
              onBlur={() => handleBlur("identifier")}
              aria-invalid={errors.identifier ? true : undefined}
              aria-describedby={errors.identifier ? identifierErrorId : undefined}
              placeholder="Masukkan email/NIM/NIP Anda"
              className="min-w-0 flex-1 bg-transparent text-base text-ink placeholder:text-status-new focus:outline-none md:text-sm"
            />
          </div>
          {errors.identifier && (
            <p id={identifierErrorId} role="alert" className="text-xs font-medium text-danger">
              {errors.identifier}
            </p>
          )}
        </div>

        {/* Kata Sandi */}
        <div className="flex flex-col gap-1" data-node-id="212:2900">
          <label htmlFor={passwordId} className="text-sm font-semibold leading-5 text-ink" data-node-id="212:2902">
            Kata Sandi
          </label>
          <div className={fieldBoxClass(errors.password)} data-node-id="212:2903">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/login/aaf62.svg"
              alt=""
              width={14}
              height={18}
              className="h-[17.5px] w-[13.333px] shrink-0"
              aria-hidden="true"
            />
            <input
              ref={passwordRef}
              id={passwordId}
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              enterKeyHint="done"
              required
              value={password}
              onChange={(e) => handlePasswordChange(e.target.value)}
              onBlur={() => handleBlur("password")}
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={errors.password ? passwordErrorId : undefined}
              placeholder="Masukkan kata sandi Anda"
              className="min-w-0 flex-1 bg-transparent text-base text-ink placeholder:text-status-new focus:outline-none md:text-sm [&::-ms-clear]:hidden [&::-ms-reveal]:hidden"
            />
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setShowPassword((prev) => !prev)}
              aria-pressed={showPassword}
              aria-label={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
              aria-describedby={toggleWarningId}
              className="-my-1.5 -mr-1.5 flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-sm text-ink-muted transition-colors hover:text-brand-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              data-node-id="212:2909"
            >
              {showPassword ? (
                <EyeOff className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Eye className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
            <span id={toggleWarningId} className="sr-only">
              Peringatan: menampilkan kata sandi di layar.
            </span>
          </div>
          {errors.password && (
            <p id={passwordErrorId} role="alert" className="text-xs font-medium text-danger">
              {errors.password}
            </p>
          )}
        </div>

        {/* Ingat saya & Lupa kata sandi */}
        <div className="flex items-center justify-between pt-1" data-node-id="212:2913">
          <label
            htmlFor={rememberId}
            className="group inline-flex cursor-pointer items-center gap-2 select-none"
            data-node-id="212:2914"
          >
            <input
              id={rememberId}
              name="remember"
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="peer sr-only"
            />
            <span
              className="flex size-5 shrink-0 items-center justify-center rounded-[4px] border border-brand-primary-soft bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-colors peer-checked:border-brand-primary peer-checked:bg-brand-primary peer-focus-visible:ring-2 peer-focus-visible:ring-focus peer-focus-visible:ring-offset-2 group-hover:border-brand-primary/60"
              aria-hidden="true"
              data-node-id="212:2915"
            >
              {rememberMe && <Check className="size-3.5 text-on-primary" strokeWidth={2.75} aria-hidden="true" />}
            </span>
            <span className="text-[13px] font-normal text-ink-muted" data-node-id="212:2919">
              Ingat saya
            </span>
          </label>

          <button
            type="button"
            aria-expanded={forgotOpen}
            aria-controls={forgotHelpId}
            onClick={() => setForgotOpen((prev) => !prev)}
            className="cursor-pointer rounded-sm text-[13px] font-semibold text-ink transition-colors hover:text-brand-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2"
            data-node-id="212:2920"
          >
            Lupa kata sandi?
          </button>
        </div>

        {forgotOpen && (
          <p
            id={forgotHelpId}
            role="status"
            className="rounded-md border border-border bg-surface px-3.5 py-2.5 text-left text-xs leading-relaxed text-ink-muted"
          >
            Pemulihan kata sandi akun kampus dikelola oleh PTIPD UIN Sunan Kalijaga atau melalui pemulihan akun Google UIN Anda.
          </p>
        )}

        {/* Tombol Masuk Utama */}
        <div className="pt-2" data-node-id="212:2922">
          <button
            type="submit"
            disabled={submitting}
            className="flex min-h-[48px] w-full cursor-pointer disabled:cursor-wait disabled:opacity-70 items-center justify-center gap-2 rounded-full bg-[linear-gradient(180deg,#1d7849_22.4%,var(--ms-color-primary-dark)_269.27%)] px-6 py-3.5 text-sm font-semibold leading-5 text-on-primary shadow-[0_8px_10px_rgba(0,0,0,0.2)] transition duration-200 hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2"
            data-node-id="212:2923"
          >
            <span>{submitting ? "Memeriksa..." : "Masuk"}</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/login/03d99.svg"
              alt=""
              width={12}
              height={12}
              className="size-3 shrink-0"
              aria-hidden="true"
            />
          </button>
        </div>

        {serverError && (
          <div
            role="alert"
            aria-live="polite"
            className="rounded-md border border-danger/25 bg-danger/5 px-3.5 py-3 text-left text-xs leading-relaxed text-danger"
          >
            {serverError}{" "}
            <a
              href={ssoHref}
              className="font-semibold text-brand-primary underline underline-offset-2 hover:text-brand-primary-dark"
            >
              Atau masuk melalui SSO Google UIN
            </a>
            .
          </div>
        )}
      </form>

      {/* Bantuan */}
      <div className="flex flex-col items-center gap-2.5" data-node-id="292:528">
        <div className="h-px w-full max-w-[400px] bg-brand-primary-soft" data-node-id="212:2930" />
        <p className="text-center text-[13px] font-normal text-ink-muted" data-node-id="212:2940">
          Mengalami Kendala?{" "}
          <a
            href="mailto:humas@uin-suka.ac.id"
            className="rounded-sm font-semibold text-ink-muted no-underline transition-colors hover:text-brand-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2"
          >
            Hubungi Bantuan
          </a>
        </p>
      </div>
    </section>
  );
}
