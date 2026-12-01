import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import LoginCard from "@/components/features/auth/LoginCard";
import LoginShowcasePanel from "@/components/features/auth/LoginShowcasePanel";
import { getLoginErrorMessage } from "@/utils/login-errors";
import { safeReturnTo } from "@/utils/return-to";
import { getSessionUser } from "@/lib/sso/session";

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
      data-node-id="171:165"
    >
      <div
        className="flex min-h-svh flex-col justify-between gap-10 px-6 py-7 sm:px-12 sm:py-10 lg:px-[84px] lg:py-[45px]"
        data-node-id="212:2883"
      >
        <div className="flex items-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-sm no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-4"
            data-node-id="212:3084"
          >
            <span className="relative h-[36px] w-[31px] shrink-0" aria-hidden="true" data-node-id="259:1002">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/login/dbd8d.svg"
                alt=""
                width={31}
                height={36}
                className="block h-[36px] w-[31px]"
              />
              <span className="absolute inset-[16.92%_17.4%_18.96%_17.71%]" data-node-id="259:1011">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/login/3f13d.svg"
                  alt=""
                  width={20}
                  height={23}
                  className="block size-full"
                />
              </span>
            </span>
            <span
              className="bg-gradient-to-b from-[#1d7849] from-[26.92%] to-brand-primary-dark to-[146.15%] bg-clip-text text-[18px] font-semibold leading-normal text-transparent forced-colors:bg-none forced-colors:text-[CanvasText]"
              data-node-id="212:3089"
            >
              MySuka
            </span>
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center py-4">
          <LoginCard target={target} errorMessage={getLoginErrorMessage(error)} />
        </div>

        <p className="text-center text-[11px] font-normal text-ink-muted" data-node-id="292:524">
          Copyright © 2026 <span className="font-semibold">PTIPD - UIN Sunan Kalijaga</span> All Rights Reserved.
        </p>
      </div>

      <div className="p-4 pt-0 sm:px-8 sm:pb-8 lg:p-5 lg:pl-0">
        <LoginShowcasePanel />
      </div>
    </main>
  );
}
