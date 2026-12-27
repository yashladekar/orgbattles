import type { FeatureDef, SimulationState } from "@/types";
import { FEATURE_DEFS } from "@/registries/features";
import { TICKS_PER_SEC } from "@/simulation/constants";
import {
  PALETTE,
  drawBackdrop,
  drawVignette,
  monoFont,
  roundRectPath,
  truncateText,
  withAlpha,
} from "./palette";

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

function statParts(def: FeatureDef): Array<[string, string]> {
  return [
    [`+${Math.round(def.trafficBoost * 100)}% traffic`, PALETTE.cyan],
    [`x${def.scoreMultiplier} score`, PALETTE.emerald],
    [`+${def.techDebt} debt`, PALETTE.amber],
  ];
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
    drawBackdrop(ctx, BOARD_W, BOARD_H, this.time);
    this.drawDemands(ctx, state, drag);
    this.drawSlot(ctx, state);
    this.drawShipped(ctx, state);
    this.drawBugs(ctx, state);
    this.drawDragGhost(ctx, drag);
    const surgePulse =
      state.wave.intensity > 1.5 && state.phase === "running"
        ? 0.6 + 0.4 * Math.sin(this.time * 4)
        : 0;
    drawVignette(ctx, BOARD_W, BOARD_H, surgePulse);
  }

  private sectionLabel(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    text: string,
    color: string,
  ): void {
    ctx.fillStyle = color;
    roundRectPath(ctx, x, y - 6, 4, 12, 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = monoFont(700, 10.5);
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x + 10, y);
  }

  private drawSegments(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    parts: Array<[string, string]>,
    font: string,
  ): void {
    ctx.font = font;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    let cx = x;
    parts.forEach(([text, color], i) => {
      if (i > 0) {
        ctx.fillStyle = "rgba(232,240,250,0.25)";
        ctx.fillText("·", cx, y);
        cx += ctx.measureText("·").width + 4;
      }
      ctx.fillStyle = color;
      ctx.fillText(text, cx, y);
      cx += ctx.measureText(text).width + 4;
    });
  }

  private drawDemands(
    ctx: CanvasRenderingContext2D,
    state: SimulationState,
    drag: BoardDragState,
  ): void {
    this.sectionLabel(ctx, BOARD_LAYOUT.demandHeader.x, BOARD_LAYOUT.demandHeader.y, "CUSTOMER DEMAND — drag a card to build", PALETTE.violet);

    const demands = state.product.demands;
    if (demands.length === 0) {
      ctx.fillStyle = "rgba(232,240,250,0.28)";
      ctx.font = monoFont(500, 12);
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("Waiting for the next customer demand...", 24, BOARD_LAYOUT.demandCard.y + 30);
      return;
    }

    demands.slice(0, BOARD_LAYOUT.demandCard.maxVisible).forEach((demand, index) => {
      const def = FEATURE_DEFS[demand.featureId];
      if (!def) return;
      const r = demandCardRect(index);
      const beingDragged = drag.active && drag.featureId === demand.featureId;

      ctx.save();
      ctx.globalAlpha = beingDragged ? 0.28 : 1;
      ctx.shadowColor = def.color;
      ctx.shadowBlur = 8;
      const g = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
      g.addColorStop(0, "#131f36");
      g.addColorStop(1, "#0c1526");
      ctx.fillStyle = g;
      ctx.strokeStyle = def.color;
      ctx.lineWidth = 2;
      roundRectPath(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = def.color;
      roundRectPath(ctx, r.x + 3, r.y + 10, 4, r.h - 20, 2);
      ctx.fill();

      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = PALETTE.text;
      ctx.font = monoFont(700, 13);
      ctx.fillText(def.name, r.x + 16, r.y + 15);
      ctx.fillStyle = "rgba(232,240,250,0.62)";
      ctx.font = monoFont(400, 10.5);
      ctx.fillText(truncateText(def.demandText, 34), r.x + 16, r.y + 31);
      this.drawSegments(ctx, r.x + 16, r.y + 47, statParts(def), monoFont(500, 9.5));
      ctx.fillStyle = "rgba(232,240,250,0.35)";
      ctx.font = monoFont(500, 9.5);
      ctx.fillText(`build ${(def.buildTicks / TICKS_PER_SEC).toFixed(0)}s`, r.x + 16, r.y + 63);
    });
  }

  private drawSlot(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    const s = BOARD_LAYOUT.slot;
    this.sectionLabel(ctx, s.x, BOARD_LAYOUT.demandHeader.y, "BUILD SLOT", PALETTE.violet);

    const slot = state.product.buildSlots[0] ?? null;

    if (!slot) {
      ctx.save();
      ctx.strokeStyle = "rgba(167,139,250,0.35)";
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 7]);
      roundRectPath(ctx, s.x, s.y, s.w, s.h, 12);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = "rgba(232,240,250,0.3)";
      ctx.font = monoFont(500, 12);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Drop a demand card here", s.x + s.w / 2, s.y + s.h / 2);
      ctx.textAlign = "left";
      return;
    }

    const def = FEATURE_DEFS[slot.featureId];
    if (!def) return;
    const ready = slot.ticksLeft <= 0;
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 6);

    ctx.save();
    if (ready) {
      ctx.shadowColor = PALETTE.emerald;
      ctx.shadowBlur = 14 + pulse * 10;
    } else {
      ctx.shadowColor = def.color;
      ctx.shadowBlur = 8;
    }
    const g = ctx.createLinearGradient(s.x, s.y, s.x, s.y + s.h);
    g.addColorStop(0, "#131f36");
    g.addColorStop(1, "#0b1425");
    ctx.fillStyle = g;
    ctx.strokeStyle = ready ? withAlpha(PALETTE.emerald, 0.65 + 0.35 * pulse) : def.color;
    ctx.lineWidth = ready ? 3 : 2;
    roundRectPath(ctx, s.x, s.y, s.w, s.h, 12);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = def.color;
    roundRectPath(ctx, s.x + 3, s.y + 16, 4, s.h - 32, 2);
    ctx.fill();

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = PALETTE.text;
    ctx.font = monoFont(700, 14);
    ctx.fillText(def.name, s.x + 18, s.y + 24);
    this.drawSegments(ctx, s.x + 18, s.y + 44, statParts(def), monoFont(500, 9.5));

    if (ready) {
      ctx.fillStyle = PALETTE.emerald;
      ctx.font = monoFont(700, 11.5);
      ctx.fillText("READY TO SHIP — ship now or wait", s.x + 18, s.y + 88);
      const b = BOARD_LAYOUT.shipButton;
      ctx.save();
      ctx.shadowColor = PALETTE.violet;
      ctx.shadowBlur = 12 + pulse * 6;
      const bg = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
      bg.addColorStop(0, "#b9a4ff");
      bg.addColorStop(1, "#8b6cf6");
      ctx.fillStyle = bg;
      roundRectPath(ctx, b.x, b.y, b.w, b.h, 9);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#0b1020";
      ctx.font = monoFont(700, 13);
      ctx.textAlign = "center";
      ctx.fillText("SHIP FEATURE", b.x + b.w / 2, b.y + b.h / 2 + 1);
      ctx.textAlign = "left";
    } else {
      const progress = 1 - slot.ticksLeft / slot.totalTicks;
      ctx.fillStyle = "rgba(232,240,250,0.1)";
      roundRectPath(ctx, s.x + 18, s.y + 78, s.w - 36, 12, 6);
      ctx.fill();
      ctx.save();
      ctx.shadowColor = def.color;
      ctx.shadowBlur = 8;
      ctx.fillStyle = def.color;
      roundRectPath(ctx, s.x + 18, s.y + 78, Math.max(12, (s.w - 36) * progress), 12, 6);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = "rgba(232,240,250,0.55)";
      ctx.font = monoFont(500, 11);
      ctx.fillText(
        `BUILDING — ${(slot.ticksLeft / TICKS_PER_SEC).toFixed(1)}s left`,
        s.x + 18,
        s.y + 112,
      );
    }
  }

  private drawShipped(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    const base = BOARD_LAYOUT.shipped;
    this.sectionLabel(ctx, base.x, BOARD_LAYOUT.demandHeader.y, "SHIPPED · TECH DEBT", PALETTE.emerald);

    let y = base.y + 18;
    if (state.product.shipped.length === 0) {
      ctx.fillStyle = "rgba(232,240,250,0.28)";
      ctx.font = monoFont(500, 12);
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("Nothing shipped yet.", base.x, y);
      y += 28;
    } else {
      for (const id of state.product.shipped) {
        const def = FEATURE_DEFS[id];
        if (!def) continue;
        ctx.save();
        ctx.shadowColor = def.color;
        ctx.shadowBlur = 8;
        ctx.fillStyle = withAlpha(def.color, 0.14);
        ctx.strokeStyle = withAlpha(def.color, 0.8);
        ctx.lineWidth = 1.5;
        roundRectPath(ctx, base.x, y - 11, 250, 24, 12);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = def.color;
        ctx.beginPath();
        ctx.arc(base.x + 14, y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PALETTE.text;
        ctx.font = monoFont(700, 11.5);
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(`${def.name} — live`, base.x + 26, y + 1);
        y += 32;
      }
    }

    y += 14;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = monoFont(700, 10.5);
    ctx.fillText(`TECH DEBT: ${state.product.techDebt}`, base.x, y);
    const debtSegs = 6;
    const debtFilled = Math.min(debtSegs, state.product.techDebt);
    const segW = 30;
    for (let i = 0; i < debtSegs; i++) {
      ctx.fillStyle = i < debtFilled ? PALETTE.amber : "rgba(232,240,250,0.09)";
      roundRectPath(ctx, base.x + i * (segW + 4), y + 12, segW, 8, 3);
      ctx.fill();
    }
    y += 46;

    ctx.fillStyle = PALETTE.muted;
    ctx.font = monoFont(700, 10.5);
    ctx.fillText("SCORE MULTIPLIER", base.x, y);
    ctx.save();
    ctx.shadowColor = PALETTE.emerald;
    ctx.shadowBlur = 10;
    ctx.fillStyle = PALETTE.emerald;
    ctx.font = monoFont(800, 24);
    ctx.fillText(`x${state.product.scoreMultiplier.toFixed(2)}`, base.x, y + 26);
    ctx.restore();
  }

  private drawBugs(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    this.sectionLabel(ctx, BOARD_LAYOUT.bugHeader.x, BOARD_LAYOUT.bugHeader.y, "BUG TICKETS — click one to fix before it escapes", PALETTE.red);

    if (state.product.bugs.length === 0) {
      ctx.fillStyle = "rgba(232,240,250,0.25)";
      ctx.font = monoFont(500, 12);
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("No open bugs.", 24, BOARD_LAYOUT.bugCard.y + 20);
      return;
    }

    const pulse = 0.5 + 0.5 * Math.sin(this.time * 8);
    state.product.bugs.slice(0, BOARD_LAYOUT.bugCard.maxVisible).forEach((bug, index) => {
      const r = bugCardRect(index);
      const def = FEATURE_DEFS[bug.featureId];
      const slaRatio = Math.max(0, Math.min(1, bug.ticksLeft / bug.totalTicks));
      const urgent = slaRatio < 0.35;

      ctx.save();
      ctx.shadowColor = PALETTE.red;
      ctx.shadowBlur = urgent ? 10 + pulse * 10 : 6;
      ctx.fillStyle = "#221019";
      ctx.strokeStyle = urgent ? withAlpha(PALETTE.red, 0.6 + 0.4 * pulse) : withAlpha(PALETTE.red, 0.55);
      ctx.lineWidth = urgent ? 2.5 : 2;
      roundRectPath(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // BUG tag
      ctx.fillStyle = PALETTE.red;
      roundRectPath(ctx, r.x + 12, r.y + 10, 32, 15, 4);
      ctx.fill();
      ctx.fillStyle = "#1b060a";
      ctx.font = monoFont(800, 9);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("BUG", r.x + 28, r.y + 18);
      ctx.textAlign = "left";
      ctx.fillStyle = PALETTE.text;
      ctx.font = monoFont(700, 12);
      ctx.fillText(def?.name ?? bug.featureId, r.x + 52, r.y + 18);

      ctx.fillStyle = "rgba(232,240,250,0.1)";
      roundRectPath(ctx, r.x + 12, r.y + 36, r.w - 24, 8, 4);
      ctx.fill();
      ctx.fillStyle = urgent ? PALETTE.red : PALETTE.amber;
      roundRectPath(ctx, r.x + 12, r.y + 36, (r.w - 24) * slaRatio, 8, 4);
      ctx.fill();

      ctx.fillStyle = urgent ? PALETTE.red : "rgba(232,240,250,0.55)";
      ctx.font = monoFont(500, 10);
      ctx.fillText(
        `${(Math.max(0, bug.ticksLeft) / TICKS_PER_SEC).toFixed(1)}s to escape · click to fix`,
        r.x + 12,
        r.y + 64,
      );
    });
  }

  private drawDragGhost(ctx: CanvasRenderingContext2D, drag: BoardDragState): void {
    if (!drag.active || !drag.featureId) return;
    const def = FEATURE_DEFS[drag.featureId];
    if (!def) return;
    const w = 200;
    const h = 68;
    ctx.save();
    ctx.translate(drag.x, drag.y);
    ctx.rotate(-0.05);
    ctx.shadowColor = def.color;
    ctx.shadowBlur = 24;
    ctx.fillStyle = "#101b30";
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2;
    roundRectPath(ctx, -w / 2, -h / 2, w, h, 10);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = def.color;
    ctx.font = monoFont(700, 12);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(def.name, 0, -10);
    ctx.fillStyle = "rgba(232,240,250,0.55)";
    ctx.font = monoFont(500, 9.5);
    ctx.fillText("drop on the Build Slot", 0, 12);
    ctx.restore();
  }
}
