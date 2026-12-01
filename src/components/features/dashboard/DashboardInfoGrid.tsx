import SectionHeading from "@/components/ui/SectionHeading";

interface InfoItem {
  icon: string;
  title: string;
  description: string;
  action?: { label: string; href: string };
}

const PORTAL_INFO_ITEMS: readonly InfoItem[] = [
  {
    icon: "↗",
    title: "Akses terpadu dengan SSO",
    description: "Gunakan satu akun untuk berpindah antar layanan tanpa perlu login berulang kali.",
  },
  {
    icon: "▣",
    title: "Dirancang untuk berbagai perangkat",
    description: "My-SUKA dapat diakses melalui desktop, tablet, maupun perangkat seluler.",
  },
  {
    icon: "?",
    title: "Butuh bantuan?",
    description: "Hubungi PTIPD UIN Sunan Kalijaga melalui kanal kontak resmi universitas.",
    action: { label: "Hubungi kami", href: "mailto:humas@uin-suka.ac.id" },
  },
];

export default function DashboardInfoGrid() {
  return (
    <section className="mt-[clamp(48px,6vw,72px)]" aria-labelledby="dashboard-information-title">
      <SectionHeading
        id="dashboard-information-title"
        eyebrow="INFORMASI PORTAL"
        title="Informasi untuk Anda"
        description="Kenali fitur dan dukungan yang tersedia di portal My-SUKA."
      />
      <div className="grid grid-cols-1 gap-[13px] sm:grid-cols-2 sm:gap-[18px] lg:grid-cols-3">
        {PORTAL_INFO_ITEMS.map((item) => (
          <article
            key={item.title}
            className="min-h-[190px] rounded-[15px] border border-border bg-surface p-[23px]"
          >
            <span
              className="grid size-[38px] place-items-center rounded-[11px] bg-warning-soft text-[19px] font-extrabold text-brand-secondary-light"
              aria-hidden="true"
            >
              {item.icon}
            </span>
            <h3 className="mt-[15px] text-sm font-bold text-ink">{item.title}</h3>
            <p className="mt-[7px] text-xs leading-[1.6] text-ink-muted">{item.description}</p>
            {item.action && (
              <a
                href={item.action.href}
                className="mt-3 inline-flex gap-2 text-xs font-extrabold text-brand-primary no-underline hover:underline"
              >
                {item.action.label} <span aria-hidden="true">→</span>
              </a>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
