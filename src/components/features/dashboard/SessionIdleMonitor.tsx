"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

interface SessionIdleMonitorProps {
  idleExpiresAt: number;
  absExpiresAt: number;
  warnBeforeSeconds: number;
}

export default function SessionIdleMonitor({
  idleExpiresAt,
  absExpiresAt,
  warnBeforeSeconds,
}: SessionIdleMonitorProps) {
  const titleId = useId();
  const descId = useId();

  const [idleExp, setIdleExp] = useState(idleExpiresAt);
  const [remainingSec, setRemainingSec] = useState<number | null>(null);
  const [extending, setExtending] = useState(false);

  const lastKeepaliveRef = useRef(0);
  const remainingRef = useRef<number | null>(null);
  remainingRef.current = remainingSec;

  const redirectIdle = useCallback(() => {
    window.location.assign("/login?error=idle");
  }, []);

  const sendKeepalive = useCallback(
    async (force = false) => {
      const nowSec = Math.floor(Date.now() / 1000);
      if (absExpiresAt > 0 && nowSec >= absExpiresAt) {
        redirectIdle();
        return;
      }
      const nowMs = Date.now();
      if (!force && nowMs - lastKeepaliveRef.current < 60_000) return;
      lastKeepaliveRef.current = nowMs;
      if (force) setExtending(true);
      try {
        const res = await fetch("/api/sso/session/keepalive", {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
        });
        if (res.status === 401) {
          redirectIdle();
          return;
        }
        if (res.ok) {
          const data = (await res.json()) as { idle_expires_at?: number };
          if (typeof data.idle_expires_at === "number" && data.idle_expires_at > 0) {
            setIdleExp(data.idle_expires_at);
            setRemainingSec(null);
          }
        }
      } catch {
        // Kegagalan jaringan sesaat tidak langsung mengeluarkan pengguna; timer lokal tetap berjalan.
      } finally {
        if (force) setExtending(false);
      }
    },
    [absExpiresAt, redirectIdle],
  );

  useEffect(() => {
    if (idleExp <= 0 || absExpiresAt <= 0) return;

    const effectiveEndMs = Math.min(idleExp, absExpiresAt) * 1000;
    const warnAtMs = effectiveEndMs - warnBeforeSeconds * 1000;
    let countdownId: ReturnType<typeof setInterval> | undefined;
    let warnTimerId: ReturnType<typeof setTimeout> | undefined;

    const tick = () => {
      const diffMs = effectiveEndMs - Date.now();
      if (diffMs <= 0) {
        if (countdownId) clearInterval(countdownId);
        redirectIdle();
        return;
      }
      setRemainingSec(Math.ceil(diffMs / 1000));
    };

    const delay = warnAtMs - Date.now();
    if (delay <= 0) {
      tick();
      countdownId = setInterval(tick, 1000);
    } else {
      setRemainingSec(null);
      warnTimerId = setTimeout(() => {
        tick();
        countdownId = setInterval(tick, 1000);
      }, delay);
    }

    return () => {
      if (warnTimerId) clearTimeout(warnTimerId);
      if (countdownId) clearInterval(countdownId);
    };
  }, [idleExp, absExpiresAt, warnBeforeSeconds, redirectIdle]);

  useEffect(() => {
    const onActivity = () => {
      if (remainingRef.current !== null) return;
      void sendKeepalive(false);
    };
    window.addEventListener("pointerdown", onActivity, { passive: true });
    window.addEventListener("keydown", onActivity, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", onActivity);
      window.removeEventListener("keydown", onActivity);
    };
  }, [sendKeepalive]);

  if (remainingSec === null) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-elevation-3"
      >
        <h2 id={titleId} className="text-lg font-bold text-ink">
          Sesi Akan Berakhir
        </h2>
        <p id={descId} className="mt-2 text-sm leading-relaxed text-ink-muted">
          Tidak ada aktivitas terdeteksi. Sesi My-SUKA Anda akan berakhir otomatis dalam{" "}
          <strong className="font-semibold text-ink tabular-nums">{remainingSec} detik</strong>.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
          <form method="post" action="/api/sso/logout">
            <button
              type="submit"
              className="min-h-[42px] cursor-pointer rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold text-danger hover:bg-warning-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
            >
              Logout Sekarang
            </button>
          </form>
          <button
            type="button"
            disabled={extending}
            onClick={() => void sendKeepalive(true)}
            className="min-h-[42px] cursor-pointer rounded-xl bg-brand-primary px-4 py-2 text-sm font-semibold text-on-primary hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:opacity-70"
          >
            {extending ? "Memperbarui..." : "Lanjutkan Sesi"}
          </button>
        </div>
      </div>
    </div>
  );
}
