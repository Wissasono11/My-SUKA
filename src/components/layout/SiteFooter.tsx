const SOCIAL_LINKS = [
  {
    name: "Facebook",
    href: "https://www.facebook.com/uinsukajogja",
    icon: "/footer/0ae5f.svg",
  },
  {
    name: "X",
    href: "https://x.com/uinsk",
    icon: "/footer/49a46.svg",
  },
  {
    name: "Instagram",
    href: "https://www.instagram.com/uinsk/",
    icon: "/footer/17a0c.svg",
  },
  {
    name: "YouTube",
    href: "https://www.youtube.com/@uinsunankalijaga",
    icon: "/footer/45b56.svg",
  },
] as const;

const CONTACT_ITEMS = [
  {
    icon: "/footer/736b3.svg",
    iconClass: "size-3 mt-0.5",
    text: "Telpon: +62-274-512474 / +62-274-589621",
  },
  {
    icon: "/footer/e9be2.svg",
    iconClass: "h-3.5 w-3 mt-0.5",
    text: "Fak: +62-274-586117",
  },
  {
    icon: "/footer/2c508.svg",
    iconClass: "size-3 mt-0.5",
    text: "Email: humas@uin-suka.ac.id",
  },
  {
    icon: "/footer/6f1a4.svg",
    iconClass: "h-3.5 w-2.5 mt-0.5",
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
      {/* Latar pola batik bermasker sesuai Figma */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" data-node-id="363:2699" aria-hidden="true">
        <div
          className="absolute inset-x-[-10px] top-0 h-[638px] [mask-image:url('/footer/cfee1.svg')] [mask-position:left_top] [mask-repeat:no-repeat] [mask-size:100%_100%]"
          data-node-id="363:2701"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/footer/6ce42.png" alt="" className="block size-full object-cover" />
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
              <div className="relative h-[27px] w-6 shrink-0" data-node-id="363:2705" aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/footer/29ca1.svg" alt="" width={24} height={27} className="block size-full" />
                <div className="absolute inset-[16.92%_17.4%_18.96%_17.71%]" data-node-id="363:2714">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/footer/5e47e.svg" alt="" className="block size-full" />
                </div>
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
                  className="flex size-[30px] shrink-0 items-center justify-center rounded-full border border-[rgba(191,201,191,0.3)] bg-[#f2f3ff] drop-shadow-[0_1px_1px_rgba(0,0,0,0.05)] transition-transform hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-focus-dark"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.icon} alt="" width={16} height={16} className="block size-4" />
                </a>
              ))}
            </div>
          </div>

          <div className="flex flex-col items-start gap-3 sm:col-span-2 lg:col-span-1" data-node-id="363:2778" data-name="kontak">
            <h2 className="text-xs font-bold leading-normal text-surface" data-node-id="363:2780">
              Kontak
            </h2>
            <div className="flex flex-col gap-2" data-node-id="363:2781">
              {CONTACT_ITEMS.map((item) => (
                <p key={item.text} className="flex items-start gap-3 text-xs font-normal leading-normal text-page">
                  <span className={`shrink-0 ${item.iconClass}`} aria-hidden="true">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.icon} alt="" className="block size-full" />
                  </span>
                  <span>{item.text}</span>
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
