import type { SimulationState, UserCommand } from "@/types";
import { WORLD_SPEC } from "@/registries/world";
import { WORLD_LAYOUT, WORLD_W, WORLD_H, inWorldRect } from "./WorldMapRenderer";

interface WorldInputOptions {
  getSnapshot: () => SimulationState;
  dispatch: (command: UserCommand) => void;
  isActive: () => boolean;
}

export function attachWorldInput(
  canvas: HTMLCanvasElement,
  options: WorldInputOptions,
): { detach: () => void } {
  const onPointerDown = (e: PointerEvent) => {
    if (!options.isActive()) return;
    const rect = canvas.getBoundingClientRect();
    const p = {
      x: ((e.clientX - rect.left) / rect.width) * WORLD_W,
      y: ((e.clientY - rect.top) / rect.height) * WORLD_H,
    };
    const snap = options.getSnapshot();
    if (snap.phase !== "running") return;

    if (inWorldRect(p, WORLD_LAYOUT.campaignButton)) {
      if (!snap.world.campaign && snap.world.cash >= WORLD_SPEC.campaignCost) {
        options.dispatch({ type: "LAUNCH_CAMPAIGN" });
      }
      return;
    }

    if (inWorldRect(p, WORLD_LAYOUT.acceptButton)) {
      if (!snap.world.activeContract && snap.world.offers.length > 0) {
        options.dispatch({
          type: "ACCEPT_CONTRACT",
          contractId: snap.world.offers[0].id,
        });
      }
    }
  };

  canvas.addEventListener("pointerdown", onPointerDown);
  return {
    detach() {
      canvas.removeEventListener("pointerdown", onPointerDown);
    },
  };
}
