import type { Metadata } from "next";
import { Container, PageHeader } from "@/components/ui";
import { church } from "@/lib/church";
import ContactForm from "./ContactForm";

export const metadata: Metadata = { title: "Contact", description: `Get in touch with ${church.name}.` };

export default function ContactPage() {
  return (
    <main>
      <PageHeader title="Contact us" subtitle="Send us a message and someone from the church will get back to you." />
      <Container className="grid gap-10 py-12 lg:grid-cols-[1fr_320px]">
        <ContactForm />
        <aside className="space-y-4 rounded-xl bg-gray-50 p-6 text-gray-700">
          <div>
            <p className="font-semibold text-navy">Visit</p>
            <p>{church.address}</p>
            <p>{church.city}</p>
          </div>
          <div>
            <p className="font-semibold text-navy">Call</p>
            <a href={`tel:${church.phone.replace(/\s/g, "")}`} className="underline">{church.phone}</a>
          </div>
          <div>
            <p className="font-semibold text-navy">Email</p>
            <a href={`mailto:${church.email}`} className="underline">{church.email}</a>
          </div>
          <div>
            <p className="font-semibold text-navy">Follow</p>
            <div className="flex gap-3">
              {church.social.map((s) => (
                <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="underline">
                  {s.label}
                </a>
              ))}
            </div>
          </div>
        </aside>
      </Container>
    </main>
  );
}
