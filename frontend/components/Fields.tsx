"use client";

import { ChangeEvent, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes, useRef, useState } from "react";
import { errorMessage, uploadImage } from "@/lib/api";

const inputCls =
  "w-full rounded-lg border bg-white px-4 text-base text-gray-900 focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/30";

function Wrap({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-navy">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

export function TextArea({
  label,
  error,
  hint,
  id,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; error?: string; hint?: string }) {
  const tid = id ?? props.name ?? label;
  return (
    <Wrap id={tid} label={label} error={error} hint={hint}>
      <textarea
        id={tid}
        rows={4}
        aria-invalid={error ? true : undefined}
        className={`${inputCls} py-3 ${error ? "border-red-500" : "border-gray-300"}`}
        {...props}
      />
    </Wrap>
  );
}

export function Select({
  label,
  error,
  hint,
  id,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string; error?: string; hint?: string }) {
  const sid = id ?? props.name ?? label;
  return (
    <Wrap id={sid} label={label} error={error} hint={hint}>
      <select id={sid} className={`${inputCls} h-12 ${error ? "border-red-500" : "border-gray-300"}`} {...props}>
        {children}
      </select>
    </Wrap>
  );
}

export function Checkbox({
  label,
  checked,
  onChange,
  name,
  hint,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  name?: string;
  hint?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 py-1">
      <input
        type="checkbox"
        name={name}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-5 w-5 shrink-0 accent-navy"
      />
      <span>
        <span className="text-sm text-gray-800">{label}</span>
        {hint && <span className="block text-xs text-gray-500">{hint}</span>}
      </span>
    </label>
  );
}

/** Image picker for staff forms: uploads straight away and stores the resulting URL. */
export function ImageInput({
  label,
  value,
  onChange,
  folder,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  folder?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ref = useRef<HTMLInputElement>(null);

  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      onChange(await uploadImage(file, folder));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = "";
    }
  }

  return (
    <div>
      <span className="mb-1 block text-sm font-medium text-navy">{label}</span>
      <div className="flex items-center gap-3">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="h-16 w-16 rounded-lg object-cover" />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-gray-100 text-xs text-gray-400">None</div>
        )}
        <label className="inline-flex h-10 cursor-pointer items-center rounded-lg border border-gray-300 px-4 text-sm font-medium text-navy hover:bg-gray-50">
          {busy ? "Uploading..." : value ? "Replace" : "Upload image"}
          <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={pick} disabled={busy} />
        </label>
        {value && (
          <button type="button" className="text-sm text-red-700" onClick={() => onChange("")}>
            Remove
          </button>
        )}
      </div>
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}
