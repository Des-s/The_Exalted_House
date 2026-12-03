"use client";

import { useCallback } from "react";
import CrudManager from "@/components/CrudManager";
import type { Ministry } from "@/lib/types";

export default function ManageMinistriesPage() {
  const listPath = useCallback(() => "/ministries", []);
  return (
    <CrudManager<Ministry>
      noun="ministry"
      listPath={listPath}
      basePath="/ministries"
      fields={[
        { name: "name", label: "Name", type: "text", required: true },
        { name: "leaderName", label: "Leader", type: "text" },
        { name: "meetingTime", label: "Meeting time", type: "text", hint: "e.g. Saturdays, 4:00 PM" },
        { name: "image", label: "Image", type: "image", folder: "ministries" },
        { name: "description", label: "Description", type: "textarea", rows: 6 },
      ]}
      empty={{ name: "", leaderName: "", meetingTime: "", image: "", description: "" }}
      toForm={(m) => ({ name: m.name, leaderName: m.leaderName ?? "", meetingTime: m.meetingTime ?? "", image: m.image ?? "", description: m.description ?? "" })}
      toBody={(v) => v}
      row={(m) => (
        <div>
          <p className="font-semibold text-navy">{m.name}</p>
          <p className="text-sm text-gray-500">{[m.leaderName, m.meetingTime].filter(Boolean).join(" · ")}</p>
        </div>
      )}
    />
  );
}
