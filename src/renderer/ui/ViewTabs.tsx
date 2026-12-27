"use client";

import type { SimulationState } from "@/types";

export type ViewKind = "server-room" | "product-board";

interface ViewTabsProps {
  view: ViewKind;
  onChange: (view: ViewKind) => void;
  snapshot: SimulationState | null;
}

function IconServer() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="4" width="18" height="7" rx="2" />
      <rect x="3" y="13" width="18" height="7" rx="2" />
      <circle cx="7" cy="7.5" r="1" fill="currentColor" />
      <circle cx="7" cy="16.5" r="1" fill="currentColor" />
    </svg>
  );
}

function IconBulb() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M9 18h6M10 21h4" />
      <path d="M12 3a6 6 0 0 0-4 10.5c.6.5 1 1.2 1 2.5h6c0-1.3.4-2 1-2.5A6 6 0 0 0 12 3z" />
    </svg>
  );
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
        <IconServer />
        SERVER ROOM <span className="view-tab-role">Architect</span>
      </button>
      <button
        className={`view-tab ${view === "product-board" ? "active" : ""}`}
        onClick={() => onChange("product-board")}
      >
        <IconBulb />
        PRODUCT BOARD <span className="view-tab-role">PM</span>
        {pending > 0 && <span className="view-tab-badge">{pending}</span>}
      </button>
    </div>
  );
}
