import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import LoginCard from "@/components/features/auth/LoginCard";
import LoginShowcasePanel from "@/components/features/auth/LoginShowcasePanel";
import { getLoginErrorMessage } from "@/utils/login-errors";
import { safeReturnTo } from "@/utils/return-to";
import { getSessionUser } from "@/lib/sso/session";
import mysukaSvgLogin from "@/assets/svg/mysuka-login.svg";

export const metadata: Metadata = {
  title: "Masuk",
  description: "Masuk ke MySuka menggunakan akun UIN Sunan Kalijaga Anda.",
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
      className="grid min-h-svh grid-cols-1 bg-page lg:grid-cols-[minmax(0,1fr)_minmax(0,47%)]"
    >
      <div
        className="flex min-h-svh flex-col justify-between gap-10 px-6 py-7 sm:px-12 sm:py-10 lg:px-[84px] lg:py-[45px]"
      >
        <div className="flex items-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-sm no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-4"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={mysukaSvgLogin.src}
              alt=""
              width={30}
              height={30}
              className="block h-[30px] w-[30px] shrink-0"
              aria-hidden="true"
            />
            <span
              className="bg-gradient-to-b from-[#1d7849] from-[26.92%] to-brand-primary-dark to-[146.15%] bg-clip-text text-[18px] font-semibold leading-normal text-transparent forced-colors:bg-none forced-colors:text-[CanvasText]"
            >
              MySuka
            </span>
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center py-4">
          <LoginCard errorMessage={getLoginErrorMessage(error)} returnTo={target} />
        </div>

        <p className="text-center text-[11px] font-normal text-ink-muted">
          Copyright © 2026 <span className="font-semibold">PTIPD - UIN Sunan Kalijaga</span> All Rights Reserved.
        </p>
      </div>

      <div className="hidden lg:block lg:p-5 lg:pl-0">
        <LoginShowcasePanel />
      </div>
    </main>
  );
}
