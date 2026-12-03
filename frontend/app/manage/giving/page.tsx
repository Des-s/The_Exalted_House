"use client";

import { useEffect, useState } from "react";
import { Alert, Loading } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { formatMoney } from "@/lib/format";

type Row = { total: number; count: number };
type Report = {
  from: string;
  to: string;
  currency: string;
  totals: { total: number; count: number; givers: number };
  byCategory: (Row & { category: string; label: string })[];
  byMethod: (Row & { method: string })[];
  byMonth: (Row & { month: string })[];
  activeRecurring: number;
};

const METHOD_LABEL: Record<string, string> = { MOBILE_MONEY: "Mobile money", CARD: "Card", BANK_TRANSFER: "Bank transfer" };

function today() {
  return new Date().toISOString().slice(0, 10);
}

function Bars({ rows, currency, max }: { rows: { key: string; label: string; total: number; count: number }[]; currency: string; max: number }) {
  if (rows.length === 0) return <p className="text-sm text-gray-500">No gifts in this period.</p>;
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.key}>
          <div className="flex justify-between gap-2 text-sm">
            <span className="text-gray-700">{r.label}</span>
            <span className="font-semibold text-navy tabular-nums">
              {formatMoney(r.total, currency)} <span className="font-normal text-gray-400">({r.count})</span>
            </span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-gray-100">
            <div className="h-2 rounded-full bg-gold" style={{ width: `${max > 0 ? Math.max(2, (Number(r.total) / max) * 100) : 0}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function ManageGivingPage() {
  const [from, setFrom] = useState(`${new Date().getFullYear()}-01-01`);
  const [to, setTo] = useState(today());
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!from || !to) return;
    setError("");
    api<Report>(`/admin/giving/reports?from=${from}&to=${to}`, { auth: true })
      .then(setReport)
      .catch((e) => setError(errorMessage(e)));
  }, [from, to]);

  const cur = report?.currency ?? "GHS";
  const maxOf = (rows: Row[]) => Math.max(0, ...rows.map((r) => Number(r.total)));

  return (
    <div className="space-y-6">
      <p className="text-sm text-gray-600">
        Totals of confirmed gifts only. Individual donors are not listed here, by design; members see their own history and receipts in their
        account.
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm">
          <span className="mb-1 block font-medium text-gray-700">From</span>
          <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className="h-10 rounded-lg border border-gray-300 px-3" />
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium text-gray-700">To</span>
          <input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className="h-10 rounded-lg border border-gray-300 px-3" />
        </label>
      </div>
      {error && <Alert>{error}</Alert>}
      {!report ? (
        !error && <Loading />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Total received", value: formatMoney(report.totals.total, cur) },
              { label: "Gifts", value: String(report.totals.count) },
              { label: "Members who gave", value: String(report.totals.givers) },
              { label: "Active monthly gifts", value: String(report.activeRecurring) },
            ].map((t) => (
              <div key={t.label} className="rounded-xl border border-gray-200 bg-white p-4">
                <p className="text-sm text-gray-500">{t.label}</p>
                <p className="mt-1 font-serif text-2xl font-bold text-navy tabular-nums">{t.value}</p>
              </div>
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-xl border border-gray-200 bg-white p-5">
              <h2 className="mb-4 font-serif text-lg font-bold text-navy">By category</h2>
              <Bars rows={report.byCategory.map((r) => ({ key: r.category, label: r.label, total: r.total, count: r.count }))} currency={cur} max={maxOf(report.byCategory)} />
            </section>
            <section className="rounded-xl border border-gray-200 bg-white p-5">
              <h2 className="mb-4 font-serif text-lg font-bold text-navy">By payment method</h2>
              <Bars rows={report.byMethod.map((r) => ({ key: r.method, label: METHOD_LABEL[r.method] ?? r.method, total: r.total, count: r.count }))} currency={cur} max={maxOf(report.byMethod)} />
            </section>
            <section className="rounded-xl border border-gray-200 bg-white p-5 lg:col-span-2">
              <h2 className="mb-4 font-serif text-lg font-bold text-navy">By month</h2>
              <Bars
                rows={report.byMonth.map((r) => ({
                  key: r.month,
                  label: new Date(`${r.month}-01T00:00:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" }),
                  total: r.total,
                  count: r.count,
                }))}
                currency={cur}
                max={maxOf(report.byMonth)}
              />
            </section>
          </div>
        </>
      )}
    </div>
  );
}
