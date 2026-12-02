import { redirect } from "next/navigation";
import { getSessionUser, type SsoUser } from "@/lib/sso/session";
import type { PrimaryRole } from "@/lib/sso/verify";

const DEV_DEBUG_USER: SsoUser = {
  id: "dev-debug",
  nim_nip: "22106050001",
  email: "hannah.khairunnisa@student.uin-suka.ac.id",
  name: "Hannah Khairunnisa F.",
  primary_role: "MAHASISWA" satisfies PrimaryRole,
  faculty: "Sains dan Teknologi",
  department: "Informatika",
};

/** Memastikan sesi portal valid; fallback dev-only dipakai untuk debugging UI lokal. */
export async function requirePortalUser(returnTo = "/dashboard"): Promise<SsoUser> {
  const sessionUser = await getSessionUser();
  const user = sessionUser ?? (process.env.NODE_ENV !== "production" ? DEV_DEBUG_USER : null);
  if (!user) redirect(`/login?returnTo=${encodeURIComponent(returnTo)}`);
  return user;
}
