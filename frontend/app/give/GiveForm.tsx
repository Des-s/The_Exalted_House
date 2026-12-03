"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { Checkbox } from "@/components/Fields";
import TextField from "@/components/TextField";
import { Alert, btn, Loading } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { GivingCategory } from "@/lib/types";

const METHODS = [
  { value: "MOBILE_MONEY", label: "Mobile money", hint: "MTN MoMo, Telecel Cash, AirtelTigo Money" },
  { value: "CARD", label: "Debit / credit card", hint: "Visa, Mastercard" },
  { value: "BANK_TRANSFER", label: "Bank transfer", hint: "Pay from your bank account" },
];
const PRESETS = [20, 50, 100, 200, 500];

export default function GiveForm() {
  const { user } = useAuth();
  const [config, setConfig] = useState<{ enabled: boolean; categories: GivingCategory[] } | null>(null);
  const [category, setCategory] = useState("TITHE");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("MOBILE_MONEY");
  const [recurring, setRecurring] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ enabled: boolean; categories: GivingCategory[] }>("/giving/categories")
      .then(setConfig)
      .catch((e) => setError(errorMessage(e)));
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const value = Number(amount);
    if (!value || value < 1) {
      setError("Enter an amount of at least GHS 1.00");
      return;
    }
    if (!user && !email) {
      setError("Enter your email so we can send your receipt");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await api<{ authorizationUrl: string }>("/giving/initiate", {
        method: "POST",
        auth: !!user,
        body: { category, amount: Math.round(value * 100) / 100, method: recurring ? "CARD" : method, recurring, email, name },
      });
      window.location.href = res.authorizationUrl; // the provider's secure checkout page
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  if (!config) return error ? <Alert>{error}</Alert> : <Loading />;
  if (!config.enabled) {
    return <Alert kind="info">Online giving is being set up. Until then, please give in person during service. Thank you!</Alert>;
  }

  const option = (active: boolean) =>
    `rounded-lg border p-3 text-left ${active ? "border-navy bg-navy/5 ring-2 ring-navy/30" : "border-gray-300 hover:border-navy"}`;

  return (
    <form onSubmit={submit} className="space-y-8" noValidate>
      <fieldset>
        <legend className="mb-3 font-semibold text-navy">1. What are you giving towards?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {config.categories.map((c) => (
            <button type="button" key={c.value} onClick={() => setCategory(c.value)} className={option(category === c.value)} aria-pressed={category === c.value}>
              <span className="font-medium text-gray-900">{c.label}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-3 font-semibold text-navy">2. Amount (GHS)</legend>
        <div className="mb-3 flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button type="button" key={p} onClick={() => setAmount(String(p))} className={`h-10 rounded-full px-4 text-sm font-semibold ${amount === String(p) ? "bg-navy text-white" : "bg-gray-100 text-gray-800"}`}>
              {p}
            </button>
          ))}
        </div>
        <TextField label="Amount" name="amount" type="number" inputMode="decimal" min={1} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
      </fieldset>

      <fieldset>
        <legend className="mb-3 font-semibold text-navy">3. How would you like to pay?</legend>
        {user && (
          <Checkbox
            label="Make this a monthly gift"
            hint="Charged automatically to your card each month. You can cancel any time from your account."
            checked={recurring}
            onChange={setRecurring}
          />
        )}
        {!recurring && (
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {METHODS.map((m) => (
              <button type="button" key={m.value} onClick={() => setMethod(m.value)} className={option(method === m.value)} aria-pressed={method === m.value}>
                <span className="block font-medium text-gray-900">{m.label}</span>
                <span className="block text-xs text-gray-500">{m.hint}</span>
              </button>
            ))}
          </div>
        )}
      </fieldset>

      {!user && (
        <fieldset className="space-y-4">
          <legend className="mb-1 font-semibold text-navy">4. Your details</legend>
          <p className="text-sm text-gray-600">
            Giving as a guest.{" "}
            <Link href="/login?next=/give" className="underline">
              Log in
            </Link>{" "}
            to keep a giving history and set up monthly gifts.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Name (optional)" name="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            <TextField label="Email for your receipt" name="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
        </fieldset>
      )}

      {error && <Alert>{error}</Alert>}
      <button type="submit" className={`${btn.gold} h-12 w-full text-base sm:w-auto`} disabled={busy}>
        {busy ? "Opening secure checkout..." : `Give ${amount ? `GHS ${Number(amount).toFixed(2)}` : ""}${recurring ? " monthly" : ""}`}
      </button>
    </form>
  );
}
