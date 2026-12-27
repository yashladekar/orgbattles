"use client";

import type { SimulationState } from "@/types";

export type ViewKind = "server-room" | "product-board";

interface ViewTabsProps {
  view: ViewKind;
  onChange: (view: ViewKind) => void;
  snapshot: SimulationState | null;
}

export function ViewTabs({ view, onChange, snapshot }: ViewTabsProps) {
  let pending = 0;
  if (snapshot) {
    const p = snapshot.product;
    pending =
      p.demands.length +
      p.bugs.length +
      p.buildSlots.filter((s) => s !== null && s.ticksLeft <= 0).length;
  }

  return (
    <div className="view-tabs">
      <button
        className={`view-tab ${view === "server-room" ? "active" : ""}`}
        onClick={() => onChange("server-room")}
      >
        SERVER ROOM <span className="view-tab-role">Architect</span>
      </button>
      <button
        className={`view-tab ${view === "product-board" ? "active" : ""}`}
        onClick={() => onChange("product-board")}
      >
        PRODUCT BOARD <span className="view-tab-role">PM</span>
        {pending > 0 && <span className="view-tab-badge">{pending}</span>}
      </button>
    </div>
  );
}
