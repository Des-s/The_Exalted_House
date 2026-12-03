"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Alert, Badge, btn, Empty, Loading, statusTone } from "@/components/ui";
import { api, apiDownload, errorMessage } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import type { Donation, RecurringGift } from "@/lib/types";

const METHOD = { MOBILE_MONEY: "Mobile money", CARD: "Card", BANK_TRANSFER: "Bank transfer" };

export default function GivingHistoryPage() {
  const [data, setData] = useState<{ gifts: Donation[]; recurring: RecurringGift[] } | null>(null);
  const [error, setError] = useState("");

  const load = () =>
    api<{ gifts: Donation[]; recurring: RecurringGift[] }>("/me/giving-history", { auth: true })
      .then(setData)
      .catch((e) => setError(errorMessage(e)));
  useEffect(() => {
    load();
  }, []);

  async function cancel(id: string) {
    if (!confirm("Stop this monthly gift? No further charges will be made.")) return;
    try {
      await api(`/me/recurring-gifts/${id}`, { method: "DELETE", auth: true });
      load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  if (!data) return error ? <Alert>{error}</Alert> : <Loading />;
  const year = new Date().getFullYear();
  const thisYear = data.gifts
    .filter((g) => g.status === "SUCCESSFUL" && g.paidAt && new Date(g.paidAt).getFullYear() === year)
    .reduce((s, g) => s + Number(g.amount), 0);

  return (
    <div className="space-y-10">
      {error && <Alert>{error}</Alert>}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-navy p-6 text-white">
        <div>
          <p className="text-sm text-white/70">Your giving in {year}</p>
          <p className="font-serif text-3xl font-bold">{formatMoney(thisYear)}</p>
        </div>
        <Link href="/give" className={btn.gold}>
          Give now
        </Link>
      </div>

      {data.recurring.length > 0 && (
        <section>
          <h2 className="mb-3 font-serif text-xl font-bold text-navy">Monthly gifts</h2>
          <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200">
            {data.recurring.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-semibold text-navy">
                    {formatMoney(r.amount, r.currency)} {r.categoryLabel}, monthly
                  </p>
                  <p className="text-sm text-gray-500">Started {formatDate(r.createdAt)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge tone={statusTone(r.status)}>{r.status}</Badge>
                  {r.status === "ACTIVE" && (
                    <button className={btn.danger} onClick={() => cancel(r.id)}>
                      Cancel
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="mb-3 font-serif text-xl font-bold text-navy">History</h2>
        {data.gifts.length === 0 ? (
          <Empty>No gifts yet. Thank you for considering giving.</Empty>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-gray-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Method</th>
                  <th className="p-3 text-right">Amount</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">
                    <span className="sr-only">Receipt</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.gifts.map((g) => (
                  <tr key={g.id}>
                    <td className="p-3">{formatDate(g.paidAt ?? g.createdAt)}</td>
                    <td className="p-3">
                      {g.categoryLabel}
                      {g.recurring && <span className="ml-1 text-xs text-gray-500">(monthly)</span>}
                    </td>
                    <td className="p-3">{METHOD[g.paymentMethod]}</td>
                    <td className="p-3 text-right font-semibold">{formatMoney(g.amount, g.currency)}</td>
                    <td className="p-3">
                      <Badge tone={statusTone(g.status)}>{g.status}</Badge>
                    </td>
                    <td className="p-3">
                      {(g.status === "SUCCESSFUL" || g.status === "REFUNDED") && (
                        <button
                          className="text-navy underline"
                          onClick={() => apiDownload(`/me/giving/${g.id}/receipt`, `receipt-${g.reference}.pdf`).catch((e) => setError(errorMessage(e)))}
                        >
                          Receipt (PDF)
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
