import sukaketemuSvg from "@/assets/svg/sukaketemu.svg";
import sukaketemuActiveSvg from "@/assets/svg/sukaketemu-active.svg";
import campusfixSvg from "@/assets/svg/campusfix.svg";
import campusfixActiveSvg from "@/assets/svg/campusfix-active.svg";
import siskaSvg from "@/assets/svg/siska.svg";
import siskaActiveSvg from "@/assets/svg/siska-active.svg";
import archiveSvg from "@/assets/svg/archieve.svg";
import archiveActiveSvg from "@/assets/svg/archieve-active.svg";
import paasSvg from "@/assets/svg/paas.svg";
import paasActiveSvg from "@/assets/svg/paas-active.svg";
import ServiceIcon from "@/components/ui/ServiceIcon";
import type { ServiceId } from "@/constants/services";

interface ServiceIllustrationProps {
  id: ServiceId;
  isActive: boolean;
}

interface SvgSpec {
  src: string;
  width: number;
  height: number;
}

const SERVICE_SVG_MAP: Partial<Record<ServiceId, { inactive: SvgSpec; active: SvgSpec }>> = {
  sukaketemu: {
    inactive: { src: sukaketemuSvg.src, width: 138, height: 70 },
    active: { src: sukaketemuActiveSvg.src, width: 192, height: 100 },
  },
  campusfix: {
    inactive: { src: campusfixSvg.src, width: 158, height: 78 },
    active: { src: campusfixActiveSvg.src, width: 192, height: 107 },
  },
  siska: {
    inactive: { src: siskaSvg.src, width: 158, height: 79 },
    active: { src: siskaActiveSvg.src, width: 192, height: 100 },
  },
  archive: {
    inactive: { src: archiveSvg.src, width: 84, height: 65 },
    active: { src: archiveActiveSvg.src, width: 192, height: 100 },
  },
  paas: {
    inactive: { src: paasSvg.src, width: 138, height: 60 },
    active: { src: paasActiveSvg.src, width: 138, height: 60 },
  },
};

export default function ServiceIllustration({ id, isActive }: ServiceIllustrationProps) {
  const asset = SERVICE_SVG_MAP[id];

  if (asset) {
    return (
      <div className="relative size-full">
        {[
          { spec: asset.inactive, visible: !isActive },
          { spec: asset.active, visible: isActive },
        ].map(({ spec, visible }) => (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            key={spec.src}
            src={spec.src}
            alt=""
            width={spec.width}
            height={spec.height}
            className={`pointer-events-none absolute inset-0 m-auto h-auto max-h-full w-auto max-w-full object-contain transition-opacity duration-[400ms] ease-in-out ${
              visible ? "opacity-100" : "opacity-0"
            }`}
          />
        ))}
      </div>
    );
  }

  return (
    <span className={isActive ? "text-on-primary" : "text-brand-primary"}>
      <ServiceIcon id={id} size={isActive ? 64 : 52} />
    </span>
  );
}
