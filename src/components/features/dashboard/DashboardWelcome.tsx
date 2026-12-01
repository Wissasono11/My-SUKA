export default function DashboardWelcome({ userName }: { userName: string }) {
  const firstName = userName.split(" ")[0];

  return (
    <section
      className="relative flex min-h-[170px] items-center justify-between gap-6 overflow-hidden rounded-lg bg-[linear-gradient(115deg,#104f32,#176d45_68%,#1b7950)] p-[clamp(26px,4vw,42px)] text-on-primary shadow-elevation-3 after:pointer-events-none after:absolute after:-top-[170px] after:-right-[95px] after:size-[310px] after:rounded-full after:border after:border-white/15 after:shadow-[0_0_0_32px_rgba(255,255,255,0.035),0_0_0_66px_rgba(255,255,255,0.025)] after:content-[''] sm:min-h-[188px] sm:rounded-[20px]"
      aria-labelledby="dashboard-title"
    >
      <div>
        <p className="text-[10px] font-extrabold tracking-[0.12em] text-on-primary-muted">
          PORTAL LAYANAN TERPADU UIN SUNAN KALIJAGA
        </p>
        <h1
          id="dashboard-title"
          className="mt-2.5 text-[clamp(26px,3.4vw,38px)] font-extrabold leading-[1.16] tracking-[-0.9px]"
        >
          Selamat datang, {firstName}.
        </h1>
        <p className="mt-2.5 max-w-[290px] text-xs text-on-primary/80 sm:max-w-none sm:text-sm">
          Akses layanan digital kampus dalam satu ruang yang terintegrasi.
        </p>
      </div>
      <span
        className="relative z-[1] grid size-[46px] flex-none place-items-center rounded-[14px] border border-white/35 text-[25px] text-brand-secondary-dark sm:size-[66px] sm:rounded-[20px] sm:text-[34px]"
        aria-hidden="true"
      >
        ✦
      </span>
    </section>
  );
}
