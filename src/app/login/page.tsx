import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LoginCard from "@/components/features/auth/LoginCard";
import { getLoginErrorMessage } from "@/components/features/auth/login-errors";
import { safeReturnTo } from "@/lib/return-to";
import { getSessionUser } from "@/lib/sso/session";

export const metadata: Metadata = {
  title: "Masuk",
  description: "Masuk ke MySuka dengan akun Google UIN Sunan Kalijaga.",
  alternates: { canonical: "/login" },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; returnTo?: string }>;
}) {
  const { error, returnTo } = await searchParams;
  const target = safeReturnTo(returnTo);
  if (await getSessionUser()) redirect(target);

  return (
    <main
      id="konten"
      className="grid min-h-svh place-items-center bg-page bg-[radial-gradient(circle_at_15%_10%,rgba(25,125,77,0.09),transparent_32%),radial-gradient(circle_at_90%_80%,rgba(25,125,77,0.08),transparent_30%)] px-5 py-[clamp(28px,6vh,72px)]"
    >
      <LoginCard target={target} errorMessage={getLoginErrorMessage(error)} />
    </main>
  );
}
