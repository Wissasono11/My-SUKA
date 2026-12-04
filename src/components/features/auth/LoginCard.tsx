"use client";

import { useCallback, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Eye, EyeOff, Lock, User } from "lucide-react";
import CaptchaField, { type CaptchaChallenge } from "@/components/features/auth/CaptchaField";
import LoginField from "@/components/features/auth/LoginField";

interface LoginCardProps {
  errorMessage?: string;
  returnTo?: string;
}

interface FieldErrors {
  identifier?: string;
  password?: string;
  captcha?: string;
}

function validateIdentifier(value: string): string | undefined {
  if (!value.trim()) return "Masukkan email, NIM, atau NIP Anda.";
  return undefined;
}

function validatePassword(value: string): string | undefined {
  if (!value) return "Masukkan kata sandi Anda.";
  return undefined;
}

function validateCaptcha(value: string): string | undefined {
  if (!value.trim()) return "Masukkan kode CAPTCHA pada gambar.";
  return undefined;
}

export default function LoginCard({ errorMessage, returnTo = "/dashboard" }: LoginCardProps) {
  const router = useRouter();
  const id = useId();
  const headingId = `${id}-heading`;
  const identifierId = `${id}-identifier`;
  const passwordId = `${id}-password`;
  const captchaInputId = `${id}-captcha`;
  const toggleWarningId = `${id}-toggle-warn`;
  const rememberId = `${id}-remember`;

  const identifierRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const captchaRef = useRef<HTMLInputElement>(null);

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [captchaAnswer, setCaptchaAnswer] = useState("");
  const [captchaChallenge, setCaptchaChallenge] = useState<CaptchaChallenge>({ id: "", expiresAt: 0 });
  const [captchaRefreshKey, setCaptchaRefreshKey] = useState(0);
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [dirty, setDirty] = useState({ identifier: false, password: false, captcha: false });
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleCaptchaExpired = useCallback(() => {
    setErrors((prev) => ({ ...prev, captcha: "CAPTCHA kedaluwarsa (180 detik). Silakan muat ulang." }));
    setCaptchaAnswer("");
  }, []);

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

  function handleCaptchaChange(value: string) {
    setCaptchaAnswer(value);
    setDirty((prev) => ({ ...prev, captcha: true }));
    if (errors.captcha && !validateCaptcha(value)) {
      setErrors((prev) => ({ ...prev, captcha: undefined }));
    }
    if (serverError) setServerError("");
  }

  function handleBlur(field: "identifier" | "password" | "captcha") {
    if (!dirty[field]) return;
    setErrors((prev) => ({
      ...prev,
      [field]:
        field === "identifier"
          ? validateIdentifier(identifier)
          : field === "password"
            ? validatePassword(password)
            : validateCaptcha(captchaAnswer),
    }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const nextErrors: FieldErrors = {
      identifier: validateIdentifier(identifier),
      password: validatePassword(password),
      captcha: validateCaptcha(captchaAnswer),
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
    if (nextErrors.captcha) {
      captchaRef.current?.focus();
      return;
    }
    if (!captchaChallenge.id || (captchaChallenge.expiresAt > 0 && Date.now() >= captchaChallenge.expiresAt)) {
      setErrors((prev) => ({ ...prev, captcha: "CAPTCHA kedaluwarsa (180 detik). Silakan ketik kode baru." }));
      setCaptchaAnswer("");
      setCaptchaRefreshKey((prev) => prev + 1);
      captchaRef.current?.focus();
      return;
    }

    setSubmitting(true);
    setServerError("");
    try {
      const response = await fetch("/api/sso/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({
          identifier: identifier.trim(),
          password,
          captcha_id: captchaChallenge.id,
          captcha_answer: captchaAnswer.trim(),
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        const messages: Record<string, string> = {
          invalid_captcha: "Kode CAPTCHA tidak sesuai atau sudah kedaluwarsa. Silakan coba lagi.",
          invalid_credentials: "NIM/NIP, email, atau kata sandi tidak sesuai, atau akun tidak aktif.",
          access_denied: "Akun kampus Anda tidak aktif atau ditangguhkan. Hubungi administrator.",
          rate_limited: "Terlalu banyak percobaan login. Silakan coba kembali beberapa saat lagi.",
          identity_unavailable: "Layanan autentikasi sementara tidak tersedia. Silakan coba lagi.",
          unavailable: "Sesi tidak dapat dibuat saat ini. Silakan coba lagi.",
        };
        setServerError(messages[result.error] ?? "Login gagal. Silakan periksa kembali data Anda.");
        setCaptchaAnswer("");
        setCaptchaRefreshKey((prev) => prev + 1);
        return;
      }
      setPassword("");
      setCaptchaAnswer("");
      if (returnTo.startsWith("/api/")) {
        window.location.replace(returnTo);
        return;
      }
      router.replace(returnTo);
      router.refresh();
    } catch {
      setServerError("Tidak dapat terhubung ke layanan login. Periksa koneksi dan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto flex w-full max-w-[420px] flex-col gap-[23px]" aria-labelledby={headingId}>
      <div className="flex flex-col gap-1 text-center">
        <h1
          id={headingId}
          className="bg-[linear-gradient(121.27deg,#1d7849_34.6%,var(--ms-color-primary-dark)_64.22%)] bg-clip-text text-[28px] font-bold leading-tight text-transparent forced-colors:bg-none forced-colors:text-[CanvasText]"
        >
          Selamat Datang Kembali
        </h1>
        <p className="text-sm font-normal leading-[22px] text-ink-muted">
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

      <form onSubmit={handleSubmit} method="POST" noValidate aria-labelledby={headingId} className="flex flex-col gap-4 pt-2">
        <LoginField
          id={identifierId}
          label="Email / NIM"
          inputRef={identifierRef}
          name="identifier"
          type="text"
          inputMode="text"
          autoComplete="username"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="next"
          value={identifier}
          onChange={(e) => handleIdentifierChange(e.target.value)}
          onBlur={() => handleBlur("identifier")}
          error={errors.identifier}
          placeholder="Masukkan email/NIM/NIP Anda"
          icon={<User className="size-4 shrink-0 text-brand-primary-dark" strokeWidth={2} aria-hidden="true" />}
        />

        <LoginField
          id={passwordId}
          label="Kata Sandi"
          inputRef={passwordRef}
          name="password"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          enterKeyHint="next"
          value={password}
          onChange={(e) => handlePasswordChange(e.target.value)}
          onBlur={() => handleBlur("password")}
          error={errors.password}
          placeholder="Masukkan kata sandi Anda"
          className="[&::-ms-clear]:hidden [&::-ms-reveal]:hidden"
          icon={<Lock className="size-4 shrink-0 text-brand-primary-dark" strokeWidth={2} aria-hidden="true" />}
          trailing={
            <>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setShowPassword((prev) => !prev)}
                aria-pressed={showPassword}
                aria-label={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                aria-describedby={toggleWarningId}
                className="-my-1.5 -mr-1.5 flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-sm text-ink-muted transition-colors hover:text-brand-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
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
            </>
          }
        />

        <CaptchaField
          id={captchaInputId}
          inputRef={captchaRef}
          value={captchaAnswer}
          error={errors.captcha}
          refreshKey={captchaRefreshKey}
          onChange={handleCaptchaChange}
          onBlur={() => handleBlur("captcha")}
          onChallengeChange={setCaptchaChallenge}
          onExpired={handleCaptchaExpired}
        />

        {/* Ingat saya */}
        <div className="pt-1">
          <label htmlFor={rememberId} className="group inline-flex cursor-pointer items-center gap-2 select-none">
            <input
              id={rememberId}
              name="remember"
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="peer sr-only"
            />
            <span
              className="flex size-5 shrink-0 items-center justify-center rounded-[4px] border border-brand-primary-soft bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-colors peer-checked:border-brand-primary peer-checked:bg-brand-primary peer-checked:[&_svg]:opacity-100 peer-focus-visible:ring-2 peer-focus-visible:ring-focus peer-focus-visible:ring-offset-2 group-hover:border-brand-primary/60"
              aria-hidden="true"
            >
              <Check className="size-3.5 text-on-primary opacity-0 transition-opacity" strokeWidth={2.75} aria-hidden="true" />
            </span>
            <span className="text-[13px] font-normal text-ink-muted">Ingat saya</span>
          </label>
        </div>

        {/* Tombol Masuk Utama */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[linear-gradient(180deg,#1d7849_22.4%,var(--ms-color-primary-dark)_269.27%)] px-6 py-3.5 text-sm font-semibold leading-5 text-on-primary shadow-[0_8px_10px_rgba(0,0,0,0.2)] transition duration-200 hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70"
          >
            <span>{submitting ? "Memeriksa..." : "Masuk"}</span>
            <ArrowRight className="size-3.5 shrink-0" strokeWidth={2.25} aria-hidden="true" />
          </button>
        </div>

        {serverError && (
          <div
            role="alert"
            aria-live="polite"
            className="rounded-md border border-danger/25 bg-danger/5 px-3.5 py-3 text-left text-xs leading-relaxed text-danger"
          >
            {serverError}
          </div>
        )}
      </form>

      {/* Bantuan */}
      <div className="flex flex-col items-center gap-2.5">
        <div className="h-px w-full max-w-[400px] bg-brand-primary-soft" />
        <p className="text-center text-[13px] font-normal text-ink-muted">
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
