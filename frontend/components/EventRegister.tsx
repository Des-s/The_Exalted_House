"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { ChurchEvent } from "@/lib/types";
import { Alert, btn } from "./ui";

export default function EventRegister({ event: initial }: { event: ChurchEvent }) {
  const { user } = useAuth();
  const router = useRouter();
  const [event, setEvent] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Pick up this member's registration status (the page itself renders without login)
  useEffect(() => {
    if (!user) return;
    api<ChurchEvent>(`/events/${initial.id}`, { auth: true }).then(setEvent).catch(() => {});
  }, [user, initial.id]);

  const ended = new Date(event.endDate ?? event.startDate) < new Date();
  if (!event.registrationRequired || ended) return null;

  async function act(method: "POST" | "DELETE") {
    if (!user) {
      router.push(`/login?next=${encodeURIComponent(`/events/${event.id}`)}`);
      return;
    }
    setBusy(true);
    setError("");
    try {
      setEvent(await api<ChurchEvent>(`/events/${event.id}/register`, { method, auth: true }));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-5">
      <p className="font-semibold text-navy">Registration</p>
      {event.registrationLimit !== null && (
        <p className="text-sm text-gray-600">
          {event.registeredCount} of {event.registrationLimit} places taken
        </p>
      )}
      {event.myStatus === "REGISTERED" && <Alert kind="success">You&apos;re registered. See you there!</Alert>}
      {event.myStatus === "WAITLISTED" && (
        <Alert kind="info">The event is full, so you&apos;re on the waitlist. We&apos;ll let you know if a place opens up.</Alert>
      )}
      {event.myStatus ? (
        <button className={btn.outline} disabled={busy} onClick={() => act("DELETE")}>
          {busy ? "Cancelling..." : "Cancel my registration"}
        </button>
      ) : (
        <button className={btn.primary} disabled={busy} onClick={() => act("POST")}>
          {busy ? "Registering..." : event.spotsLeft === 0 ? "Join the waitlist" : user ? "Register" : "Log in to register"}
        </button>
      )}
      {error && <Alert>{error}</Alert>}
    </div>
  );
}
