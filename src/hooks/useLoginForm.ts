import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";

export type LoginField = "identifier" | "password";
export type FieldErrors = Partial<Record<LoginField, string>>;

const VALIDATORS: Record<LoginField, (value: string) => string | undefined> = {
  identifier: (v) => (v.trim() ? undefined : "Masukkan email atau NIM Anda."),
  password: (v) => (v ? undefined : "Masukkan kata sandi Anda."),
};

/** Mengelola state, validasi inline, dan fokus error form login. */
export function useLoginForm(returnTo = "/dashboard") {
  const router = useRouter();
  const identifierRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const [values, setValues] = useState<Record<LoginField, string>>({ identifier: "", password: "" });
  const [dirty, setDirty] = useState<Record<LoginField, boolean>>({ identifier: false, password: false });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

  function handleChange(field: LoginField, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
    setDirty((prev) => ({ ...prev, [field]: true }));
    if (errors[field] && !VALIDATORS[field](value)) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  function handleBlur(field: LoginField) {
    if (!dirty[field]) return;
    setErrors((prev) => ({ ...prev, [field]: VALIDATORS[field](values[field]) }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: FieldErrors = {
      identifier: VALIDATORS.identifier(values.identifier),
      password: VALIDATORS.password(values.password),
    };
    setErrors(nextErrors);

    if (nextErrors.identifier) {
      identifierRef.current?.focus();
      return;
    }
    if (nextErrors.password) {
      passwordRef.current?.focus();
      return;
    }

    // Akses sementara ke dashboard di mode development untuk debugging UI sebelum endpoint auth terhubung.
    if (process.env.NODE_ENV !== "production") {
      router.push(returnTo);
    }
  }

  return {
    identifierRef,
    passwordRef,
    values,
    errors,
    rememberMe,
    setRememberMe,
    showPassword,
    toggleShowPassword: () => setShowPassword((prev) => !prev),
    forgotOpen,
    toggleForgotOpen: () => setForgotOpen((prev) => !prev),
    handleChange,
    handleBlur,
    handleSubmit,
  };
}
