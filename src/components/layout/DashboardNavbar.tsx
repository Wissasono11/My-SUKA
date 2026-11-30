import PageContainer from "@/components/ui/PageContainer";
import type { SsoUser } from "@/lib/sso/session";

interface DashboardNavbarProps {
  user: SsoUser;
}

function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join("")
      .toUpperCase() || "U"
  );
}

export default function DashboardNavbar({ user }: DashboardNavbarProps) {
  const identityNumber = user.nim_nip?.trim() || user.id;

  return (
    <header className="sticky top-0 z-50 min-h-[62px] border-b border-border bg-surface/95 backdrop-blur-[14px] sm:min-h-[72px]">
      <PageContainer className="flex min-h-[62px] items-center justify-between gap-5 sm:min-h-[72px]">
        <a
          className="inline-flex items-center gap-2 text-base font-extrabold tracking-[-0.5px] text-brand-primary no-underline sm:gap-[11px] sm:text-[19px]"
          href="/dashboard"
          aria-label="My-SUKA Dashboard"
        >
          <span
            className="grid size-8 place-items-center rounded-[11px] bg-brand-primary text-lg text-on-primary sm:size-9"
            aria-hidden="true"
          >
            M
          </span>
          <span>My-SUKA</span>
        </a>

        <div className="flex min-w-0 items-center gap-[9px] sm:gap-4">
          <span className="max-w-[104px] truncate text-[10px] font-bold text-ink-muted tabular-nums sm:max-w-none sm:text-[13px]">
            {identityNumber}
          </span>
          <span className="h-[23px] w-px bg-border sm:h-7" aria-hidden="true" />

          <details className="group relative">
            <summary
              className="flex min-h-[44px] cursor-pointer list-none items-center gap-[5px] sm:gap-2.5 [&::-webkit-details-marker]:hidden"
              aria-label="Buka menu profil"
            >
              {user.picture_url ? (
                // Google profile images are provided by the SSO identity provider.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  className="size-[34px] flex-none rounded-full border border-border bg-brand-primary-soft object-cover sm:size-[38px]"
                  src={user.picture_url}
                  alt=""
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span
                  className="grid size-[34px] flex-none place-items-center rounded-full border border-border bg-brand-primary-soft text-xs font-extrabold text-brand-primary sm:size-[38px]"
                  aria-hidden="true"
                >
                  {getInitials(user.name)}
                </span>
              )}
              <span className="hidden max-w-[190px] truncate text-[13px] font-bold text-ink sm:inline">
                {user.name}
              </span>
              <span
                className="text-[17px] text-ink-muted transition-transform duration-150 group-open:rotate-180"
                aria-hidden="true"
              >
                ⌄
              </span>
            </summary>

            <div className="absolute top-[calc(100%+13px)] right-0 w-[min(250px,calc(100vw-32px))] rounded-[14px] border border-border bg-surface p-2 shadow-elevation-3">
              <div className="grid gap-[3px] border-b border-border px-[11px] pt-2.5 pb-[13px]">
                <strong className="truncate text-[13px] text-ink">{user.name}</strong>
                <span className="truncate text-[11px] text-ink-muted">{user.email}</span>
              </div>
              <form method="post" action="/api/sso/logout">
                <button
                  className="mt-1.5 min-h-[40px] w-full cursor-pointer rounded-[9px] border-0 bg-transparent px-[11px] text-left text-[13px] font-bold text-danger hover:bg-warning-soft"
                  type="submit"
                >
                  Logout
                </button>
              </form>
            </div>
          </details>
        </div>
      </PageContainer>
    </header>
  );
}
