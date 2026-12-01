import ServiceIcon from "@/components/ui/ServiceIcon";
import type { ServiceId } from "@/constants/services";

interface ServiceIllustrationProps {
  id: ServiceId;
  isActive: boolean;
}

export default function ServiceIllustration({ id, isActive }: ServiceIllustrationProps) {
  const monochromeInvert = isActive ? "brightness-0 invert" : "";

  if (id === "sukaketemu") {
    return (
      <div className={`relative h-[58px] w-[81px] drop-shadow-[0_1.7px_2.1px_rgba(0,0,0,0.15)] ${monochromeInvert}`}>
        <div className="absolute inset-[34.62%_40.69%_0_0]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/layanan/733c2.svg" alt="" className="block size-full" />
        </div>
        <div className="absolute inset-[0_0_13.46%_39.31%]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/layanan/e65cd.svg" alt="" className="block size-full" />
        </div>
      </div>
    );
  }

  if (id === "campusfix") {
    return (
      <div className={`relative h-[67px] w-[94px] ${monochromeInvert}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/layanan/6b510.svg" alt="" className="block size-full" />
      </div>
    );
  }

  if (id === "siska") {
    if (!isActive) {
      return (
        <span className="text-brand-primary">
          <ServiceIcon id="siska" size={56} />
        </span>
      );
    }
    return (
      <div className="relative h-[84px] w-[85px] drop-shadow-[0_2px_3px_rgba(0,0,0,0.15)]">
        <div className="absolute inset-[0_21.23%_29.83%_21.23%]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/layanan/1b267.svg" alt="" className="block size-full" />
        </div>
        <div className="absolute inset-[40.69%_54.79%_0_0]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/layanan/aa7bd.svg" alt="" className="block size-full" />
        </div>
        <div className="absolute inset-[40.69%_0_0_54.79%]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/layanan/62c66.svg" alt="" className="block size-full" />
        </div>
      </div>
    );
  }

  if (id === "archive") {
    return (
      <div className={`relative h-[64px] w-[83px] ${monochromeInvert}`}>
        <div className="absolute inset-[19.44%_8.7%_4.17%_8.7%]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/layanan/9ea37.svg" alt="" className="block size-full" />
        </div>
        <div className="absolute inset-[0_38.19%_29.83%_17%]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/layanan/15045.svg" alt="" className="block size-full" />
        </div>
        <div className="absolute inset-[3.47%_13.56%_30.53%_45.45%]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/layanan/89c3e.svg" alt="" className="block size-full" />
        </div>
        <div className="absolute inset-[41.03%_10.85%_4.16%_0]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/layanan/6273c.svg" alt="" className="block size-full" />
        </div>
        <div className="absolute inset-[66.7%_0_0_73.81%]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/layanan/2b655.svg" alt="" className="block size-full" />
        </div>
      </div>
    );
  }

  if (id === "paas") {
    return (
      <div className={`relative h-[56px] w-[72px] ${monochromeInvert}`}>
        <div className="absolute inset-[19.17%_64.21%_6.5%_0]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/layanan/61607.svg" alt="" className="block size-full" />
        </div>
        <div className="absolute inset-[0_21.65%_5.33%_18.2%]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/layanan/a63a2.svg" alt="" className="block size-full" />
        </div>
        <div className="absolute inset-[60.67%_0.15%_0_63.76%]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/layanan/a6e01.svg" alt="" className="block size-full" />
        </div>
      </div>
    );
  }

  return (
    <span className={isActive ? "text-on-primary" : "text-brand-primary"}>
      <ServiceIcon id={id} size={isActive ? 64 : 52} />
    </span>
  );
}
