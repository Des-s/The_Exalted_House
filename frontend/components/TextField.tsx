"use client";

import { InputHTMLAttributes, ReactNode, useState } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  trailing?: ReactNode;
};

export default function TextField({ label, error, trailing, id, ...props }: Props) {
  const inputId = id ?? props.name;
  return (
    <div>
      <label htmlFor={inputId} className="mb-1 block text-sm font-medium text-navy">
        {label}
      </label>
      <div className="relative">
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className={`h-12 w-full rounded-lg border bg-white px-4 text-base text-gray-900 focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/30 ${
            error ? "border-red-500" : "border-gray-300"
          } ${trailing ? "pr-20" : ""}`}
          {...props}
        />
        {trailing && <div className="absolute inset-y-0 right-0 flex items-center">{trailing}</div>}
      </div>
      {error && (
        <p id={`${inputId}-error`} className="mt-1 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

export function PasswordField(props: Omit<Props, "type" | "trailing">) {
  const [show, setShow] = useState(false);
  return (
    <TextField
      {...props}
      type={show ? "text" : "password"}
      trailing={
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "Hide password" : "Show password"}
          className="h-12 px-4 text-sm font-medium text-navy"
        >
          {show ? "Hide" : "Show"}
        </button>
      }
    />
  );
}