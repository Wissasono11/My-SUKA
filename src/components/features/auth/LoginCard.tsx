"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Eye, EyeOff, Lock, RefreshCw, ShieldCheck, User, Volume2 } from "lucide-react";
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
  const audioRef = useRef<HTMLAudioElement>(null);

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [captchaAnswer, setCaptchaAnswer] = useState("");
  const [captchaId, setCaptchaId] = useState("");
  const [captchaImage, setCaptchaImage] = useState("");
  const [captchaExpiresAt, setCaptchaExpiresAt] = useState(0);
  const [captchaLoading, setCaptchaLoading] = useState(true);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [dirty, setDirty] = useState({ identifier: false, password: false, captcha: false });
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const stopAudio = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setAudioPlaying(false);
  }, []);

  const refreshCaptcha = useCallback(async () => {
    stopAudio();
    setCaptchaLoading(true);
    try {
      const res = await fetch("/api/sso/captcha", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!res.ok) {
        setCaptchaId("");
        setCaptchaImage("");
        setCaptchaExpiresAt(0);
        return;
      }
      const data = (await res.json()) as { captcha_id?: string; image?: string; expires_in?: number };
      if (data.captcha_id && data.image) {
        setCaptchaId(data.captcha_id);
        setCaptchaImage(data.image);
        setCaptchaExpiresAt(Date.now() + Number(data.expires_in ?? 180) * 1000);
      }
    } catch {
      setCaptchaId("");
      setCaptchaImage("");
      setCaptchaExpiresAt(0);
    } finally {
      setCaptchaLoading(false);
    }
  }, [stopAudio]);

  useEffect(() => {
    void refreshCaptcha();
  }, [refreshCaptcha]);

  function handlePlayAudio() {
    if (!captchaId || captchaLoading) return;
    if (captchaExpiresAt > 0 && Date.now() >= captchaExpiresAt) {
      setErrors((prev) => ({ ...prev, captcha: "CAPTCHA kedaluwarsa (180 detik). Silakan muat ulang." }));
      setCaptchaAnswer("");
      void refreshCaptcha();
      return;
    }
    const audio = audioRef.current;
    if (!audio) return;
    stopAudio();
    audio.src = `/api/sso/captcha/audio?captcha_id=${encodeURIComponent(captchaId)}&t=${Date.now()}`;
    setAudioPlaying(true);
    void audio.play().catch(() => {
      setAudioPlaying(false);
    });
  }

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
    if (!captchaId || (captchaExpiresAt > 0 && Date.now() >= captchaExpiresAt)) {
      setErrors((prev) => ({ ...prev, captcha: "CAPTCHA kedaluwarsa (180 detik). Silakan ketik kode baru." }));
      setCaptchaAnswer("");
      await refreshCaptcha();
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
          captcha_id: captchaId,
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
        await refreshCaptcha();
        return;
      }
      setPassword("");
      setCaptchaAnswer("");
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

        {/* CAPTCHA Distorted Text (#bd9aa3, TTL 180 detik) */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <div className="flex h-[64px] w-[200px] shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-brand-primary-soft bg-[#fbf9fa]">
              {captchaImage && !captchaLoading ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={captchaImage}
                  alt="Gambar CAPTCHA berisi karakter terdistorsi"
                  width={200}
                  height={64}
                  className="block h-[64px] w-[200px] select-none"
                />
              ) : (
                <span className="text-xs text-ink-muted">Memuat CAPTCHA...</span>
              )}
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <div className="flex flex-wrap justify-end gap-1.5">
                <button
                  type="button"
                  onClick={handlePlayAudio}
                  disabled={!captchaId || captchaLoading}
                  aria-label="Putar suara CAPTCHA"
                  className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-[8px] border border-brand-primary-soft bg-surface px-2.5 py-1 text-xs font-semibold text-ink transition-colors hover:border-brand-primary hover:text-brand-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:opacity-60"
                >
                  <Volume2 className="size-3.5" aria-hidden="true" />
                  <span>{audioPlaying ? "Memutar..." : "Putar Suara"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCaptchaAnswer("");
                    void refreshCaptcha();
                  }}
                  disabled={captchaLoading}
                  aria-label="Muat ulang gambar CAPTCHA"
                  className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-[8px] border border-brand-primary-soft bg-surface px-2.5 py-1 text-xs font-semibold text-ink transition-colors hover:border-brand-primary hover:text-brand-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:opacity-60"
                >
                  <RefreshCw className={`size-3.5 ${captchaLoading ? "animate-spin" : ""}`} aria-hidden="true" />
                  <span>Muat Ulang</span>
                </button>
              </div>
              <span className="text-[11px] text-ink-muted">Berlaku 180 detik</span>
              <audio
                ref={audioRef}
                preload="none"
                onEnded={() => setAudioPlaying(false)}
                onError={() => {
                  setAudioPlaying(false);
                  void refreshCaptcha();
                }}
                className="sr-only"
              />
            </div>
          </div>

          <LoginField
            id={captchaInputId}
            label="Kode CAPTCHA"
            inputRef={captchaRef}
            name="captcha_answer"
            type="text"
            inputMode="text"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="characters"
            spellCheck={false}
            enterKeyHint="done"
            maxLength={16}
            value={captchaAnswer}
            onChange={(e) => handleCaptchaChange(e.target.value)}
            onBlur={() => handleBlur("captcha")}
            error={errors.captcha}
            placeholder="Ketik karakter pada gambar"
            icon={<ShieldCheck className="size-4 shrink-0 text-brand-primary-dark" strokeWidth={2} aria-hidden="true" />}
          />
        </div>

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
