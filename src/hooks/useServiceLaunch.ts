"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { dismissToast, showToast } from "@/components/ui/Toaster";
import type { Service } from "@/constants/services";

export type ServiceLaunchStatus = "idle" | "launching" | "slow";

export const SLOW_REDIRECT_MS = 4000;
export const LAUNCH_TIMEOUT_MS = 15000;

export function isPlainPrimaryClick(event: Pick<MouseEvent, "metaKey" | "ctrlKey" | "shiftKey" | "altKey" | "button">): boolean {
  return !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0;
}

export function buildUnavailableToast(serviceName: string) {
  return {
    title: "Layanan belum tersedia",
    description: `${serviceName} sedang dalam tahap integrasi dan belum dapat diakses melalui portal.`,
    tone: "info" as const,
  };
}

export function buildLaunchTimeoutToast(serviceName: string) {
  return {
    title: `Gagal mengalihkan ke ${serviceName}`,
    description: "Koneksi ke server SSO terlalu lambat atau terputus. Silakan coba lagi.",
    tone: "danger" as const,
  };
}

export function useServiceLaunch(
  service: Pick<Service, "id" | "name" | "enabled">,
  isActive = true,
) {
  const [status, setStatus] = useState<ServiceLaunchStatus>("idle");
  const slowTimerRef = useRef<number | null>(null);
  const timeoutTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (slowTimerRef.current !== null) {
      window.clearTimeout(slowTimerRef.current);
      slowTimerRef.current = null;
    }
    if (timeoutTimerRef.current !== null) {
      window.clearTimeout(timeoutTimerRef.current);
      timeoutTimerRef.current = null;
    }
  }, []);

  const reset = useCallback(() => {
    clearTimers();
    setStatus("idle");
  }, [clearTimers]);

  // Reset saat kartu di carousel berganti posisi atau virtual slot berpindah layanan.
  useEffect(() => {
    reset();
  }, [service.id, isActive, reset]);

  useEffect(() => {
    if (status === "idle") return;

    const handlePageHide = () => clearTimers();
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) reset();
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") clearTimers();
    };

    window.addEventListener("pagehide", handlePageHide);
    window.addEventListener("pageshow", handlePageShow);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      window.removeEventListener("pageshow", handlePageShow);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      clearTimers();
    };
  }, [status, clearTimers, reset]);

  const handleUnavailableClick = useCallback(() => {
    showToast(buildUnavailableToast(service.name));
  }, [service.name]);

  const handleActiveClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      if (!service.enabled) {
        event.preventDefault();
        handleUnavailableClick();
        return;
      }

      if (!isPlainPrimaryClick(event)) return;

      if (status !== "idle") {
        event.preventDefault();
        return;
      }

      dismissToast();
      clearTimers();
      setStatus("launching");

      slowTimerRef.current = window.setTimeout(() => {
        setStatus("slow");
      }, SLOW_REDIRECT_MS);

      timeoutTimerRef.current = window.setTimeout(() => {
        setStatus("idle");
        showToast(buildLaunchTimeoutToast(service.name));
      }, LAUNCH_TIMEOUT_MS);
    },
    [service.enabled, service.name, status, clearTimers, handleUnavailableClick],
  );

  const statusLabel =
    status === "slow"
      ? `Masih mengalihkan ke ${service.name}, mohon tunggu.`
      : status === "launching"
        ? `Membuka ${service.name}...`
        : "";

  return {
    status,
    isLaunching: status !== "idle",
    statusLabel,
    handleActiveClick,
    handleUnavailableClick,
  };
}
