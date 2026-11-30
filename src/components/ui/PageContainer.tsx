import type { ReactNode } from "react";

interface PageContainerProps {
  children: ReactNode;
  narrow?: boolean;
  className?: string;
}

export default function PageContainer({
  children,
  narrow = false,
  className = "",
}: PageContainerProps) {
  const widthClass = narrow
    ? "w-[min(100%-2*clamp(20px,4vw,48px),720px)]"
    : "w-[min(100%-2*clamp(20px,4vw,48px),1200px)]";

  return <div className={`mx-auto ${widthClass} ${className}`.trim()}>{children}</div>;
}
