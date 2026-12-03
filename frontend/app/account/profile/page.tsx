"use client";

import { FormEvent, useEffect, useState } from "react";
import { Select } from "@/components/Fields";
import TextField, { PasswordField } from "@/components/TextField";
import { Alert, btn, Loading } from "@/components/ui";
import { api, ApiError, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";

type Profile = {
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  profileImage: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  address: string | null;
  joinedAt: string;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
};

export default function ProfilePage() {
  const { refreshUser } = useAuth();
  const [p, setP] = useState<Profile | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const [pwMsg, setPwMsg] = useState<{ kind: "error" | "success"; text: string } | null>(null);

  useEffect(() => {
    api<Profile>("/me/profile", { auth: true }).then(setP).catch((e) => setMsg({ kind: "error", text: errorMessage(e) }));
  }, []);

  if (!p) return msg ? <Alert>{msg.text}</Alert> : <Loading />;
  const set = (k: keyof Profile) => (e: { target: { value: string } }) => setP({ ...p, [k]: e.target.value });

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    setErrors({});
    try {
      setP(await api<Profile>("/me/profile", { method: "PUT", auth: true, body: { ...p, dateOfBirth: p!.dateOfBirth || null } }));
      await refreshUser();
      setMsg({ kind: "success", text: "Profile saved." });
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) setErrors(err.fieldErrors);
      setMsg({ kind: "error", text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  async function changePassword(e: FormEvent) {
    e.preventDefault();
    if (pw.newPassword.length < 8) return setPwMsg({ kind: "error", text: "Use at least 8 characters" });
    try {
      await api("/me/password", { method: "PUT", auth: true, body: pw });
      setPw({ currentPassword: "", newPassword: "" });
      setPwMsg({ kind: "success", text: "Password changed." });
    } catch (err) {
      setPwMsg({ kind: "error", text: errorMessage(err) });
    }
  }

  return (
    <div className="grid max-w-3xl gap-12">
      <form onSubmit={save} className="space-y-4" noValidate>
        <h2 className="font-serif text-xl font-bold text-navy">Your details</h2>
        <p className="text-sm text-gray-600">
          {p.email} &middot; member since {new Date(p.joinedAt).getFullYear()}
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="First name" name="firstName" value={p.firstName} onChange={set("firstName")} error={errors.firstName} />
          <TextField label="Last name" name="lastName" value={p.lastName} onChange={set("lastName")} error={errors.lastName} />
          <TextField label="Phone" name="phone" type="tel" value={p.phone ?? ""} onChange={set("phone")} error={errors.phone} />
          <TextField label="Date of birth" name="dateOfBirth" type="date" value={p.dateOfBirth ?? ""} onChange={set("dateOfBirth")} error={errors.dateOfBirth} />
          <Select label="Gender" name="gender" value={p.gender ?? ""} onChange={set("gender")}>
            <option value="">Prefer not to say</option>
            <option>Female</option>
            <option>Male</option>
          </Select>
          <TextField label="Address" name="address" value={p.address ?? ""} onChange={set("address")} />
          <TextField label="Emergency contact name" name="emergencyContactName" value={p.emergencyContactName ?? ""} onChange={set("emergencyContactName")} />
          <TextField label="Emergency contact phone" name="emergencyContactPhone" type="tel" value={p.emergencyContactPhone ?? ""} onChange={set("emergencyContactPhone")} />
        </div>
        {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
        <button type="submit" className={btn.primary} disabled={busy}>
          {busy ? "Saving..." : "Save profile"}
        </button>
      </form>

      <form onSubmit={changePassword} className="space-y-4 border-t border-gray-200 pt-8" noValidate>
        <h2 className="font-serif text-xl font-bold text-navy">Change password</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <PasswordField label="Current password" name="currentPassword" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
          <PasswordField label="New password" name="newPassword" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
        </div>
        {pwMsg && <Alert kind={pwMsg.kind}>{pwMsg.text}</Alert>}
        <button type="submit" className={btn.outline}>
          Change password
        </button>
      </form>
    </div>
  );
}
