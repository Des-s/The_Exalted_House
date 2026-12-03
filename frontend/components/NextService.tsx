"use client";

import { useEffect, useState } from "react";
import { church, nextService } from "@/lib/church";

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

export default function NextService() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // Render nothing time-dependent on the server, so server and browser HTML match
  if (!now) return <div className="h-40 rounded-2xl bg-white/5" aria-hidden="true" />;

  const { service, start, live } = nextService(now);
  const p = parts(start.getTime() - now.getTime());
  const when = start.toLocaleString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Africa/Accra",
  });

  return (
    <div className="grid gap-6 rounded-2xl bg-navy p-6 text-white sm:grid-cols-2 sm:p-8">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wider text-gold">{live ? "Happening now" : "Next service"}</p>
        <p className="mt-2 font-serif text-2xl font-bold">{service.name}</p>
        <p className="mt-1 text-white/80">{when}</p>
        <p className="text-white/80">
          {service.location} &middot; {church.address}
        </p>
        <a
          href={church.mapUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex h-11 items-center rounded-lg bg-gold px-5 text-sm font-semibold text-white hover:opacity-90"
        >
          Get directions
        </a>
      </div>
      {live ? (
        <div className="flex items-center justify-center rounded-xl bg-white/10 p-6 text-center font-serif text-2xl font-bold">
          We&apos;re worshipping right now. Come on in!
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-2 self-center text-center" aria-label="Countdown">
          {(
            [
              ["Days", p.d],
              ["Hours", p.h],
              ["Minutes", p.m],
              ["Seconds", p.s],
            ] as const
          ).map(([label, v]) => (
            <div key={label} className="rounded-xl bg-white/10 py-4">
              <div className="font-serif text-3xl font-bold tabular-nums">{String(v).padStart(2, "0")}</div>
              <div className="text-xs uppercase tracking-wide text-white/70">{label}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
