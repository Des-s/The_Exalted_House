"use client";

import { useCallback } from "react";
import CrudManager from "@/components/CrudManager";
import { Badge, statusTone } from "@/components/ui";
import { formatDateTime, fromLocalInput, toLocalInput } from "@/lib/format";
import type { Announcement } from "@/lib/types";

export default function ManageAnnouncementsPage() {
  const listPath = useCallback((page: number) => `/announcements?manage=true&page=${page}&size=20`, []);
  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-600">
        Published announcements appear on the homepage and are sent to every member as a notification. Set a publish time to schedule one.
      </p>
      <CrudManager<Announcement>
        noun="announcement"
        listPath={listPath}
        basePath="/announcements"
        fields={[
          { name: "title", label: "Title", type: "text", required: true, full: true },
          { name: "body", label: "Message", type: "textarea", required: true, rows: 5 },
          {
            name: "status",
            label: "Status",
            type: "select",
            options: [
              { value: "DRAFT", label: "Draft" },
              { value: "PUBLISHED", label: "Publish (or schedule, if the time is in the future)" },
              { value: "ARCHIVED", label: "Archived (hidden)" },
            ],
          },
          { name: "publishAt", label: "Publish at (optional)", type: "datetime" },
        ]}
        empty={{ title: "", body: "", status: "PUBLISHED", publishAt: "" }}
        toForm={(a) => ({ title: a.title, body: a.body, status: a.status === "SCHEDULED" ? "PUBLISHED" : a.status, publishAt: toLocalInput(a.publishAt) })}
        toBody={(v) => ({ ...v, publishAt: fromLocalInput(String(v.publishAt)) })}
        row={(a) => (
          <div>
            <p className="font-semibold text-navy">{a.title}</p>
            <p className="truncate text-sm text-gray-500">{a.body}</p>
            {a.publishAt && <p className="text-xs text-gray-400">{formatDateTime(a.publishAt)}</p>}
          </div>
        )}
        rowActions={(a) => (
          <span className="self-center">
            <Badge tone={statusTone(a.status)}>{a.status}</Badge>
          </span>
        )}
      />
    </div>
  );
}
