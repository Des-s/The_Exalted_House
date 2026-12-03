import type { Metadata } from "next";
import { Container, PageHeader } from "@/components/ui";
import GiveForm from "./GiveForm";

export const metadata: Metadata = {
  title: "Give",
  description: "Give your tithes and offerings by mobile money, card or bank transfer.",
};

export default function GivePage() {
  return (
    <main>
      <PageHeader
        title="Give"
        subtitle="Thank you for partnering with the work of God through your tithes and offerings. Give securely with mobile money, card, or bank transfer."
      />
      <Container className="grid gap-12 py-12 lg:grid-cols-[1fr_340px]">
        <GiveForm />
        <aside className="h-fit space-y-4 rounded-xl bg-gray-50 p-6 text-sm text-gray-700">
          <blockquote className="font-serif text-base italic text-navy">
            &ldquo;Every man according as he purposeth in his heart, so let him give; not grudgingly, or of necessity: for God loveth a cheerful
            giver.&rdquo;
            <footer className="mt-1 not-italic text-gold">2 Corinthians 9:7</footer>
          </blockquote>
          <p>
            <strong className="text-navy">Secure:</strong> payments are processed by Paystack. We never see or store your card or mobile money PIN.
          </p>
          <p>
            <strong className="text-navy">Receipts:</strong> every gift is confirmed with the payment provider before it&apos;s recorded, and a receipt
            is emailed to you. Members can download receipts any time from their account.
          </p>
        </aside>
      </Container>
    </main>
  );
}
