"use client";

import { useEffect, useState } from "react";
import { EventCard } from "@/components/Cards";
import { Alert, Badge, Empty, Loading, statusTone } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import type { ChurchEvent } from "@/lib/types";

export default function MyEventsPage() {
  const [events, setEvents] = useState<ChurchEvent[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<ChurchEvent[]>("/me/events", { auth: true })
      .then(setEvents)
      .catch((e) => setError(errorMessage(e)));
  }, []);

  if (!events) return error ? <Alert>{error}</Alert> : <Loading />;
  if (events.length === 0) return <Empty>You haven&apos;t registered for any events yet.</Empty>;
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {events.map((e) => (
        <li key={e.id} className="space-y-1">
          <EventCard e={e} />
          {e.myStatus && <Badge tone={statusTone(e.myStatus)}>{e.myStatus === "WAITLISTED" ? "On waitlist" : "Registered"}</Badge>}
        </li>
      ))}
    </ul>
  );
}
