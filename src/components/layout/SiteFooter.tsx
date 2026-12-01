import { Mail, MapPin, Phone, Printer } from "lucide-react";

const SOCIAL_LINKS = [
  {
    name: "Facebook",
    href: "https://www.facebook.com/uinsukajogja",
    path: "M16 8.049C16 3.631 12.418.049 8 .049S0 3.63 0 8.049c0 3.993 2.925 7.302 6.75 7.902v-5.59H4.719V8.048H6.75V6.287c0-2.005 1.195-3.113 3.022-3.113.875 0 1.79.157 1.79.157v1.968h-1.009c-.994 0-1.304.617-1.304 1.25v1.5h2.219l-.355 2.313H9.249v5.59C13.075 15.351 16 12.041 16 8.049Z",
  },
  {
    name: "X",
    href: "https://x.com/uinsk",
    path: "M12.163 1.5h2.205L9.55 7.007 15.218 14.5H10.78l-3.476-4.545L3.327 14.5H1.12l5.153-5.89L.836 1.5h4.55l3.143 4.154L12.163 1.5Zm-.774 11.68h1.222L4.723 2.75H3.41l7.978 10.43Z",
  },
  {
    name: "Instagram",
    href: "https://www.instagram.com/uinsk/",
    path: "M8 1.442c2.136 0 2.389.008 3.233.047 2.168.098 3.18 1.127 3.28 3.279.038.843.046 1.097.046 3.233s-.008 2.389-.046 3.232c-.1 2.15-1.11 3.181-3.28 3.28-.844.038-1.096.046-3.233.046-2.136 0-2.39-.008-3.233-.046-2.173-.1-3.18-1.133-3.28-3.28-.038-.843-.046-1.096-.046-3.233s.009-2.388.047-3.232c.1-2.152 1.11-3.181 3.28-3.28.844-.038 1.096-.046 3.232-.046ZM8 0C5.827 0 5.555.01 4.702.048 1.797.181.182 1.793.049 4.701.009 5.555 0 5.827 0 8s.01 2.445.048 3.299c.133 2.905 1.745 4.52 4.653 4.653.854.039 1.126.048 3.299.048s2.445-.01 3.299-.048c2.902-.133 4.521-1.745 4.652-4.653.04-.854.049-1.126.049-3.299s-.01-2.445-.048-3.298C15.821 1.799 14.207.182 11.299.049 10.445.009 10.173 0 8 0Zm0 3.892a4.108 4.108 0 1 0 0 8.217 4.108 4.108 0 0 0 0-8.217Zm0 6.775a2.667 2.667 0 1 1 0-5.334 2.667 2.667 0 0 1 0 5.334ZM12.27 2.77a.96.96 0 1 0 0 1.92.96.96 0 0 0 0-1.92Z",
  },
  {
    name: "YouTube",
    href: "https://www.youtube.com/@uinsunankalijaga",
    path: "M15.665 4.124a1.999 1.999 0 0 0-1.414-1.424C13.003 2.363 8 2.363 8 2.363s-5.003 0-6.251.337A1.999 1.999 0 0 0 .335 4.124C0 5.38 0 8 0 8s0 2.62.335 3.876a2 2 0 0 0 1.414 1.424c1.248.337 6.251.337 6.251.337s5.003 0 6.251-.337a2 2 0 0 0 1.415-1.424C16 10.62 16 8 16 8s0-2.62-.335-3.876Zm-9.302 6.255V5.62L10.545 8l-4.182 2.379Z",
  },
] as const;

const CONTACT_ITEMS = [
  {
    Icon: Phone,
    text: "Telpon: +62-274-512474 / +62-274-589621",
  },
  {
    Icon: Printer,
    text: "Fak: +62-274-586117",
  },
  {
    Icon: Mail,
    text: "Email: humas@uin-suka.ac.id",
  },
  {
    Icon: MapPin,
    text: "Address: Jl. Laksda Adisucipto, Papringan, Caturtunggal, Kec. Depok, Kabupaten Sleman, Daerah Istimewa Yogyakarta 55281",
  },
] as const;

export default function SiteFooter() {
  return (
    <footer
      className="relative z-10 isolate overflow-hidden bg-[linear-gradient(111.26deg,var(--ms-color-primary-dark)_21.72%,#1a6d42_47.04%,var(--ms-color-primary-dark)_107.58%)] text-xs text-page"
      data-node-id="363:2698"
      data-name="Footer"
    >
      {/* Latar pola batik bermasker */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" data-node-id="363:2699" aria-hidden="true">
        <div
          className="absolute inset-x-[-10px] top-0 h-[638px] [mask-image:linear-gradient(to_top,rgba(255,255,255,0.15)_0%,transparent_90%)]"
          data-node-id="363:2701"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/images/6ce42.png" alt="" className="block size-full object-cover" />
        </div>
      </div>

      <div className="mx-auto max-w-[1150px] px-6 pt-12 pb-8 md:px-8 md:pt-[69px] md:pb-10">
        <div
          className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-[285px_246px_310px] lg:justify-between"
          data-node-id="363:2702"
          data-name="Isi footer"
        >
          <div className="flex flex-col items-start gap-[15px]" data-node-id="363:2703" data-name="MySuka App">
            <div className="flex items-center gap-2" data-node-id="363:2704">
              <div className="relative size-[30px] shrink-0" data-node-id="363:2705" aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/assets/svg/mysuka.svg"
                  alt=""
                  width={39}
                  height={39}
                  className="pointer-events-none absolute -top-[0.5px] -left-[4.5px] block size-[39px] max-w-none"
                />
              </div>
              <span className="text-[14px] font-bold leading-normal text-surface" data-node-id="363:2758">
                MySuka
              </span>
            </div>
            <p className="max-w-[290px] text-xs font-normal leading-normal text-brand-primary-soft" data-node-id="363:2759">
              Portal ekosistem layanan terpadu civitas akademika Universitas Islam Negeri Sunan Kalijaga Yogyakarta.
            </p>
          </div>

          <div className="flex flex-col items-start gap-3" data-node-id="363:2760" data-name="sosial media">
            <h2 className="text-xs font-bold leading-normal text-surface" data-node-id="363:2762">
              Sosial Media
            </h2>
            <p className="text-xs font-normal leading-normal text-page" data-node-id="363:2764">
              Ikuti kabar teranyar dan pengumuman resmi civitas:
            </p>
            <div className="flex items-center gap-2 pt-1" aria-label="Sosial media" data-node-id="363:2765">
              {SOCIAL_LINKS.map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  aria-label={item.name}
                  className="flex size-[30px] shrink-0 items-center justify-center rounded-full border border-[rgba(191,201,191,0.3)] bg-[#f2f3ff] text-brand-primary drop-shadow-[0_1px_1px_rgba(0,0,0,0.05)] transition-transform hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-focus-dark"
                >
                  <svg viewBox="0 0 16 16" className="block size-4" fill="currentColor" aria-hidden="true">
                    <path d={item.path} />
                  </svg>
                </a>
              ))}
            </div>
          </div>

          <div className="flex flex-col items-start gap-3 sm:col-span-2 lg:col-span-1" data-node-id="363:2778" data-name="kontak">
            <h2 className="text-xs font-bold leading-normal text-surface" data-node-id="363:2780">
              Kontak
            </h2>
            <div className="flex flex-col gap-2" data-node-id="363:2781">
              {CONTACT_ITEMS.map(({ Icon, text }) => (
                <p key={text} className="flex items-start gap-3 text-xs font-normal leading-normal text-page">
                  <Icon className="mt-0.5 size-3.5 shrink-0 text-brand-primary-soft" strokeWidth={2} aria-hidden="true" />
                  <span>{text}</span>
                </p>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center gap-6 md:mt-[51px]" data-node-id="363:2799" data-name="copyright">
          <div className="h-[0.5px] w-full bg-surface/80" data-node-id="363:2800" data-name="Pemisah footer" />
          <p className="text-center text-[11px] font-normal leading-normal text-brand-primary-soft" data-node-id="363:2801">
            Copyright © 2026 <span className="font-semibold">PTIPD - UIN Sunan Kalijaga</span> All Rights Reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
