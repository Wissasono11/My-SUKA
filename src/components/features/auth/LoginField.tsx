import type { InputHTMLAttributes, ReactNode, RefObject } from "react";

interface LoginFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id"> {
  id: string;
  label: string;
  hideLabel?: boolean;
  icon: ReactNode;
  error?: string;
  inputRef?: RefObject<HTMLInputElement | null>;
  trailing?: ReactNode;
}

export default function LoginField({
  id,
  label,
  hideLabel = false,
  icon,
  error,
  inputRef,
  trailing,
  className = "",
  ...inputProps
}: LoginFieldProps) {
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-1">
      {!hideLabel && (
        <label htmlFor={id} className="text-sm font-semibold leading-5 text-ink">
          {label}
        </label>
      )}
      <div
        className={`flex items-center gap-2 rounded-[8px] border bg-surface px-4 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-colors focus-within:ring-2 focus-within:ring-focus/30 ${
          error
            ? "border-danger focus-within:border-danger"
            : "border-brand-primary-soft focus-within:border-brand-primary"
        }`}
      >
        {icon}
        <input
          ref={inputRef}
          id={id}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`min-w-0 flex-1 bg-transparent text-base text-ink placeholder:text-status-new focus:outline-none md:text-sm ${className}`}
          {...inputProps}
        />
        {trailing}
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
