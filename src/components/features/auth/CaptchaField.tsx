"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { RefreshCw, ShieldCheck, Volume2 } from "lucide-react";
import LoginField from "@/components/features/auth/LoginField";

export interface CaptchaChallenge {
  id: string;
  expiresAt: number;
}

interface CaptchaFieldProps {
  id: string;
  inputRef: RefObject<HTMLInputElement | null>;
  value: string;
  error?: string;
  refreshKey: number;
  onChange: (value: string) => void;
  onBlur: () => void;
  onChallengeChange: (challenge: CaptchaChallenge) => void;
  onExpired: () => void;
}

export default function CaptchaField({
  id,
  inputRef,
  value,
  error,
  refreshKey,
  onChange,
  onBlur,
  onChallengeChange,
  onExpired,
}: CaptchaFieldProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [captchaId, setCaptchaId] = useState("");
  const [captchaImage, setCaptchaImage] = useState("");
  const [expiresAt, setExpiresAt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [audioPlaying, setAudioPlaying] = useState(false);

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
    setLoading(true);
    setLoadError(false);
    try {
      const res = await fetch("/api/sso/captcha", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!res.ok) {
        setCaptchaId("");
        setCaptchaImage("");
        setExpiresAt(0);
        onChallengeChange({ id: "", expiresAt: 0 });
        setLoadError(true);
        return;
      }
      const data = (await res.json()) as { captcha_id?: string; image?: string; expires_in?: number };
      if (data.captcha_id && data.image) {
        const nextExpiresAt = Date.now() + Number(data.expires_in ?? 180) * 1000;
        setCaptchaId(data.captcha_id);
        setCaptchaImage(data.image);
        setExpiresAt(nextExpiresAt);
        onChallengeChange({ id: data.captcha_id, expiresAt: nextExpiresAt });
      } else {
        setLoadError(true);
      }
    } catch {
      setCaptchaId("");
      setCaptchaImage("");
      setExpiresAt(0);
      onChallengeChange({ id: "", expiresAt: 0 });
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [onChallengeChange, stopAudio]);

  useEffect(() => {
    void refreshCaptcha();
  }, [refreshCaptcha, refreshKey]);

  function handlePlayAudio() {
    if (!captchaId || loading) return;
    if (expiresAt > 0 && Date.now() >= expiresAt) {
      onExpired();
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

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-semibold leading-5 text-ink">
        Kode CAPTCHA
      </label>

      <div className="flex items-stretch gap-2">
        <div className="flex h-[64px] min-w-0 flex-1 items-center justify-center overflow-hidden rounded-[8px] border border-brand-primary-soft bg-[#fbf9fa] shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
          {loading ? (
            <span className="text-xs font-medium text-ink-muted animate-pulse motion-reduce:animate-none">
              Memuat CAPTCHA...
            </span>
          ) : captchaImage && !loadError ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={captchaImage}
              alt="Gambar CAPTCHA berisi karakter terdistorsi"
              width={200}
              height={64}
              className="block h-full w-auto max-w-full object-contain select-none"
            />
          ) : (
            <span role="alert" className="px-3 text-center text-xs font-medium text-danger">
              Gagal memuat CAPTCHA. Tekan muat ulang.
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handlePlayAudio}
          disabled={!captchaId || loading || loadError}
          aria-label={audioPlaying ? "Memutar suara CAPTCHA" : "Putar suara CAPTCHA"}
          aria-pressed={audioPlaying}
          className="flex h-[64px] w-12 shrink-0 cursor-pointer items-center justify-center rounded-[8px] border border-brand-primary-soft bg-surface text-ink shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-colors hover:border-brand-primary hover:text-brand-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Volume2 className={`size-5 ${audioPlaying ? "text-brand-primary" : ""}`} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => {
            onChange("");
            void refreshCaptcha();
          }}
          disabled={loading}
          aria-label="Muat ulang gambar CAPTCHA"
          className="flex h-[64px] w-12 shrink-0 cursor-pointer items-center justify-center rounded-[8px] border border-brand-primary-soft bg-surface text-ink shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-colors hover:border-brand-primary hover:text-brand-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            className={`size-5 ${loading ? "animate-spin motion-reduce:animate-none" : ""}`}
            aria-hidden="true"
          />
        </button>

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

      <LoginField
        id={id}
        label="Kode CAPTCHA"
        hideLabel
        inputRef={inputRef}
        name="captcha_answer"
        type="text"
        inputMode="text"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="characters"
        spellCheck={false}
        enterKeyHint="done"
        maxLength={16}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        error={error}
        placeholder="Ketik karakter pada gambar"
        className={value ? "font-semibold tracking-[0.15em]" : ""}
        icon={<ShieldCheck className="size-4 shrink-0 text-brand-primary-dark" strokeWidth={2} aria-hidden="true" />}
      />

      <p className="text-xs text-ink-muted">Berlaku 180 detik, tidak peka huruf besar/kecil.</p>
    </div>
  );
}
