import type { SsoUser } from "@/lib/sso/verify";

interface IdentityProviderPanelProps {
  user: SsoUser;
}

const PROVIDER_LABELS: Record<string, string> = {
  google: "Google Identity Provider",
  password: "My-SUKA Password Login",
  password: "My-SUKA Password Login",
  development: "Development Login",
};

const SOURCE_LABELS: Record<string, string> = {
  central_identity_directory: "Central Identity Directory",
  google_profile_fallback: "Google profile fallback",
  development_fixture: "Development fixture",
};

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 border-t border-border py-3 first:border-t-0 first:pt-0 last:pb-0">
      <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">{label}</dt>
      <dd className="mt-1 break-words text-sm font-semibold text-ink">{value || "—"}</dd>
    </div>
  );
}

/**
 * Menampilkan jalur autentikasi pada sesi yang sedang aktif.
 * Ini metadata sesi saat login, bukan pemeriksaan health real-time terhadap Google/Directory.
 */
export default function IdentityProviderPanel({ user }: IdentityProviderPanelProps) {
  const provider = user.identity_provider ?? "unknown";
  const source = user.identity_source ?? "unknown";
  const directoryConnected = source === "central_identity_directory";

  return (
    <section
      className="mt-[clamp(48px,6vw,72px)] rounded-[18px] border border-border bg-surface p-5 sm:p-7"
      aria-labelledby="identity-provider-title"
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <p className="text-[10px] font-extrabold tracking-[0.12em] text-brand-primary">IDENTITAS AKUN</p>
          <h2 id="identity-provider-title" className="mt-1 text-lg font-bold text-ink">
            Identity Provider & Directory
          </h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-ink-muted">
            Informasi sumber autentikasi dan profil yang digunakan saat sesi My-SUKA dibuat.
          </p>
        </div>
        <span
          className={[
            "inline-flex w-fit items-center gap-2 rounded-pill px-3 py-1.5 text-[11px] font-bold",
            directoryConnected ? "bg-brand-primary-soft text-brand-primary" : "bg-warning-soft text-warning",
          ].join(" ")}
        >
          <span className={["size-1.5 rounded-full", directoryConnected ? "bg-brand-primary" : "bg-warning"].join(" ")} />
          {directoryConnected ? "Directory terhubung saat login" : "Directory belum digunakan"}
        </span>
      </div>

      <dl className="mt-6 grid grid-cols-1 gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
        <Detail label="Identity Provider" value={PROVIDER_LABELS[provider] ?? provider} />
        <Detail label="Email terautentikasi" value={user.email} />
        <Detail
          label="Verifikasi email IdP"
          value={provider === "password" ? "Tidak menggunakan email IdP" : user.email_verified ? "Terverifikasi" : "Belum diverifikasi / mode pengembangan"}
        />
        <Detail label="Sumber profil" value={SOURCE_LABELS[source] ?? source} />
        <Detail label="NIM / NIP Directory" value={user.nim_nip} />
        <Detail label="Role kampus" value={user.primary_role} />
        <Detail label="Fakultas" value={user.faculty} />
        <Detail label="Program studi / unit" value={user.department} />
        <Detail label="ID pengguna portal" value={user.id} />
      </dl>

      <p className="mt-5 border-t border-border pt-4 text-[11px] leading-relaxed text-ink-muted">
        Catatan: status di atas merekam jalur yang dipakai pada autentikasi terakhir. Status ini bukan health check
        langsung ke Google atau Identity Directory. Google memverifikasi email untuk sesi Google SSO. Pada login
        password, kredensial diverifikasi oleh Identity Directory; data profil dan role tetap berasal dari directory.
      </p>
    </section>
  );
}
