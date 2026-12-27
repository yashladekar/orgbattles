import type { PlaceableNodeKind, SimulationState, UserCommand } from "@/types";
import { LAYOUT, W, H, progressToPoint } from "./CanvasRenderer";

export interface DragState {
  active: boolean;
  kind: PlaceableNodeKind | null;
  x: number;
  y: number;
}

interface InputOptions {
  getSnapshot: () => SimulationState;
  dispatch: (command: UserCommand) => void;
  isActive: () => boolean;
}

const CARD_W = 240;

export function attachInput(
  canvas: HTMLCanvasElement,
  options: InputOptions,
): { drag: DragState; detach: () => void } {
  const drag: DragState = { active: false, kind: null, x: 0, y: 0 };

  const toLogical = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  };

  const onPointerDown = (e: PointerEvent) => {
    if (!options.isActive()) return;
    const p = toLogical(e);
    const snap = options.getSnapshot();
    if (snap.phase !== "running") return;

    for (const card of LAYOUT.tray.cards) {
      const cx = card.x;
      const cy = LAYOUT.tray.y + 8;
      if (p.x >= cx && p.x <= cx + CARD_W && p.y >= cy && p.y <= cy + LAYOUT.tray.h) {
        const placed = snap.nodes.some((n) => n.kind === card.kind);
        if (!placed) {
          drag.active = true;
          drag.kind = card.kind;
          drag.x = p.x;
          drag.y = p.y;
          canvas.setPointerCapture(e.pointerId);
          e.preventDefault();
        }
        return;
      }
    }

    for (const node of snap.nodes) {
      if (node.kind === "server") continue;
      const pn = progressToPoint(LAYOUT.placedNodes[node.kind as PlaceableNodeKind]);
      if (Math.hypot(p.x - pn.x, p.y - pn.y) <= 26) {
        options.dispatch({ type: "REMOVE_NODE", nodeId: node.id });
        return;
      }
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
    if (drag.kind && isOnPipe(p)) {
      options.dispatch({ type: "PLACE_NODE", kind: drag.kind });
    }
    drag.kind = null;
  };

  const isOnPipe = (p: { x: number; y: number }) =>
    p.x >= LAYOUT.pipe.x0 - 20 &&
    p.x <= LAYOUT.pipe.x1 + 20 &&
    Math.abs(p.y - LAYOUT.pipe.y) <= 34;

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
