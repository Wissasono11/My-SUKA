import Link from "next/link";
import mysukaLoginSvg from "@/assets/svg/mysuka-login.svg";
import PageContainer from "@/components/ui/PageContainer";
import type { SsoUser } from "@/lib/sso/session";
import type { PrimaryRole } from "@/lib/sso/verify";

interface DashboardNavbarProps {
  user: SsoUser;
}

const ROLE_LABELS: Record<PrimaryRole, string> = {
  MAHASISWA: "Mahasiswa",
  DOSEN: "Dosen",
  STAF: "Staf",
  ADMIN: "Admin",
};

export default function DashboardNavbar({ user }: DashboardNavbarProps) {
  const roleLabel = ROLE_LABELS[user.primary_role] ?? "Pengguna";

  return (
    <header className="sticky top-0 z-50 bg-surface shadow-[0_2px_4px_rgba(0,0,0,0.08)]">
      <PageContainer className="flex min-h-[68px] items-center justify-between gap-4 py-3 sm:min-h-[84px] lg:min-h-[106px]">
        <Link
          className="inline-flex shrink-0 items-center gap-2 rounded-sm no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-4"
          href="/dashboard"
          aria-label="Beranda MySuka"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={mysukaLoginSvg.src}
            alt=""
            width={30}
            height={30}
            className="block h-[30px] w-[30px] shrink-0 sm:h-[36px] sm:w-[31px]"
            aria-hidden="true"
          />
          <span className="bg-gradient-to-b from-[#1d7849] from-[26.92%] to-brand-primary-dark to-[146.15%] bg-clip-text text-[18px] font-semibold leading-normal text-transparent forced-colors:bg-none forced-colors:text-[CanvasText]">
            MySuka
          </span>
        </Link>

        <details className="group relative min-w-0">
          <summary
            className="flex min-h-[44px] cursor-pointer list-none items-center gap-2.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-4 sm:gap-[15px] [&::-webkit-details-marker]:hidden"
            aria-label="Buka menu profil"
          >
            {user.picture_url ? (
              // Foto profil berasal dari penyedia identitas SSO Google.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                className="size-[34px] shrink-0 rounded-full border border-border bg-brand-primary-soft object-cover"
                src={user.picture_url}
                alt=""
                referrerPolicy="no-referrer"
              />
            ) : (
              <span
                className="inline-flex size-[34px] shrink-0 items-center justify-center rounded-full bg-brand-primary text-surface"
                aria-hidden="true"
              >
                <svg viewBox="2 2 20 20" className="size-full" fill="currentColor" aria-hidden="true">
                  <circle cx="12" cy="9.5" r="3.5" />
                  <path d="M12 20c-2.03 0-4.43-.82-6.14-2.88a9.947 9.947 0 0 1 12.28 0C16.43 19.18 14.03 20 12 20Z" />
                </svg>
              </span>
            )}

            <span className="hidden min-w-0 flex-col items-start text-left leading-tight sm:flex">
              <span className="max-w-[150px] truncate text-sm font-medium text-brand-primary-dark sm:max-w-[200px] sm:text-base">
                {user.name}
              </span>
              <span className="text-xs font-normal text-ink-muted sm:text-[14px]">
                {roleLabel}
              </span>
            </span>
          </summary>

          <div className="absolute top-[calc(100%+10px)] right-0 w-[min(260px,calc(100vw-32px))] rounded-[14px] border border-border bg-surface p-2 shadow-elevation-3">
            <div className="grid gap-0.5 border-b border-border px-[11px] pt-2 pb-3">
              <strong className="truncate text-[13px] font-semibold text-ink">{user.name}</strong>
              <span className="truncate text-[11px] text-ink-muted tabular-nums">{user.nim_nip || user.id}</span>
              <span className="truncate text-[11px] text-ink-muted">{user.email}</span>
            </div>
            <form method="post" action="/api/sso/logout">
              <button
                className="mt-1.5 min-h-[40px] w-full cursor-pointer rounded-[9px] border-0 bg-transparent px-[11px] text-left text-[13px] font-bold text-danger hover:bg-warning-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                type="submit"
              >
                Logout
              </button>
            </form>
          </div>
        </details>
      </PageContainer>
    </header>
  );
}
