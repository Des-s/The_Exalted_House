"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import TextField, { PasswordField } from "@/components/TextField";
import { ApiError, errorMessage } from "@/lib/api";
import { safeNext, useAuth } from "@/lib/auth";

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    if (form.password.length < 8) {
      setFieldErrors({ password: "Use at least 8 characters" });
      return;
    }
    setSubmitting(true);
    try {
      await register({ ...form, phone: form.phone.trim() || undefined });
      router.replace(safeNext(new URLSearchParams(window.location.search).get("next")));
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) setFieldErrors(err.fieldErrors);
      else if (err instanceof ApiError && err.status === 409) setFieldErrors({ email: err.message });
      else setError(errorMessage(err));
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-page w-full max-w-md flex-col justify-center px-5 py-10">
      <h1 className="font-serif text-2xl font-bold text-navy">Join The Exalted House</h1>
      <p className="mt-1 text-gray-600">Create your member account.</p>

      <form onSubmit={onSubmit} className="mt-8 space-y-4" noValidate>
        <TextField
          label="First name"
          name="firstName"
          autoComplete="given-name"
          required
          value={form.firstName}
          onChange={set("firstName")}
          error={fieldErrors.firstName}
        />
        <TextField
          label="Last name"
          name="lastName"
          autoComplete="family-name"
          required
          value={form.lastName}
          onChange={set("lastName")}
          error={fieldErrors.lastName}
        />
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          required
          value={form.email}
          onChange={set("email")}
          error={fieldErrors.email}
        />
        <TextField
          label="Phone (optional)"
          name="phone"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          value={form.phone}
          onChange={set("phone")}
          error={fieldErrors.phone}
        />
        <PasswordField
          label="Password"
          name="password"
          autoComplete="new-password"
          required
          value={form.password}
          onChange={set("password")}
          error={fieldErrors.password}
        />
        <p className="-mt-2 text-xs text-gray-500">At least 8 characters.</p>

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="h-12 w-full rounded-lg bg-navy text-base font-semibold text-white disabled:opacity-60"
        >
          {submitting ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-gray-600">
        Already a member?{" "}
        <Link href="/login" className="font-semibold text-navy underline">
          Log in
        </Link>
      </p>
    </main>
  );
}