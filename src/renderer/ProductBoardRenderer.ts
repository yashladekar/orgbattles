import type { FeatureDef, SimulationState } from "@/types";
import { FEATURE_DEFS } from "@/registries/features";
import { TICKS_PER_SEC } from "@/simulation/constants";

export const BOARD_W = 960;
export const BOARD_H = 540;

export const BOARD_LAYOUT = {
  demandHeader: { x: 24, y: 100 },
  demandCard: { x: 24, y: 116, w: 256, h: 76, gap: 8, maxVisible: 3 },
  slot: { x: 312, y: 116, w: 274, h: 170 },
  shipButton: { x: 350, y: 238, w: 198, h: 34 },
  shipped: { x: 626, y: 116 },
  bugHeader: { x: 24, y: 368 },
  bugCard: { x: 24, y: 384, w: 182, h: 86, gap: 12, maxVisible: 4 },
} as const;

export interface BoardDragState {
  active: boolean;
  featureId: string | null;
  x: number;
  y: number;
}

export function demandCardRect(index: number): { x: number; y: number; w: number; h: number } {
  const c = BOARD_LAYOUT.demandCard;
  return { x: c.x, y: c.y + index * (c.h + c.gap), w: c.w, h: c.h };
}

export function bugCardRect(index: number): { x: number; y: number; w: number; h: number } {
  const c = BOARD_LAYOUT.bugCard;
  return { x: c.x + index * (c.w + c.gap), y: c.y, w: c.w, h: c.h };
}

export function inRect(
  p: { x: number; y: number },
  r: { x: number; y: number; w: number; h: number },
): boolean {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function statLine(def: FeatureDef): string {
  return `+${Math.round(def.trafficBoost * 100)}% traffic · x${def.scoreMultiplier} score · +${def.techDebt} debt`;
}

export class ProductBoardRenderer {
  private ctx: CanvasRenderingContext2D;
  private lastDraw = 0;
  private time = 0;

  constructor(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    this.ctx = ctx;
  }

  draw(state: SimulationState, drag: BoardDragState): void {
    const now = performance.now();
    const dt = Math.min(0.1, (now - this.lastDraw) / 1000);
    this.lastDraw = now;
    this.time += dt;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, BOARD_W, BOARD_H);
    this.drawBackground(ctx);
    this.drawDemands(ctx, state, drag);
    this.drawSlot(ctx, state);
    this.drawShipped(ctx, state);
    this.drawBugs(ctx, state);
    this.drawDragGhost(ctx, drag);
  }

  private drawBackground(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = "#0d1117";
    ctx.fillRect(0, 0, BOARD_W, BOARD_H);
    ctx.strokeStyle = "rgba(255,255,255,0.04)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= BOARD_W; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, BOARD_H);
      ctx.stroke();
    }
    for (let y = 0; y <= BOARD_H; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(BOARD_W, y);
      ctx.stroke();
    }
  }

  private drawDemands(
    ctx: CanvasRenderingContext2D,
    state: SimulationState,
    drag: BoardDragState,
  ): void {
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.font = "11px monospace";
    ctx.fillText(
      "CUSTOMER DEMAND — drag a card to build",
      BOARD_LAYOUT.demandHeader.x,
      BOARD_LAYOUT.demandHeader.y,
    );

    const demands = state.product.demands;
    if (demands.length === 0) {
      ctx.fillStyle = "rgba(255,255,255,0.25)";
      ctx.font = "12px monospace";
      ctx.fillText("Waiting for the next customer demand...", 24, BOARD_LAYOUT.demandCard.y + 30);
      return;
    }

    demands.slice(0, BOARD_LAYOUT.demandCard.maxVisible).forEach((demand, index) => {
      const def = FEATURE_DEFS[demand.featureId];
      if (!def) return;
      const r = demandCardRect(index);
      const beingDragged = drag.active && drag.featureId === demand.featureId;
      ctx.globalAlpha = beingDragged ? 0.3 : 1;
      ctx.fillStyle = "#161b24";
      ctx.strokeStyle = def.color;
      ctx.lineWidth = 2;
      this.roundRect(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = def.color;
      ctx.fillRect(r.x + 2, r.y + 10, 4, r.h - 20);

      ctx.fillStyle = "#e6edf3";
      ctx.font = "700 13px monospace";
      ctx.fillText(def.name, r.x + 14, r.y + 15);
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.font = "10.5px monospace";
      ctx.fillText(truncate(def.demandText, 36), r.x + 14, r.y + 31);
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.font = "9.5px monospace";
      ctx.fillText(statLine(def), r.x + 14, r.y + 47);
      ctx.fillStyle = "rgba(255,255,255,0.3)";
      ctx.fillText(`build ${(def.buildTicks / TICKS_PER_SEC).toFixed(0)}s`, r.x + 14, r.y + 62);
      ctx.globalAlpha = 1;
    });
  }

  private drawSlot(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    const s = BOARD_LAYOUT.slot;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.font = "11px monospace";
    ctx.fillText("BUILD SLOT", s.x, BOARD_LAYOUT.demandHeader.y);

    const slot = state.product.buildSlots[0] ?? null;

    if (!slot) {
      ctx.strokeStyle = "rgba(255,255,255,0.2)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      this.roundRect(ctx, s.x, s.y, s.w, s.h, 12);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(255,255,255,0.3)";
      ctx.font = "12px monospace";
      ctx.textAlign = "center";
      ctx.fillText("Drop a demand card here", s.x + s.w / 2, s.y + s.h / 2);
      ctx.textAlign = "left";
      return;
    }

    const def = FEATURE_DEFS[slot.featureId];
    if (!def) return;
    const ready = slot.ticksLeft <= 0;
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 6);

    ctx.fillStyle = "#161b24";
    ctx.strokeStyle = ready ? `rgba(122,199,79,${0.6 + 0.4 * pulse})` : def.color;
    ctx.lineWidth = ready ? 3 : 2;
    if (ready) {
      ctx.shadowColor = "#7ac74f";
      ctx.shadowBlur = 12 + pulse * 8;
    }
    this.roundRect(ctx, s.x, s.y, s.w, s.h, 12);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = def.color;
    ctx.fillRect(s.x + 2, s.y + 14, 4, s.h - 28);
    ctx.fillStyle = "#e6edf3";
    ctx.font = "700 14px monospace";
    ctx.fillText(def.name, s.x + 16, s.y + 24);
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.font = "10px monospace";
    ctx.fillText(statLine(def), s.x + 16, s.y + 44);

    if (ready) {
      ctx.fillStyle = "#7ac74f";
      ctx.font = "700 12px monospace";
      ctx.fillText("READY TO SHIP — ship now or wait", s.x + 16, s.y + 88);
      const b = BOARD_LAYOUT.shipButton;
      ctx.fillStyle = "#b39df8";
      this.roundRect(ctx, b.x, b.y, b.w, b.h, 8);
      ctx.fill();
      ctx.fillStyle = "#0d1117";
      ctx.font = "700 13px monospace";
      ctx.textAlign = "center";
      ctx.fillText("SHIP FEATURE", b.x + b.w / 2, b.y + b.h / 2 + 1);
      ctx.textAlign = "left";
    } else {
      const progress = 1 - slot.ticksLeft / slot.totalTicks;
      ctx.fillStyle = "rgba(255,255,255,0.1)";
      this.roundRect(ctx, s.x + 16, s.y + 78, s.w - 32, 12, 6);
      ctx.fill();
      ctx.fillStyle = def.color;
      this.roundRect(ctx, s.x + 16, s.y + 78, (s.w - 32) * progress, 12, 6);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.font = "11px monospace";
      ctx.fillText(
        `BUILDING — ${(slot.ticksLeft / TICKS_PER_SEC).toFixed(1)}s left`,
        s.x + 16,
        s.y + 112,
      );
    }
  }

  private drawShipped(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    const base = BOARD_LAYOUT.shipped;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.font = "11px monospace";
    ctx.fillText("SHIPPED · TECH DEBT", base.x, BOARD_LAYOUT.demandHeader.y);

    let y = base.y + 16;
    if (state.product.shipped.length === 0) {
      ctx.fillStyle = "rgba(255,255,255,0.25)";
      ctx.font = "12px monospace";
      ctx.fillText("Nothing shipped yet.", base.x, y);
      y += 28;
    } else {
      for (const id of state.product.shipped) {
        const def = FEATURE_DEFS[id];
        if (!def) continue;
        ctx.fillStyle = def.color;
        ctx.beginPath();
        ctx.arc(base.x + 6, y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#e6edf3";
        ctx.font = "700 12px monospace";
        ctx.fillText(`${def.name} — live`, base.x + 18, y);
        y += 26;
      }
    }

    y += 14;
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.font = "11px monospace";
    ctx.fillText(`TECH DEBT: ${state.product.techDebt}`, base.x, y);
    const debtPct = Math.min(1, state.product.techDebt / 6);
    ctx.fillStyle = "rgba(255,255,255,0.1)";
    this.roundRect(ctx, base.x, y + 12, 200, 8, 4);
    ctx.fill();
    ctx.fillStyle = "#ff7b3d";
    this.roundRect(ctx, base.x, y + 12, 200 * debtPct, 8, 4);
    ctx.fill();
    y += 44;

    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.font = "11px monospace";
    ctx.fillText("SCORE MULTIPLIER", base.x, y);
    ctx.fillStyle = "#7ac74f";
    ctx.font = "700 22px monospace";
    ctx.fillText(`x${state.product.scoreMultiplier.toFixed(2)}`, base.x, y + 24);
  }

  private drawBugs(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.font = "11px monospace";
    ctx.fillText(
      "BUG TICKETS — click one to fix it before it escapes",
      BOARD_LAYOUT.bugHeader.x,
      BOARD_LAYOUT.bugHeader.y,
    );

    if (state.product.bugs.length === 0) {
      ctx.fillStyle = "rgba(255,255,255,0.2)";
      ctx.font = "12px monospace";
      ctx.fillText("No open bugs.", 24, BOARD_LAYOUT.bugCard.y + 20);
      return;
    }

    state.product.bugs.slice(0, BOARD_LAYOUT.bugCard.maxVisible).forEach((bug, index) => {
      const r = bugCardRect(index);
      const def = FEATURE_DEFS[bug.featureId];
      const slaRatio = Math.max(0, Math.min(1, bug.ticksLeft / bug.totalTicks));
      const urgent = slaRatio < 0.35;

      ctx.fillStyle = "#241416";
      ctx.strokeStyle = urgent ? "#ff3d3d" : "rgba(255,61,61,0.55)";
      ctx.lineWidth = 2;
      this.roundRect(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#ff6b6b";
      ctx.font = "700 10px monospace";
      ctx.fillText("BUG", r.x + 12, r.y + 18);
      ctx.fillStyle = "#e6edf3";
      ctx.font = "700 12px monospace";
      ctx.fillText(def?.name ?? bug.featureId, r.x + 44, r.y + 18);

      ctx.fillStyle = "rgba(255,255,255,0.1)";
      this.roundRect(ctx, r.x + 12, r.y + 34, r.w - 24, 8, 4);
      ctx.fill();
      ctx.fillStyle = urgent ? "#ff3d3d" : "#f4a259";
      this.roundRect(ctx, r.x + 12, r.y + 34, (r.w - 24) * slaRatio, 8, 4);
      ctx.fill();

      ctx.fillStyle = urgent ? "#ff6b6b" : "rgba(255,255,255,0.5)";
      ctx.font = "10px monospace";
      ctx.fillText(
        `${(Math.max(0, bug.ticksLeft) / TICKS_PER_SEC).toFixed(1)}s to escape · click to fix`,
        r.x + 12,
        r.y + 62,
      );
    });
  }

  private drawDragGhost(ctx: CanvasRenderingContext2D, drag: BoardDragState): void {
    if (!drag.active || !drag.featureId) return;
    const def = FEATURE_DEFS[drag.featureId];
    if (!def) return;
    const w = 200;
    const h = 68;
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = "#161b24";
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2;
    this.roundRect(ctx, drag.x - w / 2, drag.y - h / 2, w, h, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = def.color;
    ctx.font = "700 12px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(def.name, drag.x, drag.y - 10);
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.font = "9.5px monospace";
    ctx.fillText("drop on the Build Slot", drag.x, drag.y + 12);
    ctx.globalAlpha = 1;
    ctx.textAlign = "left";
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}
