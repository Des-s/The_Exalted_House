"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";
import { PasswordField } from "@/components/TextField";
import { Alert, Loading } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";

function ResetForm() {
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password.length < 8) return setError("Use at least 8 characters");
    if (password !== confirm) return setError("The passwords don't match");
    setBusy(true);
    setError("");
    try {
      await api("/auth/reset-password", { method: "POST", body: { token, password } });
      setDone(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (!token) return <Alert>This reset link is incomplete. Please request a new one.</Alert>;
  if (done) {
    return (
      <div className="space-y-4">
        <Alert kind="success">Your password has been changed. You&apos;ve been signed out on all devices.</Alert>
        <Link href="/login" className="inline-block font-semibold text-navy underline">
          Log in with your new password
        </Link>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <PasswordField label="New password" name="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      <PasswordField label="Confirm new password" name="confirm" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      {error && <Alert>{error}</Alert>}
      <button type="submit" disabled={busy} className="h-12 w-full rounded-lg bg-navy text-base font-semibold text-white disabled:opacity-60">
        {busy ? "Saving..." : "Set new password"}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <main className="mx-auto flex min-h-page w-full max-w-md flex-col justify-center px-5 py-10">
      <h1 className="mb-6 font-serif text-2xl font-bold text-navy">Choose a new password</h1>
      <Suspense fallback={<Loading />}>
        <ResetForm />
      </Suspense>
    </main>
  );
}
