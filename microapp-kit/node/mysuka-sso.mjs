// Kit keamanan SSO My-SUKA untuk backend layanan Node (Kontrak SSO Final v1.1.0).
// Satu berkas, satu dependensi (`jose`). Semua pemeriksaan gagal tertutup: RS256 + kid wajib, iss, aud (persis
// client_id), typ (`mysuka_sso`/`mysuka_widget`/`mysuka_backchannel_logout`), service_id, sub UUID,
// profile.status === "active", umur maks 60 dtk, jti sekali pakai, PKCE S256 + state, dan sinkronisasi sesi pusat.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { createRemoteJWKSet, decodeProtectedHeader, jwtVerify } from "jose";

export const BACKCHANNEL_EVENT = "http://schemas.openid.net/event/backchannel-logout";
export const MAX_TOKEN_LIFETIME = 60;
export const CLOCK_TOLERANCE = 30;
const UUID_RE = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

export class SsoError extends Error {
  constructor(message) {
    super(message);
    this.name = "SsoError";
  }
}

export function loadConfig(env = process.env) {
  const serviceId = env.MYSUKA_CLIENT_ID || env.SSO_SERVICE_ID || "";
  const issuer = (env.MYSUKA_ISSUER || env.SSO_ISSUER || "").replace(/\/+$/, "");
  const clientSecret = env.MYSUKA_CLIENT_SECRET || env.SSO_CLIENT_SECRET || "";
  const callbackUrl = env.MYSUKA_CALLBACK_URL || env.SSO_CALLBACK_URL || "";
  const jwksUrl = env.MYSUKA_JWKS_URL || env.SSO_JWKS_URL || (issuer ? `${issuer}/.well-known/jwks.json` : "");
  const exchangeUrl = env.MYSUKA_EXCHANGE_URL || env.SSO_EXCHANGE_URL || (issuer ? `${issuer}/api/sso/exchange` : "");
  const sessionCheckUrl =
    env.MYSUKA_SESSION_CHECK_URL || env.SSO_SESSION_CHECK_URL || (issuer ? `${issuer}/api/sso/session/check` : "");
  const sessionActivityUrl =
    env.MYSUKA_SESSION_ACTIVITY_URL || env.SSO_SESSION_ACTIVITY_URL || (issuer ? `${issuer}/api/sso/session/activity` : "");

  const missing = [
    ["MYSUKA_CLIENT_ID", serviceId],
    ["MYSUKA_ISSUER", issuer],
    ["MYSUKA_CLIENT_SECRET", clientSecret],
    ["MYSUKA_CALLBACK_URL", callbackUrl],
  ]
    .filter(([, v]) => !v)
    .map(([k]) => k);
  if (missing.length) throw new SsoError(`environment belum lengkap: ${missing.join(", ")}`);

  const cfg = {
    serviceId,
    issuer,
    jwksUrl,
    exchangeUrl,
    sessionCheckUrl,
    sessionActivityUrl,
    clientSecret,
    callbackUrl,
    production: !["development", "test"].includes((env.ENV ?? env.NODE_ENV ?? "production").toLowerCase()),
  };
  validateConfig(cfg);
  return cfg;
}

export function validateConfig(cfg) {
  if (!cfg.serviceId) throw new SsoError("MYSUKA_CLIENT_ID wajib diisi");
  if (!cfg.clientSecret || cfg.clientSecret.length < 32) throw new SsoError("MYSUKA_CLIENT_SECRET minimal 32 karakter");
  const base = (cfg.issuer || "").replace(/\/+$/, "");
  if (!cfg.sessionCheckUrl && base) cfg.sessionCheckUrl = `${base}/api/sso/session/check`;
  if (!cfg.sessionActivityUrl && base) cfg.sessionActivityUrl = `${base}/api/sso/session/activity`;

  for (const [name, value] of [
    ["MYSUKA_ISSUER", cfg.issuer],
    ["MYSUKA_JWKS_URL", cfg.jwksUrl],
    ["MYSUKA_EXCHANGE_URL", cfg.exchangeUrl],
    ["MYSUKA_CALLBACK_URL", cfg.callbackUrl],
    ["MYSUKA_SESSION_CHECK_URL", cfg.sessionCheckUrl],
    ["MYSUKA_SESSION_ACTIVITY_URL", cfg.sessionActivityUrl],
  ]) {
    let u;
    try {
      u = new URL(value);
    } catch {
      throw new SsoError(`${name} bukan URL yang valid`);
    }
    const local = ["localhost", "127.0.0.1", "portal-api"].includes(u.hostname);
    if (!["https:", "http:"].includes(u.protocol)) throw new SsoError(`${name} bukan URL yang valid`);
    if (cfg.production && u.protocol !== "https:" && !local) throw new SsoError(`${name} wajib https di produksi`);
  }
}

// ---------------------------------------------------------------------------------- anti-replay (`jti`)
export class MemoryReplayCache {
  #seen = new Map();
  #max;
  constructor(max = 50_000) {
    this.#max = max;
  }
  seenBefore(key, ttl) {
    const now = Date.now();
    if (this.#seen.size >= this.#max) {
      for (const [k, exp] of this.#seen) if (exp <= now) this.#seen.delete(k);
      while (this.#seen.size >= this.#max) this.#seen.delete(this.#seen.keys().next().value);
    }
    const exp = this.#seen.get(key);
    if (exp !== undefined && exp > now) return true;
    this.#seen.set(key, now + ttl * 1000);
    return false;
  }
}

export class RedisReplayCache {
  constructor(client, prefix = "sso:jti:") {
    this.client = client;
    this.prefix = prefix;
  }
  async seenBefore(key, ttl) {
    return (await this.client.set(this.prefix + key, "1", { NX: true, EX: ttl })) === null;
  }
}

// ---------------------------------------------------------------------------------- indeks sesi untuk logout
export class SessionIndex {
  #byPortal = new Map();
  #bySub = new Map();
  #meta = new Map();

  bind(localSessionId, portalSid, { sub = null, authSource = "mysuka" } = {}) {
    if (authSource !== "mysuka") return;
    if (!this.#byPortal.has(portalSid)) this.#byPortal.set(portalSid, new Set());
    this.#byPortal.get(portalSid).add(localSessionId);
    if (sub) {
      if (!this.#bySub.has(sub)) this.#bySub.set(sub, new Set());
      this.#bySub.get(sub).add(localSessionId);
    }
    this.#meta.set(localSessionId, { portalSid, sub });
  }

  #removeIds(ids) {
    for (const sid of ids) {
      const meta = this.#meta.get(sid);
      this.#meta.delete(sid);
      if (!meta) continue;
      const pset = this.#byPortal.get(meta.portalSid);
      if (pset) {
        pset.delete(sid);
        if (pset.size === 0) this.#byPortal.delete(meta.portalSid);
      }
      if (meta.sub) {
        const sset = this.#bySub.get(meta.sub);
        if (sset) {
          sset.delete(sid);
          if (sset.size === 0) this.#bySub.delete(meta.sub);
        }
      }
    }
  }

  endByPortalSid(portalSid, destroy) {
    const ids = new Set(this.#byPortal.get(portalSid) ?? []);
    this.#removeIds(ids);
    for (const id of ids) destroy(id);
    return ids.size;
  }

  endBySub(sub, destroy) {
    const ids = new Set(this.#bySub.get(sub) ?? []);
    this.#removeIds(ids);
    for (const id of ids) destroy(id);
    return ids.size;
  }
}

// ---------------------------------------------------------------------------------- verifikasi token
export function createVerifier(cfg, { keys, replay } = {}) {
  validateConfig(cfg);
  const getKey = keys ?? createRemoteJWKSet(new URL(cfg.jwksUrl), { cooldownDuration: 30_000, timeoutDuration: 3_000 });
  const seen = replay ?? new MemoryReplayCache();

  async function decode(token) {
    if (typeof token !== "string" || !token || token.length > 8192) throw new SsoError("token kosong atau terlalu panjang");
    let payload;
    try {
      const header = decodeProtectedHeader(token);
      if (header.alg !== "RS256") throw new SsoError("alg bukan RS256");
      if (typeof header.kid !== "string" || !header.kid) throw new SsoError("kid tidak valid");
      ({ payload } = await jwtVerify(token, getKey, {
        algorithms: ["RS256"],
        issuer: cfg.issuer,
        audience: cfg.serviceId,
        clockTolerance: CLOCK_TOLERANCE,
        requiredClaims: ["exp", "iat", "iss", "aud", "sub", "jti"],
      }));
    } catch (e) {
      if (e instanceof SsoError) throw e;
      throw new SsoError(`token ditolak: ${e?.code ?? e?.name ?? "error"}`);
    }
    if (payload.aud !== cfg.serviceId) throw new SsoError("aud bukan layanan ini");
    if (typeof payload.jti !== "string" || typeof payload.sub !== "string" || !UUID_RE.test(payload.sub)) {
      throw new SsoError("jti/sub tidak valid");
    }
    if (payload.iat > Math.floor(Date.now() / 1000) + CLOCK_TOLERANCE) throw new SsoError("iat di masa depan");
    if (payload.exp - payload.iat > MAX_TOKEN_LIFETIME) throw new SsoError("umur token melebihi batas");
    return payload;
  }

  const once = async (payload, scope) => {
    const ttl = Math.max(1, Math.ceil(payload.exp - Date.now() / 1000) + CLOCK_TOLERANCE + 1);
    if (await seen.seenBefore(`${scope}:${payload.jti}`, ttl)) throw new SsoError("jti sudah dipakai (replay)");
  };

  const claims = (p) => {
    const profile = p.profile && typeof p.profile === "object" ? p.profile : {};
    return {
      sub: p.sub,
      sid: typeof p.sid === "string" ? p.sid : "",
      serviceId: p.service_id ?? cfg.serviceId,
      profile,
      role: profile.role ?? null,
      user: profile,
      jti: p.jti,
      raw: p,
    };
  };

  return {
    async verifyHandoff(token) {
      const p = await decode(token);
      if (p.typ !== "mysuka_sso" || p.service_id !== cfg.serviceId) throw new SsoError("bukan token handoff untuk layanan ini");
      if (typeof p.sid !== "string" || !p.sid) throw new SsoError("sid tidak ada");
      if (!p.profile || typeof p.profile !== "object" || p.profile.status !== "active") {
        throw new SsoError("profil pengguna tidak aktif");
      }
      await once(p, "handoff");
      return claims(p);
    },
    async verifyWidget(token) {
      const p = await decode(token);
      if (p.typ !== "mysuka_widget" || p.service_id !== cfg.serviceId) throw new SsoError("bukan token widget untuk layanan ini");
      if (!p.profile || typeof p.profile !== "object" || p.profile.status !== "active") {
        throw new SsoError("profil pengguna tidak aktif");
      }
      return claims(p);
    },
    async verifyLogout(token) {
      const p = await decode(token);
      if (p.typ !== "mysuka_backchannel_logout") throw new SsoError("bukan token backchannel logout");
      if (typeof p.sid !== "string" || !p.sid) throw new SsoError("sid tidak ada");
      await once(p, "logout");
      return claims(p);
    },
  };
}

// ---------------------------------------------------------------------------------- exchange + PKCE + state
export function newPkce() {
  const verifier = randomBytes(48).toString("base64url");
  return { verifier, challenge: createHash("sha256").update(verifier).digest("base64url") };
}

export function newLoginTransaction(cfg) {
  const state = randomBytes(32).toString("base64url");
  const { verifier, challenge } = newPkce();
  const params = new URLSearchParams({
    app: cfg.serviceId,
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    redirect_uri: cfg.callbackUrl,
  });
  return { state, verifier, challenge, authorizeUrl: `${cfg.issuer}/api/sso/launch?${params.toString()}` };
}

export function verifyState(expectedState, receivedState) {
  if (typeof expectedState !== "string" || typeof receivedState !== "string" || !expectedState || !receivedState) return false;
  const a = Buffer.from(expectedState);
  const b = Buffer.from(receivedState);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function exchangeCode(cfg, code, codeVerifier, { fetchImpl = fetch } = {}) {
  if (typeof code !== "string" || code.length < 20 || code.length > 200) throw new SsoError("code tidak valid");
  if (typeof codeVerifier !== "string" || codeVerifier.length < 43) throw new SsoError("code_verifier tidak valid");
  let res;
  try {
    res = await fetchImpl(cfg.exchangeUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      redirect: "error",
      body: JSON.stringify({
        grant_type: "authorization_code",
        client_id: cfg.serviceId,
        client_secret: cfg.clientSecret,
        code,
        redirect_uri: cfg.callbackUrl,
        code_verifier: codeVerifier,
      }),
      signal: AbortSignal.timeout(3000),
    });
  } catch (e) {
    throw new SsoError(`exchange gagal: ${e?.name ?? "error"}`);
  }
  if (res.status !== 200) throw new SsoError(`exchange ditolak: ${res.status}`);
  const data = await res.json().catch(() => null);
  if (!data || typeof data.access_token !== "string" || data.token_type !== "Bearer") {
    throw new SsoError("respons exchange tidak sah");
  }
  return data.access_token;
}

// ---------------------------------------------------------------------------------- sinkronisasi sesi pusat
export class CentralSessionSync {
  #cfg;
  #checkIntervalMs;
  #activityThrottleMs;
  #fetchImpl;
  #checkCache = new Map();
  #lastActivity = new Map();

  constructor(cfg, { checkIntervalSeconds = 60, activityThrottleSeconds = 60, fetchImpl = fetch } = {}) {
    this.#cfg = cfg;
    this.#checkIntervalMs = Math.max(1, Math.min(Number(checkIntervalSeconds), 300)) * 1000;
    this.#activityThrottleMs = Math.max(1, Number(activityThrottleSeconds)) * 1000;
    this.#fetchImpl = fetchImpl;
  }

  async #call(url, sid, sub) {
    try {
      const res = await this.#fetchImpl(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        redirect: "error",
        body: JSON.stringify({
          client_id: this.#cfg.serviceId,
          client_secret: this.#cfg.clientSecret,
          sid,
          sub,
        }),
        signal: AbortSignal.timeout(3000),
      });
      if (res.status !== 200) return null;
      return await res.json().catch(() => null);
    } catch {
      return null;
    }
  }

  async checkSession(sid, sub, { force = false } = {}) {
    const now = Date.now();
    if (!force) {
      const exp = this.#checkCache.get(sid);
      if (exp !== undefined && exp > now) return true;
    }
    const data = await this.#call(this.#cfg.sessionCheckUrl, sid, sub);
    const active = Boolean(data && data.active === true);
    if (active) this.#checkCache.set(sid, now + this.#checkIntervalMs);
    else this.#checkCache.delete(sid);
    return active;
  }

  async reportActivity(sid, sub) {
    const now = Date.now();
    const last = this.#lastActivity.get(sid);
    if (last !== undefined && now - last < this.#activityThrottleMs) return true;
    this.#lastActivity.set(sid, now);
    const data = await this.#call(this.#cfg.sessionActivityUrl, sid, sub);
    const active = Boolean(data && data.active === true);
    if (!active) this.#checkCache.delete(sid);
    return active;
  }
}

// ---------------------------------------------------------------------------------- cookie, header, redirect
export function sessionCookie(cfg, name = "session", path = "/") {
  const cookieName =
    path === "/"
      ? cfg.production
        ? `__Host-${name}`
        : name
      : cfg.production
        ? `__Secure-${cfg.serviceId}_${name}`
        : `${cfg.serviceId}_${name}`;
  return { name: cookieName, options: { httpOnly: true, secure: cfg.production, sameSite: "lax", path } };
}

export function securityHeaders({ sensitive = false, hsts = true } = {}) {
  const h = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": sensitive ? "same-origin" : "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'",
  };
  if (hsts) h["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains";
  if (sensitive) h["Cache-Control"] = "no-store";
  return h;
}

export function expressSecurity(opts) {
  const h = securityHeaders(opts);
  return (req, res, next) => {
    res.removeHeader("X-Powered-By");
    for (const [k, v] of Object.entries(h)) res.setHeader(k, v);
    next();
  };
}

export function safeNext(value, fallback = "/") {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\") || /[\u0000-\u001f]/.test(value)) {
    return fallback;
  }
  return value;
}
