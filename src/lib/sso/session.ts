import { cookies } from "next/headers";
import { createRemoteJWKSet } from "jose";
import { verifySessionToken, type SsoUser } from "./verify";
import { sessionCookieName } from "./cookie";

export type { SsoUser } from "./verify";

export interface SessionMetadata {
  user: SsoUser;
  idleExpiresAt: number;
  absExpiresAt: number;
  warnBeforeSeconds: number;
}

let jwks: ReturnType<typeof createRemoteJWKSet> | null = null;
const remoteKeys = () =>
  (jwks ??= createRemoteJWKSet(new URL(process.env.SSO_JWKS_URL ?? "http://127.0.0.1:8000/.well-known/jwks.json"), {
    cooldownDuration: 30_000,
    timeoutDuration: 2_000,
  }));

export async function getSessionMetadata(): Promise<SessionMetadata | null> {
  const token = (await cookies()).get(sessionCookieName())?.value;
  if (!token) return null;
  const user = await verifySessionToken(token, remoteKeys());
  if (!user) return null;

  const api = (process.env.API_INTERNAL_URL ?? "http://127.0.0.1:8000").replace(/\/+$/, "");
  try {
    const res = await fetch(`${api}/api/sso/session`, {
      headers: { cookie: `${sessionCookieName()}=${token}` },
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(1500),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      active?: boolean;
      idle_expires_at?: number;
      abs_expires_at?: number;
      warn_before_seconds?: number;
    };
    if (!data?.active) return null;
    return {
      user,
      idleExpiresAt: Number(data.idle_expires_at ?? 0),
      absExpiresAt: Number(data.abs_expires_at ?? 0),
      warnBeforeSeconds: Number(data.warn_before_seconds ?? 120),
    };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SsoUser | null> {
  return (await getSessionMetadata())?.user ?? null;
}
