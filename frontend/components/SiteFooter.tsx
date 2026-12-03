import Link from "next/link";
import { church, DAYS, formatTime } from "@/lib/church";

const QUICK = [
  { href: "/about", label: "About us" },
  { href: "/plan-a-visit", label: "Plan a visit" },
  { href: "/sermons", label: "Sermons" },
  { href: "/daily-word", label: "Daily Word" },
  { href: "/events", label: "Events" },
  { href: "/prayer", label: "Prayer" },
  { href: "/give", label: "Give" },
  { href: "/contact", label: "Contact" },
];

export default function SiteFooter() {
  return (
    <footer className="mt-16 bg-navy text-white/80">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="font-serif text-lg font-bold text-white">{church.name.toUpperCase()}</p>
          <p className="mt-2 text-sm">{church.tagline}</p>
          <p className="mt-4 text-sm italic text-gold">&ldquo;...and people shall flow unto it.&rdquo; &mdash; {church.motto.reference}</p>
        </div>
        <div>
          <p className="font-semibold text-white">Service times</p>
          <ul className="mt-3 space-y-2 text-sm">
            {church.services.map((s) => (
              <li key={s.name}>
                <span className="block text-white">{s.name}</span>
                {DAYS[s.day]}s, {formatTime(s.time)}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="font-semibold text-white">Visit &amp; contact</p>
          <address className="mt-3 space-y-1 text-sm not-italic">
            <p>{church.address}</p>
            <p>{church.city}</p>
            <p>
              <a href={`tel:${church.phone.replace(/\s/g, "")}`} className="hover:text-white">
                {church.phone}
              </a>
            </p>
            <p>
              <a href={`mailto:${church.email}`} className="hover:text-white">
                {church.email}
              </a>
            </p>
          </address>
          <div className="mt-3 flex gap-4 text-sm">
            {church.social.map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                {s.label}
              </a>
            ))}
          </div>
        </div>
        <div>
          <p className="font-semibold text-white">Quick links</p>
          <ul className="mt-3 grid grid-cols-2 gap-2 text-sm">
            {QUICK.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="hover:text-white">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-white/60">
        &copy; {new Date().getFullYear()} {church.name}. All rights reserved.
      </div>
    </footer>
  );
}
