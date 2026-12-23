"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { StaffManager } from "@/components/admin-auth";
import { CrewDesk } from "@/components/office/crew";
import { CrewNewsDesk, TimeOffDeskView } from "@/components/office/crew-requests";

type Tab = "roster" | "time-off" | "news" | "logins";

export function StaffHub({ canRoster, canSchedule, canManageLogins }: { canRoster: boolean; canSchedule: boolean; canManageLogins: boolean }) {
  const params = useSearchParams();
  const tabs = ([
    { id: "roster", label: "Roster", show: canRoster },
    { id: "time-off", label: "Time off", show: canSchedule },
    { id: "news", label: "Crew news", show: canSchedule },
    { id: "logins", label: "Logins", show: canManageLogins },
  ] satisfies { id: Tab; label: string; show: boolean }[]).filter((item) => item.show);
  const [tab, setTab] = useState<Tab>(() => tabs.find((item) => item.id === params.get("tab"))?.id ?? tabs[0]?.id ?? "roster");
  const personId = params.get("person") ?? "";

  return (
    <div className="pl">
      <div className="pl-wrap" style={{ paddingBottom: 0 }}>
        <div className="of-toolbar" role="tablist" aria-label="Staff sections">
          {tabs.map((item) => (
            <button key={item.id} type="button" className={`pl-btn ${tab === item.id ? "" : "ghost"}`} role="tab" aria-selected={tab === item.id} onClick={() => setTab(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
      </div>
      {tab === "roster" && canRoster ? <CrewDesk initialPersonId={personId} /> : null}
      {tab === "time-off" && canSchedule ? <TimeOffDeskView /> : null}
      {tab === "news" && canSchedule ? <CrewNewsDesk /> : null}
      {tab === "logins" && canManageLogins ? <StaffManager embedded /> : null}
    </div>
  );
}
