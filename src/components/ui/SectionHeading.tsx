import type { ReactNode } from "react";

interface SectionHeadingProps {
  id: string;
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  align?: "left" | "center";
}

export default function SectionHeading({
  id,
  eyebrow,
  title,
  description,
  action,
  align = "left",
}: SectionHeadingProps) {
  if (align === "center") {
    return (
      <div className="relative z-[1] mx-auto flex max-w-[647px] flex-col items-center gap-1.5 text-center" data-node-id="164:155">
        <p className="text-[14px] font-semibold leading-normal text-brand-primary" data-node-id="162:1523">
          {eyebrow}
        </p>
        <h2
          id={id}
          className="text-[26px] font-bold leading-tight tracking-normal text-ink sm:text-[32px]"
          data-node-id="162:1524"
        >
          {title}
        </h2>
        {description && (
          <p className="text-[14px] font-normal leading-normal text-ink-muted" data-node-id="162:1525">
            {description}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="mb-[22px] flex flex-col items-start justify-between gap-2.5 sm:flex-row sm:items-end sm:gap-5">
      <div>
        <p className="text-[10px] font-extrabold tracking-[0.12em] text-brand-primary">{eyebrow}</p>
        <h2
          id={id}
          className="mt-1.5 text-[clamp(22px,2.4vw,28px)] font-extrabold leading-[1.25] tracking-[-0.55px] text-ink"
        >
          {title}
        </h2>
        {description && (
          <p className="mt-[7px] text-[13px] leading-[1.55] text-ink-muted">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}
