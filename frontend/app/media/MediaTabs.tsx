"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/media", label: "Albums" },
  { href: "/media/photos", label: "Photos" },
  { href: "/media/favorites", label: "My Favorites" },
];

export default function MediaTabs() {
  const pathname = usePathname();
  return (
    <nav className="mt-6 flex flex-wrap gap-2" aria-label="Media sections">
      {TABS.map((t) => {
        const active = pathname === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${active ? "bg-navy text-white" : "border border-navy/20 text-navy"}`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
