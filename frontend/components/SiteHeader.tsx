"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/ministries", label: "Ministries" },
  { href: "/sermons", label: "Sermons" },
  { href: "/media", label: "Media" },
  { href: "/daily-word", label: "Daily Word" },
  { href: "/events", label: "Events" },
  { href: "/prayer", label: "Prayer" },
  { href: "/contact", label: "Contact" },
];

export default function SiteHeader() {
  const pathname = usePathname();
  const { user, loading, hasRole } = useAuth();
  const [open, setOpen] = useState(false);
  const isStaff = hasRole("MEDIA", "PASTOR", "ADMIN");

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");

  // Close the menu after navigating
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Lock page scroll while the menu is open
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // Escape closes the menu
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const accountHref = user ? "/account" : "/login";
  const accountLabel = user ? "My account" : "Log in";

  return (
    <>
      <header className="sticky top-0 z-40 h-14 border-b border-gray-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-4">
          <Link href="/" className="font-serif text-base font-bold tracking-wide text-navy">
            THE EXALTED HOUSE
          </Link>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-5 lg:flex" aria-label="Main">
            {LINKS.slice(1).map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={isActive(l.href) ? "page" : undefined}
                className={`text-sm ${isActive(l.href) ? "font-semibold text-navy" : "text-gray-700 hover:text-navy"}`}
              >
                {l.label}
              </Link>
            ))}
            <Link href="/give" className="rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
              Give
            </Link>
            {!loading && isStaff && (
              <Link href="/manage" className="text-sm font-semibold text-navy">
                Manage
              </Link>
            )}
            {!loading && (
              <Link href={accountHref} className="text-sm font-semibold text-navy">
                {accountLabel}
              </Link>
            )}
          </nav>

          {/* Phone menu button */}
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            aria-expanded={open}
            aria-controls="mobile-menu"
            className="-mr-2 flex h-12 w-12 items-center justify-center text-navy lg:hidden"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>
      </header>

      {/* Phone menu */}
      {open && (
        <div id="mobile-menu" role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-50 flex flex-col bg-white lg:hidden">
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-gray-200 px-4">
            <span className="font-serif text-base font-bold tracking-wide text-navy">THE EXALTED HOUSE</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              autoFocus
              className="-mr-2 flex h-12 w-12 items-center justify-center text-navy"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-4 py-2" aria-label="Main">
            <ul>
              {[...LINKS, ...(isStaff ? [{ href: "/manage", label: "Manage" }] : [])].map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={isActive(l.href) ? "page" : undefined}
                    className={`flex h-14 items-center border-b border-gray-100 text-lg ${
                      isActive(l.href) ? "font-semibold text-navy" : "text-gray-800"
                    }`}
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="shrink-0 space-y-3 border-t border-gray-200 p-4 pb-6">
            <Link href="/give" className="flex h-12 items-center justify-center rounded-lg bg-gold text-base font-semibold text-white">
              Give
            </Link>
            {!loading && (
              <Link
                href={accountHref}
                className="flex h-12 items-center justify-center rounded-lg border border-navy text-base font-semibold text-navy"
              >
                {accountLabel}
              </Link>
            )}
          </div>
        </div>
      )}
    </>
  );
}
