interface MySukaLogoProps {
  variant?: "badge" | "bare";
  size?: "sm" | "md";
}

export default function MySukaLogo({ variant = "badge", size = "sm" }: MySukaLogoProps) {
  const wrapperClass =
    variant === "bare"
      ? "grid size-[22px] place-items-center [&_svg]:size-[22px]"
      : `inline-grid flex-none place-items-center rounded-full bg-surface shadow-[0_2px_6px_rgba(0,0,0,0.13)] ${
          size === "sm" ? "size-[23px] [&_svg]:size-[19px]" : "size-[27px] [&_svg]:size-[22px]"
        }`;

  return (
    <span className={wrapperClass} aria-hidden="true">
      <svg viewBox="0 0 40 40" fill="none">
        <path
          d="M20 2.8 24.8 7.2 31.3 7.5 32.5 14 37.2 20 32.5 26 31.3 32.5 24.8 32.8 20 37.2 15.2 32.8 8.7 32.5 7.5 26 2.8 20 7.5 14 8.7 7.5 15.2 7.2 20 2.8Z"
          fill="#F4F8E9"
          stroke="#D5B95D"
          strokeWidth="1.5"
        />
        <path
          d="m20 9 3.2 4.1 5.1 1.1-2.6 4.5.4 5.2-5-1.5-5 1.5.4-5.2-2.6-4.5 5.1-1.1L20 9Z"
          fill="#08734B"
        />
        <circle cx="20" cy="19.5" r="3.2" fill="#E6C85B" />
      </svg>
    </span>
  );
}
