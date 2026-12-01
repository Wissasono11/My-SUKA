"use client";

import { useId } from "react";
import { ArrowRight, Check, Eye, EyeOff, Lock, User } from "lucide-react";
import { useLoginForm } from "@/hooks/useLoginForm";

interface LoginCardProps {
  errorMessage?: string;
  returnTo?: string;
}

const fieldBoxClass = (hasError?: string) =>
  `flex items-center gap-2 rounded-[8px] border bg-surface px-4 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-colors focus-within:ring-2 focus-within:ring-focus/30 ${hasError
    ? "border-danger focus-within:border-danger"
    : "border-brand-primary-soft focus-within:border-brand-primary"
  }`;

export default function LoginCard({ errorMessage, returnTo }: LoginCardProps) {
  const id = useId();
  const {
    identifierRef,
    passwordRef,
    values,
    errors,
    rememberMe,
    setRememberMe,
    showPassword,
    toggleShowPassword,
    forgotOpen,
    toggleForgotOpen,
    handleChange,
    handleBlur,
    handleSubmit,
  } = useLoginForm(returnTo);

  const headingId = `${id}-heading`;
  const identifierId = `${id}-identifier`;
  const identifierErrorId = `${id}-identifier-error`;
  const passwordId = `${id}-password`;
  const passwordErrorId = `${id}-password-error`;
  const toggleWarningId = `${id}-toggle-warn`;
  const rememberId = `${id}-remember`;
  const forgotHelpId = `${id}-forgot`;

  return (
    <section
      className="mx-auto flex w-full max-w-[420px] flex-col gap-[23px]"
      aria-labelledby={headingId}

    >
      <div className="flex flex-col gap-1 text-center" >
        <h1
          id={headingId}
          className="bg-[linear-gradient(121.27deg,#1d7849_34.6%,var(--ms-color-primary-dark)_64.22%)] bg-clip-text text-[28px] font-bold leading-tight text-transparent forced-colors:bg-none forced-colors:text-[CanvasText]"

        >
          Selamat Datang Kembali
        </h1>
        <p className="text-sm font-normal leading-[22px] text-ink-muted" >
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

      >
        {/* Email / NIM */}
        <div className="flex flex-col gap-1" >
          <label htmlFor={identifierId} className="text-sm font-semibold leading-5 text-ink" >
            Email / NIM
          </label>
          <div className={fieldBoxClass(errors.identifier)} >
            <User className="size-4 shrink-0 text-brand-primary-dark" strokeWidth={2} aria-hidden="true" />
            <input
              ref={identifierRef}
              id={identifierId}
              name="identifier"
              type="text"
              inputMode="email"
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              required
              value={values.identifier}
              onChange={(e) => handleChange("identifier", e.target.value)}
              onBlur={() => handleBlur("identifier")}
              aria-invalid={errors.identifier ? true : undefined}
              aria-describedby={errors.identifier ? identifierErrorId : undefined}
              placeholder="Masukkan email/NIM Anda"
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
        <div className="flex flex-col gap-1" >
          <label htmlFor={passwordId} className="text-sm font-semibold leading-5 text-ink" >
            Kata Sandi
          </label>
          <div className={fieldBoxClass(errors.password)} >
            <Lock className="size-4 shrink-0 text-brand-primary-dark" strokeWidth={2} aria-hidden="true" />
            <input
              ref={passwordRef}
              id={passwordId}
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              enterKeyHint="done"
              required
              value={values.password}
              onChange={(e) => handleChange("password", e.target.value)}
              onBlur={() => handleBlur("password")}
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={errors.password ? passwordErrorId : undefined}
              placeholder="Masukkan kata sandi Anda"
              className="min-w-0 flex-1 bg-transparent text-base text-ink placeholder:text-status-new focus:outline-none md:text-sm [&::-ms-clear]:hidden [&::-ms-reveal]:hidden"
            />
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={toggleShowPassword}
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
          </div>
          {errors.password && (
            <p id={passwordErrorId} role="alert" className="text-xs font-medium text-danger">
              {errors.password}
            </p>
          )}
        </div>

        {/* Ingat saya & Lupa kata sandi */}
        <div className="flex items-center justify-between pt-1" >
          <label
            htmlFor={rememberId}
            className="group inline-flex cursor-pointer items-center gap-2 select-none"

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
              className="flex size-5 shrink-0 items-center justify-center rounded-[4px] border border-brand-primary-soft bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-colors peer-checked:border-brand-primary peer-checked:bg-brand-primary peer-checked:[&_svg]:opacity-100 peer-focus-visible:ring-2 peer-focus-visible:ring-focus peer-focus-visible:ring-offset-2 group-hover:border-brand-primary/60"
              aria-hidden="true"
            >
              <Check className="size-3.5 text-on-primary opacity-0 transition-opacity" strokeWidth={2.75} aria-hidden="true" />
            </span>
            <span className="text-[13px] font-normal text-ink-muted" >
              Ingat saya
            </span>
          </label>

          <button
            type="button"
            aria-expanded={forgotOpen}
            aria-controls={forgotHelpId}
            onClick={toggleForgotOpen}
            className="cursor-pointer rounded-sm text-[13px] font-semibold text-ink transition-colors hover:text-brand-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2"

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
        <div className="pt-2" >
          <button
            type="submit"
            className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[linear-gradient(180deg,#1d7849_22.4%,var(--ms-color-primary-dark)_269.27%)] px-6 py-3.5 text-sm font-semibold leading-5 text-on-primary shadow-[0_8px_10px_rgba(0,0,0,0.2)] transition duration-200 hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2"

          >
            <span>Masuk</span>
            <ArrowRight className="size-3.5 shrink-0" strokeWidth={2.25} aria-hidden="true" />
          </button>
        </div>
      </form>

      {/* Bantuan */}
      <div className="flex flex-col items-center gap-2.5" >
        <div className="h-px w-full max-w-[400px] bg-brand-primary-soft" />
        <p className="text-center text-[13px] font-normal text-ink-muted" >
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
