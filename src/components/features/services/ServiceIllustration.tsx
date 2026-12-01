import ServiceIcon from "@/components/ui/ServiceIcon";
import type { ServiceId } from "@/constants/services";

interface ServiceIllustrationProps {
  id: ServiceId;
  isActive: boolean;
}

const SERVICE_SVG_MAP: Partial<
  Record<
    ServiceId,
    { src: string; width: number; height: number; className: string; invertOnActive: boolean }
  >
> = {
  sukaketemu: {
    src: "/assets/svg/sukaketemu.svg",
    width: 138,
    height: 70,
    className: "h-[68px] w-auto max-w-full",
    invertOnActive: true,
  },
  campusfix: {
    src: "/assets/svg/campusfix.svg",
    width: 158,
    height: 78,
    className: "h-[74px] w-auto max-w-full",
    invertOnActive: true,
  },
  siska: {
    src: "/assets/svg/siska.svg",
    width: 192,
    height: 100,
    className: "h-[92px] w-auto max-w-full",
    invertOnActive: false,
  },
  archive: {
    src: "/assets/svg/archieve.svg",
    width: 84,
    height: 65,
    className: "h-[65px] w-auto max-w-full",
    invertOnActive: true,
  },
  paas: {
    src: "/assets/svg/paas.svg",
    width: 138,
    height: 60,
    className: "h-[60px] w-auto max-w-full",
    invertOnActive: true,
  },
};

export default function ServiceIllustration({ id, isActive }: ServiceIllustrationProps) {
  const asset = SERVICE_SVG_MAP[id];

  if (asset) {
    const filterClass = asset.invertOnActive
      ? isActive
        ? "brightness-0 invert"
        : ""
      : isActive
        ? ""
        : "drop-shadow-[0_1px_2px_rgba(15,74,44,0.28)]";

    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={asset.src}
        alt=""
        width={asset.width}
        height={asset.height}
        className={`block object-contain transition-[filter] duration-[400ms] ease-in-out ${asset.className} ${filterClass}`}
      />
    );
  }

  return (
    <span className={isActive ? "text-on-primary" : "text-brand-primary"}>
      <ServiceIcon id={id} size={isActive ? 64 : 52} />
    </span>
  );
}
