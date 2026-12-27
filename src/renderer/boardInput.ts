import type { SimulationState, UserCommand } from "@/types";
import {
  BOARD_LAYOUT,
  BOARD_W,
  BOARD_H,
  bugCardRect,
  demandCardRect,
  inRect,
  type BoardDragState,
} from "./ProductBoardRenderer";

interface BoardInputOptions {
  getSnapshot: () => SimulationState;
  dispatch: (command: UserCommand) => void;
  isActive: () => boolean;
}

export function attachBoardInput(
  canvas: HTMLCanvasElement,
  options: BoardInputOptions,
): { drag: BoardDragState; detach: () => void } {
  const drag: BoardDragState = { active: false, featureId: null, x: 0, y: 0 };

  const toLogical = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * BOARD_W,
      y: ((e.clientY - rect.top) / rect.height) * BOARD_H,
    };
  };

  const onPointerDown = (e: PointerEvent) => {
    if (!options.isActive()) return;
    const p = toLogical(e);
    const snap = options.getSnapshot();
    if (snap.phase !== "running") return;

    const demands = snap.product.demands;
    for (let i = 0; i < Math.min(demands.length, BOARD_LAYOUT.demandCard.maxVisible); i++) {
      if (!inRect(p, demandCardRect(i))) continue;
      const demand = demands[i];
      const slotFull = snap.product.buildSlots.every((s) => s !== null);
      if (!slotFull) {
        drag.active = true;
        drag.featureId = demand.featureId;
        drag.x = p.x;
        drag.y = p.y;
        canvas.setPointerCapture(e.pointerId);
        e.preventDefault();
      }
      return;
    }

    const slot = snap.product.buildSlots[0];
    if (slot && slot.ticksLeft <= 0 && inRect(p, BOARD_LAYOUT.shipButton)) {
      options.dispatch({ type: "SHIP_FEATURE" });
      return;
    }

    const bugs = snap.product.bugs;
    for (let i = 0; i < Math.min(bugs.length, BOARD_LAYOUT.bugCard.maxVisible); i++) {
      if (!inRect(p, bugCardRect(i))) continue;
      options.dispatch({ type: "FIX_BUG", bugId: bugs[i].id });
      return;
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!drag.active) return;
    const p = toLogical(e);
    drag.x = p.x;
    drag.y = p.y;
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!drag.active) return;
    const p = toLogical(e);
    drag.active = false;
    const featureId = drag.featureId;
    drag.featureId = null;
    if (!featureId) return;
    if (inRect(p, BOARD_LAYOUT.slot)) {
      options.dispatch({ type: "START_BUILD", featureId });
    }
  };

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);

  return {
    drag,
    detach() {
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
    },
  };
}
