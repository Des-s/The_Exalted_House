import Link from "next/link";
import { ReactNode } from "react";

export const btn = {
  primary:
    "inline-flex h-11 items-center justify-center rounded-lg bg-navy px-5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60",
  gold: "inline-flex h-11 items-center justify-center rounded-lg bg-gold px-5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60",
  outline:
    "inline-flex h-11 items-center justify-center rounded-lg border border-navy px-5 text-sm font-semibold text-navy hover:bg-navy hover:text-white disabled:opacity-60",
  ghost:
    "inline-flex h-9 items-center justify-center rounded-lg px-3 text-sm font-medium text-navy hover:bg-navy/5 disabled:opacity-60",
  danger:
    "inline-flex h-9 items-center justify-center rounded-lg px-3 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60",
};

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="border-b border-gray-100 bg-gradient-to-b from-navy/[0.04] to-transparent">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
        <h1 className="font-serif text-3xl font-bold text-navy sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-gray-600">{subtitle}</p>}
        {children}
      </div>
    </div>
  );
}

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-6xl px-4 ${className}`}>{children}</div>;
}

export function SectionTitle({ title, href, linkLabel }: { title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <h2 className="font-serif text-2xl font-bold text-navy">{title}</h2>
      {href && (
        <Link href={href} className="shrink-0 text-sm font-semibold text-gold hover:underline">
          {linkLabel ?? "View all"} &rarr;
        </Link>
      )}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-lg border border-dashed border-gray-300 px-4 py-10 text-center text-gray-500">{children}</p>;
}

export function Alert({ kind = "error", children }: { kind?: "error" | "success" | "info"; children: ReactNode }) {
  const cls = {
    error: "bg-red-50 text-red-700",
    success: "bg-green-50 text-green-800",
    info: "bg-blue-50 text-blue-800",
  }[kind];
  return (
    <p role={kind === "error" ? "alert" : "status"} className={`rounded-lg px-4 py-3 text-sm ${cls}`}>
      {children}
    </p>
  );
}

export function Badge({ children, tone = "gray" }: { children: ReactNode; tone?: "gray" | "green" | "gold" | "blue" | "red" }) {
  const cls = {
    gray: "bg-gray-100 text-gray-700",
    green: "bg-green-100 text-green-800",
    gold: "bg-amber-100 text-amber-800",
    blue: "bg-blue-100 text-blue-800",
    red: "bg-red-100 text-red-700",
  }[tone];
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}>{children}</span>;
}

export function statusTone(status: string): "gray" | "green" | "gold" | "blue" | "red" {
  switch (status) {
    case "PUBLISHED":
    case "SUCCESSFUL":
    case "REGISTERED":
    case "APPROVED":
    case "ACTIVE":
      return "green";
    case "SCHEDULED":
    case "PENDING":
    case "WAITLISTED":
      return "gold";
    case "PRAYED_FOR":
      return "blue";
    case "FAILED":
    case "CANCELLED":
      return "red";
    default:
      return "gray";
  }
}

export function Loading({ label = "Loading..." }: { label?: string }) {
  return <p className="py-16 text-center text-gray-500">{label}</p>;
}

export function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (p: number) => void }) {
  if (totalPages <= 1) return null;
  return (
    <nav className="mt-8 flex items-center justify-center gap-3" aria-label="Pagination">
      <button className={btn.outline} disabled={page <= 0} onClick={() => onChange(page - 1)}>
        Previous
      </button>
      <span className="text-sm text-gray-600">
        Page {page + 1} of {totalPages}
      </span>
      <button className={btn.outline} disabled={page + 1 >= totalPages} onClick={() => onChange(page + 1)}>
        Next
      </button>
    </nav>
  );
}

/** Shown in place of an image when none is set. */
export function ImagePlaceholder({ label, className = "" }: { label?: string; className?: string }) {
  return (
    <div className={`flex items-center justify-center bg-gradient-to-br from-navy to-[#2c4170] text-center ${className}`}>
      <span className="px-3 font-serif text-lg font-bold text-white/90">{label ?? "The Exalted House"}</span>
    </div>
  );
}
