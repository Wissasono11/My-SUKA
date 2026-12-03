import { test } from "node:test";
import assert from "node:assert/strict";
import { SignJWT, exportJWK, generateKeyPair, createLocalJWKSet } from "jose";
import * as kit from "../mysuka-sso.mjs";

const ISS = "https://mysuka.test";
const SVC = "sukaketemu";
const CB = `${ISS}/${SVC}/sso-callback`;
const SECRET = "k".repeat(40);
const TEST_SUB = "11111111-1111-4111-8111-111111111111";

const portal = await generateKeyPair("RS256");
const attacker = await generateKeyPair("RS256");
const jwk = { ...(await exportJWK(portal.publicKey)), kid: "portal-1", alg: "RS256", use: "sig" };
const keys = createLocalJWKSet({ keys: [jwk] });
const cfg = {
  serviceId: SVC,
  issuer: ISS,
  jwksUrl: `${ISS}/.well-known/jwks.json`,
  exchangeUrl: `${ISS}/api/sso/exchange`,
  callbackUrl: CB,
  clientSecret: SECRET,
  production: true,
};
const verifier = () => kit.createVerifier(cfg, { keys });

async function tok({ key = portal.privateKey, alg = "RS256", kid = "portal-1", header = {}, ...over } = {}) {
  const now = Math.floor(Date.now() / 1000);
  const p = {
    iss: ISS,
    aud: SVC,
    iat: now,
    exp: now + 60,
    jti: crypto.randomUUID(),
    sub: TEST_SUB,
    sid: "sid_abc",
    typ: "mysuka_sso",
    service_id: SVC,
    profile: {
      nim_nip: "23106050017",
      email: "mhs@student.uin-suka.ac.id",
      name: "Mahasiswa",
      role: "MAHASISWA",
      faculty: "SAINTEK",
      department: "Informatika",
      status: "active",
      photo_url: null,
    },
    ...over,
  };
  for (const k of Object.keys(p)) if (p[k] === null) delete p[k];
  return new SignJWT(p).setProtectedHeader({ alg, kid, ...header }).sign(key);
}

const logoutTok = (over = {}) => tok({ typ: "mysuka_backchannel_logout", service_id: undefined, profile: undefined, ...over });
const rejects = (p, msg) => assert.rejects(p, (e) => e instanceof kit.SsoError && (!msg || msg.test(e.message)));

test("handoff sah, sekali pakai", async () => {
  const v = verifier(), t = await tok();
  const c = await v.verifyHandoff(t);
  assert.equal(c.sub, TEST_SUB);
  assert.equal(c.role, "MAHASISWA");
  await rejects(v.verifyHandoff(t), /replay/);
});

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const now = () => Math.floor(Date.now() / 1000);
const base = () => ({
  iss: ISS, aud: SVC, iat: now(), exp: now() + 60, jti: crypto.randomUUID(),
  sub: TEST_SUB, sid: "s", typ: "mysuka_sso", service_id: SVC, profile: { status: "active" },
});
const cases = {
  "alg none": () => `${b64({ alg: "none", typ: "JWT", kid: "portal-1" })}.${b64(base())}.`,
  "HS256 (kunci publik sebagai rahasia)": async () => {
    const { createHmac } = await import("node:crypto");
    const head = b64({ alg: "HS256", typ: "JWT", kid: "portal-1" }), body = b64(base());
    return `${head}.${body}.${createHmac("sha256", JSON.stringify(jwk)).update(`${head}.${body}`).digest("base64url")}`;
  },
  "ditandatangani penyerang": () => tok({ key: attacker.privateKey }),
  "kid tak dikenal": () => tok({ kid: "evil" }),
  "kid kosong": () => tok({ kid: "" }),
  "aud layanan lain": () => tok({ aud: "paas", service_id: "paas" }),
  "aud daftar memuat layanan lain": () => tok({ aud: [SVC, "paas"] }),
  "iss lain": () => tok({ iss: "https://evil.example" }),
  "typ widget sebagai handoff": () => tok({ typ: "mysuka_widget" }),
  "typ session sebagai handoff": () => tok({ typ: "session", aud: "mysuka-portal" }),
  "service_id layanan lain": () => tok({ service_id: "paas" }),
  "sub bukan UUID": () => tok({ sub: "usr_abc" }),
  "profile tidak aktif": () => tok({ profile: { status: "inactive", role: "MAHASISWA" } }),
  "kedaluwarsa": () => tok({ iat: now() - 400, exp: now() - 200 }),
  "iat di masa depan": () => tok({ iat: now() + 120, exp: now() + 160 }),
  "umur terlalu panjang": () => tok({ exp: now() + 120 }),
  "tanpa jti": () => tok({ jti: null }),
  "tanpa sid": () => tok({ sid: null }),
  "sampah": () => "bukan.jwt.sama-sekali",
  "terlalu panjang": () => "a".repeat(9000),
  "kosong": () => "",
};
for (const [name, make] of Object.entries(cases)) test(`handoff palsu ditolak: ${name}`, async () => rejects(verifier().verifyHandoff(await make())));

test("widget tidak sekali pakai, typ & service_id dikunci", async () => {
  const v = verifier(), t = await tok({ typ: "mysuka_widget" });
  await v.verifyWidget(t);
  await v.verifyWidget(t);
  await rejects(v.verifyWidget(await tok({ typ: "mysuka_sso" })));
  await rejects(v.verifyWidget(await tok({ typ: "mysuka_widget", service_id: "paas" })));
});

test("logout token: sah, replay ditolak, cacat ditolak", async () => {
  const v = verifier(), t = await logoutTok();
  assert.equal((await v.verifyLogout(t)).sid, "sid_abc");
  await rejects(v.verifyLogout(t), /replay/);
  for (const over of [{ typ: "mysuka_sso" }, { sid: null }, { aud: "paas" }, { sub: "usr_abc" }]) {
    await rejects(verifier().verifyLogout(await logoutTok(over)));
  }
  await rejects(verifier().verifyHandoff(await logoutTok()));
});

test("konfigurasi menolak rahasia pendek dan http di produksi", () => {
  assert.throws(() => kit.validateConfig({ ...cfg, clientSecret: "pendek" }), kit.SsoError);
  assert.throws(() => kit.validateConfig({ ...cfg, issuer: "http://mysuka.example" }), /https/);
  kit.validateConfig({
    ...cfg,
    issuer: "http://localhost:8000",
    jwksUrl: "http://localhost:8000/j",
    exchangeUrl: "http://localhost:8000/e",
    callbackUrl: "http://localhost:8000/cb",
  });
  assert.throws(() => kit.loadConfig({}), /belum lengkap/);
  const loaded = kit.loadConfig({
    MYSUKA_CLIENT_ID: "campusfix",
    MYSUKA_ISSUER: "https://mysuka.web.id",
    MYSUKA_CLIENT_SECRET: "x".repeat(32),
    MYSUKA_CALLBACK_URL: "https://mysuka.web.id/campusfix/sso-callback",
  });
  assert.equal(loaded.jwksUrl, "https://mysuka.web.id/.well-known/jwks.json");
  assert.equal(loaded.sessionCheckUrl, "https://mysuka.web.id/api/sso/session/check");
});

test("cookie sesi host-only dan path sempit; header sensitif; safeNext", () => {
  const c = kit.sessionCookie(cfg);
  assert.equal(c.name, "__Host-session");
  assert.deepEqual(c.options, { httpOnly: true, secure: true, sameSite: "lax", path: "/" });
  const cPath = kit.sessionCookie(cfg, "session", "/sukaketemu");
  assert.equal(cPath.name, "__Secure-sukaketemu_session");
  assert.equal(cPath.options.path, "/sukaketemu");
  assert.equal(kit.sessionCookie({ ...cfg, production: false }).name, "session");
  const h = kit.securityHeaders({ sensitive: true });
  assert.equal(h["Cache-Control"], "no-store");
  assert.equal(h["Referrer-Policy"], "same-origin");
  assert.match(h["Content-Security-Policy"], /frame-ancestors 'none'/);
  for (const bad of ["//evil.example", "https://evil.example", "/\\evil", "/a\nb", "", null]) assert.equal(kit.safeNext(bad, "/x"), "/x");
  assert.equal(kit.safeNext("/a?b=1"), "/a?b=1");
});

test("transaksi PKCE + state dan verifyState konstan waktu", async () => {
  const { createHash } = await import("node:crypto");
  const tx = kit.newLoginTransaction(cfg);
  assert.equal(createHash("sha256").update(tx.verifier).digest("base64url"), tx.challenge);
  assert.equal(tx.challenge.length, 43);
  assert.match(tx.authorizeUrl, /code_challenge_method=S256/);
  assert.equal(kit.verifyState(tx.state, tx.state), true);
  assert.equal(kit.verifyState(tx.state, "wrong"), false);
});

test("exchange v1.1: grant_type, redirect_uri, code_verifier wajib dan access_token dibaca", async () => {
  let seen;
  const ok = async (url, init) => {
    seen = { url, init };
    return new Response(JSON.stringify({ access_token: "t", token_type: "Bearer" }), { status: 200 });
  };
  assert.equal(await kit.exchangeCode(cfg, "c".repeat(30), "v".repeat(50), { fetchImpl: ok }), "t");
  assert.equal(seen.init.redirect, "error");
  const sent = JSON.parse(seen.init.body);
  assert.equal(sent.grant_type, "authorization_code");
  assert.equal(sent.redirect_uri, CB);
  assert.equal(sent.client_id, SVC);
  await rejects(kit.exchangeCode(cfg, "pendek", "v".repeat(50)));
  await rejects(kit.exchangeCode(cfg, "c".repeat(30), "pendek"));
  for (const [status, body] of [[401, "{}"], [200, '{"access_token":"t"}'], [200, "bukan json"]]) {
    await rejects(kit.exchangeCode(cfg, "c".repeat(30), "v".repeat(50), { fetchImpl: async () => new Response(body, { status }) }));
  }
  await rejects(
    kit.exchangeCode(cfg, "c".repeat(30), "v".repeat(50), { fetchImpl: async () => { throw new TypeError("net"); } }),
    /exchange gagal/,
  );
});

test("SessionIndex mengabaikan authSource local dan CentralSessionSync melakukan cache & throttle", async () => {
  const idx = new kit.SessionIndex();
  const ended = [];
  idx.bind("l1", "s1", { sub: TEST_SUB, authSource: "mysuka" });
  idx.bind("l_local", "s1", { sub: TEST_SUB, authSource: "local" });
  assert.equal(idx.endByPortalSid("s1", (id) => ended.push(id)), 1);
  assert.deepEqual(ended, ["l1"]);

  const calls = [];
  const sync = new kit.CentralSessionSync(cfg, {
    checkIntervalSeconds: 60,
    activityThrottleSeconds: 60,
    fetchImpl: async (url) => {
      calls.push(url);
      return new Response(JSON.stringify({ active: true }), { status: 200 });
    },
  });
  assert.equal(await sync.checkSession("s1", TEST_SUB), true);
  assert.equal(await sync.checkSession("s1", TEST_SUB), true);
  assert.equal(calls.length, 1);
  assert.equal(await sync.checkSession("s1", TEST_SUB, { force: true }), true);
  assert.equal(calls.length, 2);
  assert.equal(await sync.reportActivity("s1", TEST_SUB), true);
  assert.equal(await sync.reportActivity("s1", TEST_SUB), true);
  assert.equal(calls.length, 3);
});

test("replay cache memori", () => {
  const c = new kit.MemoryReplayCache();
  assert.equal(c.seenBefore("a", 30), false);
  assert.equal(c.seenBefore("a", 30), true);
  assert.equal(c.seenBefore("b", 30), false);
});
