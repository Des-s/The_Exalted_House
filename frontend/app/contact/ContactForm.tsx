"use client";

import { FormEvent, useState } from "react";
import { TextArea } from "@/components/Fields";
import TextField from "@/components/TextField";
import { Alert, btn } from "@/components/ui";
import { api, ApiError, errorMessage } from "@/lib/api";

const EMPTY = { name: "", email: "", phone: "", subject: "", message: "" };

export default function ContactForm() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof EMPTY) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setErrors({});
    try {
      await api("/contact", { method: "POST", body: form });
      setSent(true);
      setForm(EMPTY);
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
        <Alert kind="success">Thank you. Your message has been sent and we&apos;ll be in touch soon.</Alert>
        <button className={btn.outline} onClick={() => setSent(false)}>
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Your name" name="name" autoComplete="name" required value={form.name} onChange={set("name")} error={errors.name} />
        <TextField label="Email" name="email" type="email" autoComplete="email" required value={form.email} onChange={set("email")} error={errors.email} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Phone (optional)" name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={set("phone")} />
        <TextField label="Subject (optional)" name="subject" value={form.subject} onChange={set("subject")} />
      </div>
      <TextArea label="Message" name="message" rows={6} required value={form.message} onChange={set("message")} error={errors.message} />
      {error && <Alert>{error}</Alert>}
      <button type="submit" className={btn.primary} disabled={busy}>
        {busy ? "Sending..." : "Send message"}
      </button>
    </form>
  );
}
