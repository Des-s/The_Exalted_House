"use client";

import { useCallback, useEffect, useState } from "react";
import CrudManager from "@/components/CrudManager";
import { Alert, Badge, btn, statusTone } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { formatDateTime, fromLocalInput, toLocalInput } from "@/lib/format";
import type { ChurchEvent, Ministry, RegistrationStatus } from "@/lib/types";

type Registrant = { registrationId: string; name: string; email: string; phone: string | null; status: RegistrationStatus; registeredAt: string };

function Registrants({ event, onClose }: { event: ChurchEvent; onClose: () => void }) {
  const [list, setList] = useState<Registrant[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api<Registrant[]>(`/admin/events/${event.id}/registrations`, { auth: true }).then(setList).catch((e) => setError(errorMessage(e)));
  }, [event.id]);

  function exportCsv() {
    if (!list) return;
    const esc = (s: string | null) => `"${(s ?? "").replace(/"/g, '""')}"`;
    const csv = ["Name,Email,Phone,Status,Registered at", ...list.map((r) => [r.name, r.email, r.phone, r.status, r.registeredAt].map(esc).join(","))].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `${event.title.replace(/\W+/g, "-")}-registrations.csv`;
    a.click();
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-lg font-bold text-navy">Registrations: {event.title}</h2>
        <div className="flex gap-2">
          <button className={btn.ghost} onClick={exportCsv} disabled={!list?.length}>
            Export CSV
          </button>
          <button className={btn.ghost} onClick={onClose}>
            Close
          </button>
        </div>
      </div>
      {error && <Alert>{error}</Alert>}
      {list && list.length === 0 && <p className="mt-3 text-sm text-gray-500">No registrations yet.</p>}
      {list && list.length > 0 && (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-gray-500">
              <tr>
                <th className="py-2">Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {list.map((r) => (
                <tr key={r.registrationId}>
                  <td className="py-2">{r.name}</td>
                  <td>{r.email}</td>
                  <td>{r.phone}</td>
                  <td>
                    <Badge tone={statusTone(r.status)}>{r.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function ManageEventsPage() {
  const [ministries, setMinistries] = useState<Ministry[]>([]);
  const [past, setPast] = useState(false);
  const [viewing, setViewing] = useState<ChurchEvent | null>(null);

  useEffect(() => {
    api<Ministry[]>("/ministries").then(setMinistries).catch(() => {});
  }, []);
  const listPath = useCallback((page: number) => `/events?past=${past}&page=${page}&size=20`, [past]);

  return (
    <div className="space-y-6">
      {viewing && <Registrants event={viewing} onClose={() => setViewing(null)} />}
      <CrudManager<ChurchEvent>
        noun="event"
        listPath={listPath}
        basePath="/events"
        reloadKey={past}
        filters={
          <select value={String(past)} onChange={(e) => setPast(e.target.value === "true")} aria-label="Which events" className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm">
            <option value="false">Upcoming</option>
            <option value="true">Past</option>
          </select>
        }
        fields={[
          { name: "title", label: "Title", type: "text", required: true, full: true },
          { name: "startDate", label: "Starts", type: "datetime", required: true },
          { name: "endDate", label: "Ends", type: "datetime" },
          { name: "location", label: "Location", type: "text" },
          {
            name: "ministryId",
            label: "Ministry",
            type: "select",
            options: [{ value: "", label: "None" }, ...ministries.map((m) => ({ value: m.id, label: m.name }))],
          },
          { name: "description", label: "Description", type: "textarea" },
          { name: "image", label: "Image", type: "image", folder: "events" },
          { name: "registrationRequired", label: "Members must register", type: "checkbox" },
          {
            name: "registrationLimit",
            label: "Place limit (leave empty for no limit)",
            type: "number",
            showIf: (v) => !!v.registrationRequired,
          },
        ]}
        empty={{ title: "", startDate: "", endDate: "", location: "", ministryId: "", description: "", image: "", registrationRequired: false, registrationLimit: "" }}
        toForm={(e) => ({
          title: e.title,
          startDate: toLocalInput(e.startDate),
          endDate: toLocalInput(e.endDate),
          location: e.location ?? "",
          ministryId: e.ministryId ?? "",
          description: e.description ?? "",
          image: e.image ?? "",
          registrationRequired: e.registrationRequired,
          registrationLimit: e.registrationLimit ? String(e.registrationLimit) : "",
        })}
        toBody={(v) => ({
          ...v,
          startDate: fromLocalInput(String(v.startDate)),
          endDate: fromLocalInput(String(v.endDate)),
          ministryId: v.ministryId || null,
          registrationLimit: v.registrationRequired && v.registrationLimit ? Number(v.registrationLimit) : null,
        })}
        row={(e) => (
          <div>
            <p className="font-semibold text-navy">{e.title}</p>
            <p className="text-sm text-gray-500">
              {formatDateTime(e.startDate)}
              {e.location && <> &middot; {e.location}</>}
              {e.registrationRequired && (
                <>
                  {" "}
                  &middot; {e.registeredCount}
                  {e.registrationLimit ? `/${e.registrationLimit}` : ""} registered
                </>
              )}
            </p>
          </div>
        )}
        rowActions={(e) =>
          e.registrationRequired ? (
            <button className={btn.ghost} onClick={() => setViewing(e)}>
              Registrations
            </button>
          ) : null
        }
      />
    </div>
  );
}
