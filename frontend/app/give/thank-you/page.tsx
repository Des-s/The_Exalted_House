"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Alert, btn, Container, Loading } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { formatMoney } from "@/lib/format";

type Result = { status: "PENDING" | "SUCCESSFUL" | "FAILED" | "REFUNDED"; amount: number; currency: string; category: string; reference: string };

function ThankYou() {
  const params = useSearchParams();
  const reference = params.get("reference") ?? params.get("trxref");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [tries, setTries] = useState(0);

  // The backend checks with the payment provider; poll briefly while it is still pending
  useEffect(() => {
    if (!reference) return;
    let cancelled = false;
    api<Result>(`/giving/verify/${encodeURIComponent(reference)}`)
      .then((r) => {
        if (cancelled) return;
        setResult(r);
        if (r.status === "PENDING" && tries < 10) setTimeout(() => setTries((t) => t + 1), 3000);
      })
      .catch((e) => !cancelled && setError(errorMessage(e)));
    return () => {
      cancelled = true;
    };
  }, [reference, tries]);

  if (!reference) return <Alert>We couldn&apos;t find a payment reference.</Alert>;
  if (error) return <Alert>{error}</Alert>;
  if (!result) return <Loading label="Confirming your gift..." />;

  if (result.status === "SUCCESSFUL") {
    return (
      <div className="space-y-4 text-center">
        <p className="text-5xl" aria-hidden="true">&#127775;</p>
        <h1 className="font-serif text-3xl font-bold text-navy">Thank you for your gift!</h1>
        <p className="text-gray-700">
          We received your {result.category.toLowerCase()} of <strong>{formatMoney(result.amount, result.currency)}</strong>.
        </p>
        <p className="text-sm text-gray-500">Receipt number {result.reference}. A receipt has been emailed to you.</p>
        <p className="font-serif italic text-gray-600">&ldquo;God loveth a cheerful giver.&rdquo; &mdash; 2 Corinthians 9:7</p>
        <div className="flex justify-center gap-3 pt-2">
          <Link href="/account/giving" className={btn.outline}>
            View giving history
          </Link>
          <Link href="/" className={btn.primary}>
            Back home
          </Link>
        </div>
      </div>
    );
  }
  if (result.status === "PENDING") {
    return (
      <div className="space-y-4 text-center">
        <h1 className="font-serif text-2xl font-bold text-navy">Waiting for confirmation</h1>
        <p className="text-gray-700">
          If you&apos;re paying by mobile money, approve the prompt on your phone. This page updates automatically.
        </p>
        {tries >= 10 && (
          <p className="text-sm text-gray-500">
            Still waiting. If you approved the payment, it will be recorded as soon as the provider confirms it, and you&apos;ll get a receipt by email.
          </p>
        )}
      </div>
    );
  }
  return (
    <div className="space-y-4 text-center">
      <h1 className="font-serif text-2xl font-bold text-navy">The payment didn&apos;t go through</h1>
      <p className="text-gray-700">No money was taken. You can try again.</p>
      <Link href="/give" className={btn.primary}>
        Try again
      </Link>
    </div>
  );
}

export default function ThankYouPage() {
  return (
    <main>
      <Container className="max-w-xl py-20">
        <Suspense fallback={<Loading />}>
          <ThankYou />
        </Suspense>
      </Container>
    </main>
  );
}
