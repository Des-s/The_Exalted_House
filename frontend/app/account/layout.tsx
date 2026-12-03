"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Container, Loading } from "@/components/ui";
import { useRequireAuth } from "@/lib/auth";

const TABS = [
  { href: "/account", label: "Dashboard" },
  { href: "/account/events", label: "My events" },
  { href: "/account/saved", label: "Saved" },
  { href: "/account/prayers", label: "My prayers" },
  { href: "/account/giving", label: "Giving" },
  { href: "/account/profile", label: "Profile" },
];

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useRequireAuth();
  const pathname = usePathname();
  if (loading || !user) return <Loading />;

  return (
    <main>
      <div className="border-b border-gray-200 bg-gray-50">
        <Container className="pt-8">
          <p className="text-sm text-gray-500">Member portal</p>
          <h1 className="font-serif text-2xl font-bold text-navy">Welcome, {user.firstName}</h1>
          <nav className="-mb-px mt-4 flex gap-1 overflow-x-auto" aria-label="Account">
            {TABS.map((t) => {
              const active = pathname === t.href;
              return (
                <Link
                  key={t.href}
                  href={t.href}
                  aria-current={active ? "page" : undefined}
                  className={`shrink-0 border-b-2 px-3 py-3 text-sm font-semibold ${active ? "border-gold text-navy" : "border-transparent text-gray-600 hover:text-navy"}`}
                >
                  {t.label}
                </Link>
              );
            })}
          </nav>
        </Container>
      </div>
      <Container className="py-8">{children}</Container>
    </main>
  );
}
