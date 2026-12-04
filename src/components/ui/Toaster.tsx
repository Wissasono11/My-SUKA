"use client";

import { useEffect } from "react";
import { sileo, Toaster as SileoToaster } from "sileo";

export type ToastTone = "info" | "danger";

export interface ToastPayload {
  title: string;
  description: string;
  tone?: ToastTone;
  durationMs?: number;
}

const DEFAULT_DURATION_MS = 5000;

/** Menampilkan toast Sileo; state info/error disesuaikan dengan token MySuka. */
export function showToast(payload: ToastPayload): string {
  const duration = payload.durationMs ?? DEFAULT_DURATION_MS;
  const opts = {
    title: payload.title,
    description: payload.description,
    duration,
  };
  return payload.tone === "danger" ? sileo.error(opts) : sileo.info(opts);
}

/** Menutup seluruh toast Sileo yang sedang tampil. */
export function dismissToast(): void {
  sileo.clear();
}

export default function Toaster() {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") sileo.clear();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <SileoToaster
      position="top-center"
      offset={{ top: 12 }}
      theme="light"
      options={{
        fill: "#14261B",
        roundness: 14,
        styles: {
          title: "!normal-case !font-semibold",
          description: "!text-on-primary-muted",
        },
      }}
    />
  );
}
