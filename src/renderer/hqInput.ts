import type { MetaState } from "@/types";
import {
  HQ_LAYOUT,
  HQ_W,
  HQ_H,
  hqBuildingAt,
  hqTileAt,
  inHqRect,
  type HqUiState,
} from "./HqRenderer";

interface HqInputOptions {
  ui: HqUiState;
  getMeta: () => MetaState | null;
  onUpgrade: (buildingId: number) => void;
  onMove: (buildingId: number, col: number, row: number) => void;
  onRunShift: () => void;
  onNewGuild: () => void;
  isActive: () => boolean;
}

export function attachHqInput(
  canvas: HTMLCanvasElement,
  options: HqInputOptions,
): { detach: () => void } {
  const ui = options.ui;
  let pending: { buildingId: number; startX: number; startY: number } | null = null;

  const toLogical = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * HQ_W,
      y: ((e.clientY - rect.top) / rect.height) * HQ_H,
    };
  };

  const onPointerDown = (e: PointerEvent) => {
    if (!options.isActive()) return;
    const p = toLogical(e);
    const meta = options.getMeta();
    if (!meta) return;

    if (inHqRect(p, HQ_LAYOUT.runShift)) {
      options.onRunShift();
      return;
    }

    if (inHqRect(p, HQ_LAYOUT.newGuild)) {
      options.onNewGuild();
      return;
    }

    if (inHqRect(p, HQ_LAYOUT.upgradeButton)) {
      if (ui.selectedId !== null) {
        options.onUpgrade(ui.selectedId);
      }
      return;
    }

    const building = hqBuildingAt(meta, p);
    if (building) {
      ui.selectedId = building.id;
      pending = { buildingId: building.id, startX: p.x, startY: p.y };
      canvas.setPointerCapture(e.pointerId);
      e.preventDefault();
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!pending) return;
    const p = toLogical(e);
    const dx = p.x - pending.startX;
    const dy = p.y - pending.startY;
    if (!ui.drag && Math.hypot(dx, dy) > 8) {
      ui.drag = { buildingId: pending.buildingId, x: p.x, y: p.y };
    }
    if (ui.drag) {
      ui.drag.x = p.x;
      ui.drag.y = p.y;
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!pending) return;
    const p = toLogical(e);
    const buildingId = pending.buildingId;
    pending = null;
    if (ui.drag) {
      ui.drag = null;
      const tile = hqTileAt(p);
      if (tile) {
        options.onMove(buildingId, tile.col, tile.row);
      }
    }
  };

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);

  return {
    detach() {
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
    },
  };
}
