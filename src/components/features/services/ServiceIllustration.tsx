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
    inactive: { src: "/assets/svg/sukaketemu.svg", width: 138, height: 70 },
    active: { src: "/assets/svg/sukaketemu-active.svg", width: 192, height: 100 },
  },
  campusfix: {
    inactive: { src: "/assets/svg/campusfix.svg", width: 158, height: 78 },
    active: { src: "/assets/svg/campusfix-active.svg", width: 192, height: 107 },
  },
  siska: {
    inactive: { src: "/assets/svg/siska.svg", width: 158, height: 79 },
    active: { src: "/assets/svg/siska-active.svg", width: 192, height: 100 },
  },
  archive: {
    inactive: { src: "/assets/svg/archieve.svg", width: 84, height: 65 },
    active: { src: "/assets/svg/archieve-active.svg", width: 192, height: 100 },
  },
  paas: {
    inactive: { src: "/assets/svg/paas.svg", width: 138, height: 60 },
    active: { src: "/assets/svg/paas-active.svg", width: 138, height: 60 },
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
