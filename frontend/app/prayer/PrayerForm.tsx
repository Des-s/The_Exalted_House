"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { Checkbox, TextArea } from "@/components/Fields";
import TextField from "@/components/TextField";
import { Alert, btn } from "@/components/ui";
import { api, ApiError, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";

export default function PrayerForm() {
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [description, setDescription] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [shareOnWall, setShareOnWall] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!description.trim()) {
      setErrors({ description: "Please tell us what we can pray about" });
      return;
    }
    setBusy(true);
    setError("");
    setErrors({});
    try {
      await api("/prayer-requests", {
        method: "POST",
        auth: !!user,
        body: { name: anonymous ? null : name, email: anonymous ? null : email || null, description, anonymous, shareOnWall },
      });
      setSent(true);
      setDescription("");
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) setErrors(err.fieldErrors);
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="space-y-4">
        <Alert kind="success">Thank you for sharing. Our leadership will be praying for you.</Alert>
        {user ? (
          <p className="text-sm text-gray-600">
            You can follow your request in <Link href="/account/prayers" className="underline">your account</Link>.
          </p>
        ) : null}
        <button className={btn.outline} onClick={() => setSent(false)}>
          Submit another request
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Checkbox
        label="Keep me anonymous"
        hint="Your name and contact details won't be stored with this request."
        checked={anonymous}
        onChange={setAnonymous}
      />
      {!anonymous && !user && (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Your name (optional)" name="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          <TextField label="Email (optional)" name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
        </div>
      )}
      <TextArea
        label="Your prayer request"
        name="description"
        rows={6}
        maxLength={2000}
        required
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        error={errors.description}
        hint={`${description.length}/2000`}
      />
      <Checkbox
        label="Share on the prayer wall"
        hint="After review, your request (with your first name, or 'Anonymous') may appear publicly so others can pray too."
        checked={shareOnWall}
        onChange={setShareOnWall}
      />
      {error && <Alert>{error}</Alert>}
      <button type="submit" className={btn.primary} disabled={busy}>
        {busy ? "Sending..." : "Submit prayer request"}
      </button>
    </form>
  );
}
