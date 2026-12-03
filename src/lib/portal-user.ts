import { redirect } from "next/navigation";
import { getSessionUser, type SsoUser } from "@/lib/sso/session";

/** Memastikan sesi portal aktif; pengguna tanpa sesi selalu diarahkan ke /login. */
export async function requirePortalUser(returnTo = "/dashboard"): Promise<SsoUser> {
  const user = await getSessionUser();
  if (!user) redirect(`/login?returnTo=${encodeURIComponent(returnTo)}`);
  return user;
}
