"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Container, Empty, Loading } from "@/components/ui";
import { useRequireAuth } from "@/lib/auth";

/** Each section lists the roles that may open it; the backend enforces the same rules. */
const SECTIONS = [
  { href: "/manage", label: "Overview", roles: ["MEDIA", "PASTOR", "ADMIN"] },
  { href: "/manage/media", label: "Media", roles: ["MEDIA", "ADMIN"] },
  { href: "/manage/daily-words", label: "Daily Words", roles: ["PASTOR", "ADMIN"] },
  { href: "/manage/prayer", label: "Prayer requests", roles: ["PASTOR", "ADMIN"] },
  { href: "/manage/sermons", label: "Sermons", roles: ["ADMIN"] },
  { href: "/manage/events", label: "Events", roles: ["ADMIN"] },
  { href: "/manage/ministries", label: "Ministries", roles: ["ADMIN"] },
  { href: "/manage/announcements", label: "Announcements", roles: ["ADMIN"] },
  { href: "/manage/giving", label: "Giving", roles: ["ADMIN"] },
  { href: "/manage/users", label: "Users & roles", roles: ["ADMIN"] },
  { href: "/manage/messages", label: "Messages", roles: ["ADMIN"] },
  { href: "/manage/audit", label: "Audit log", roles: ["ADMIN"] },
];

export default function ManageLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, hasRole } = useRequireAuth();
  const pathname = usePathname();
  if (loading || !user) return <Loading />;

  const visible = SECTIONS.filter((s) => hasRole(...s.roles));
  const current = SECTIONS.find((s) => (s.href === "/manage" ? pathname === "/manage" : pathname.startsWith(s.href)));
  const allowed = current ? hasRole(...current.roles) : false;

  return (
    <main className="bg-gray-50">
      <Container className="grid gap-8 py-8 lg:grid-cols-[220px_1fr]">
        <nav aria-label="Management" className="lg:sticky lg:top-20 lg:h-fit">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">Manage</p>
          <ul className="flex gap-1 overflow-x-auto lg:flex-col">
            {visible.map((s) => {
              const active = s === current;
              return (
                <li key={s.href} className="shrink-0">
                  <Link
                    href={s.href}
                    aria-current={active ? "page" : undefined}
                    className={`block rounded-lg px-3 py-2 text-sm ${active ? "bg-navy font-semibold text-white" : "text-gray-700 hover:bg-white"}`}
                  >
                    {s.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="min-w-0">
          {allowed ? (
            <>
              <h1 className="mb-6 font-serif text-2xl font-bold text-navy">{current?.label}</h1>
              {children}
            </>
          ) : (
            <Empty>You don&apos;t have access to this area. Ask an administrator if you need it.</Empty>
          )}
        </div>
      </Container>
    </main>
  );
}
