"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import TextField from "@/components/TextField";
import { Alert } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/auth/forgot-password", { method: "POST", body: { email } });
      setSent(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-page w-full max-w-md flex-col justify-center px-5 py-10">
      <h1 className="font-serif text-2xl font-bold text-navy">Forgot your password?</h1>
      <p className="mt-1 text-gray-600">Enter your email and we&apos;ll send you a link to choose a new one.</p>
      {sent ? (
        <div className="mt-8">
          <Alert kind="success">If an account exists for {email}, a reset link is on its way. The link works for one hour.</Alert>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
          <TextField label="Email" name="email" type="email" autoComplete="email" inputMode="email" autoCapitalize="none" required value={email} onChange={(e) => setEmail(e.target.value)} />
          {error && <Alert>{error}</Alert>}
          <button type="submit" disabled={busy} className="h-12 w-full rounded-lg bg-navy text-base font-semibold text-white disabled:opacity-60">
            {busy ? "Sending..." : "Send reset link"}
          </button>
        </form>
      )}
      <p className="mt-6 text-center text-sm text-gray-600">
        <Link href="/login" className="font-semibold text-navy underline">
          Back to log in
        </Link>
      </p>
    </main>
  );
}
