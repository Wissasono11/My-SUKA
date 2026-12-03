import { jwtVerify, type JWTVerifyGetKey } from "jose";

export type PrimaryRole = "MAHASISWA" | "DOSEN" | "STAF" | "ADMIN";
export interface SsoUser {
  id: string;
  nim_nip: string;
  email: string;
  name: string;
  primary_role: PrimaryRole;
  role?: PrimaryRole;
  faculty: string;
  department: string;
  status?: string;
  photo_url?: string | null;
  picture_url?: string;
  identity_provider?: "google" | "password" | "development" | string;
  email_verified?: boolean;
  identity_source?: "central_identity_directory" | "google_profile_fallback" | "development_fixture" | string;
}

/** Audience token SESI portal. Token serah-terima layanan memakai aud = id layanan dan ditolak di sini. */
export const SESSION_AUDIENCE = "mysuka-portal";
export const issuer = () => (process.env.SSO_ISSUER ?? process.env.APP_BASE_URL ?? "http://localhost:3000").replace(/\/+$/, "");

/** Token ditandatangani portal-api (FastAPI). Next hanya memverifikasi lewat JWKS; tidak memegang kunci privat. */
export async function verifySessionToken(token: string, keys: JWTVerifyGetKey, expectedIssuer = issuer()): Promise<SsoUser | null> {
  try {
    const { payload } = await jwtVerify(token, keys, {
      issuer: expectedIssuer,
      audience: SESSION_AUDIENCE,
      algorithms: ["RS256"],
      requiredClaims: ["exp", "iat", "sub", "jti", "sid"],
    });
    if (payload.typ !== "session" || typeof payload.sid !== "string") return null;
    const user = payload.user as SsoUser | undefined;
    if (!user || typeof user.id !== "string" || typeof user.email !== "string") return null;
    const rawPicture = user.photo_url ?? user.picture_url;
    const picture_url = typeof rawPicture === "string" && rawPicture.startsWith("https://") ? rawPicture : undefined;
    return {
      ...user,
      primary_role: user.primary_role ?? user.role ?? "MAHASISWA",
      picture_url,
    };
  } catch {
    return null;
  }
}
