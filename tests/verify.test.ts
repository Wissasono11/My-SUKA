import { test } from "node:test";
import assert from "node:assert/strict";
import { SignJWT, generateKeyPair, exportJWK, createLocalJWKSet } from "jose";
import { verifySessionToken, SESSION_AUDIENCE as AUDIENCE } from "../src/lib/sso/verify";

const ISS = "https://mysuka.test";
const TEST_SUB = "11111111-1111-4111-8111-111111111111";
const user = {
  id: TEST_SUB,
  nim_nip: "23106050017",
  email: "a@student.uin-suka.ac.id",
  name: "A",
  primary_role: "MAHASISWA",
  role: "MAHASISWA",
  faculty: "SAINTEK",
  department: "Informatika",
  status: "active",
  photo_url: "https://cdn.example.test/a.jpg",
};

async function setup() {
  const { privateKey, publicKey } = await generateKeyPair("RS256");
  const jwk = { ...(await exportJWK(publicKey)), kid: "k1", alg: "RS256", use: "sig" };
  const keys = createLocalJWKSet({ keys: [jwk] });
  const sign = (over: { iss?: string; aud?: string; exp?: string | number; jti?: string | null; typ?: string; sid?: string | null } = {}) => {
    const b = new SignJWT({ user, typ: over.typ ?? "session", ...(over.sid === null ? {} : { sid: over.sid ?? "sid1" }) })
      .setProtectedHeader({ alg: "RS256", kid: "k1" })
      .setIssuer(over.iss ?? ISS)
      .setAudience(over.aud ?? AUDIENCE)
      .setSubject(TEST_SUB)
      .setIssuedAt()
      .setExpirationTime(over.exp ?? "60s");
    if (over.jti !== null) b.setJti(over.jti ?? "abc");
    return b.sign(privateKey);
  };
  return { keys, sign, privateKey };
}

test("token valid dari portal-api diterima Next lewat JWKS dan memetakan photo_url", async () => {
  const { keys, sign } = await setup();
  const parsed = await verifySessionToken(await sign(), keys, ISS);
  assert.equal(parsed?.email, "a@student.uin-suka.ac.id");
  assert.equal(parsed?.picture_url, "https://cdn.example.test/a.jpg");
});

test("issuer, audience, kedaluwarsa, tanpa jti, dan tanda tangan salah ditolak", async () => {
  const { keys, sign } = await setup();
  assert.equal(await verifySessionToken(await sign({ iss: "https://lain" }), keys, ISS), null);
  assert.equal(await verifySessionToken(await sign({ aud: "lain" }), keys, ISS), null);
  assert.equal(await verifySessionToken(await sign({ exp: Math.floor(Date.now() / 1000) - 10 }), keys, ISS), null);
  assert.equal(await verifySessionToken(await sign({ jti: null }), keys, ISS), null);
  assert.equal(await verifySessionToken(await sign({ sid: null }), keys, ISS), null);
  const other = await setup();
  assert.equal(await verifySessionToken(await other.sign(), keys, ISS), null);
  assert.equal(await verifySessionToken("bukan.token.sama", keys, ISS), null);
});

test("alg none/HS256 ditolak (hanya RS256)", async () => {
  const { keys } = await setup();
  const hs = await new SignJWT({ user, typ: "session", sid: "s" })
    .setProtectedHeader({ alg: "HS256", kid: "k1" })
    .setIssuer(ISS)
    .setAudience(AUDIENCE)
    .setSubject(TEST_SUB)
    .setIssuedAt()
    .setExpirationTime("60s")
    .setJti("j")
    .sign(new TextEncoder().encode("secret-secret-secret-secret-secret!!"));
  assert.equal(await verifySessionToken(hs, keys, ISS), null);
});

test("token serah-terima/widget (aud layanan atau typ bukan session) ditolak sebagai sesi", async () => {
  const { keys, sign } = await setup();
  assert.equal(await verifySessionToken(await sign({ aud: "sukaketemu", typ: "mysuka_sso" }), keys, ISS), null);
  assert.equal(await verifySessionToken(await sign({ typ: "mysuka_sso" }), keys, ISS), null);
  assert.equal(await verifySessionToken(await sign({ typ: "mysuka_widget" }), keys, ISS), null);
});
