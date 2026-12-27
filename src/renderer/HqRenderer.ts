import type {
  BuildingInstance,
  CacheNodeSpec,
  LoadBalancerNodeSpec,
  MetaState,
} from "@/types";
import { NODE_SPECS } from "@/registries/nodes";
import {
  getBuildingSpec,
  getCacheLevel,
  getLoadBalancerLevel,
  getServerLevel,
} from "@/registries/buildings";
import {
  leagueFor,
  serverCashCap,
  serverUsersCap,
} from "@/meta/metaEngine";
import {
  PALETTE,
  drawBackdrop,
  drawVignette,
  monoFont,
  roundRectPath,
  truncateText,
  withAlpha,
} from "./palette";

export const HQ_W = 960;
export const HQ_H = 540;

export const HQ_LAYOUT = {
  resources: { x: 24, y: 20, w: 226, h: 152 },
  buildingCard: { x: 24, y: 184, w: 220, h: 274 },
  upgradeButton: { x: 36, y: 404, w: 196, h: 38 },
  grid: { x: 256, y: 208, cols: 9, rows: 5, tile: 48 },
  runShift: { x: 690, y: 20, w: 246, h: 58 },
  info: { x: 690, y: 90, w: 246, h: 172 },
  newGuild: { x: 690, y: 484, w: 246, h: 30 },
} as const;

export interface HqUiState {
  selectedId: number | null;
  drag: { buildingId: number; x: number; y: number } | null;
  newGuildArmed: boolean;
}

export interface HqFrameState {
  meta: MetaState | null;
  ui: HqUiState;
}

export function tileRect(col: number, row: number) {
  const g = HQ_LAYOUT.grid;
  return {
    x: g.x + col * g.tile,
    y: g.y + row * g.tile,
    w: g.tile,
    h: g.tile,
  };
}

export function buildingCenter(b: { x: number; y: number }) {
  const g = HQ_LAYOUT.grid;
  return {
    x: g.x + b.x * g.tile + g.tile / 2,
    y: g.y + b.y * g.tile + g.tile / 2,
  };
}

export function inHqRect(
  p: { x: number; y: number },
  r: { x: number; y: number; w: number; h: number },
): boolean {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m > 0 ? `${m}:${r.toString().padStart(2, "0")}` : `${r}s`;
}

export class HqRenderer {
  private ctx: CanvasRenderingContext2D;
  private raf = 0;
  private running = false;
  private last = 0;
  private time = 0;

  constructor(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    this.ctx = ctx;
  }

  start(getFrame: () => HqFrameState): void {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const loop = (nowMs: number) => {
      if (!this.running) return;
      const dt = Math.min(0.1, (nowMs - this.last) / 1000);
      this.last = nowMs;
      this.time += dt;
      const frame = getFrame();
      if (frame.meta) this.draw(frame.meta, frame.ui, Date.now());
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  private panel(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    border: string,
    glow = 0,
  ): void {
    ctx.save();
    if (glow > 0) {
      ctx.shadowColor = border;
      ctx.shadowBlur = glow;
    }
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, "#12203a");
    g.addColorStop(1, "#0a1324");
    ctx.fillStyle = g;
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    roundRectPath(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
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
    ctx.font = monoFont(700, 10);
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x + 10, y);
  }

  private bar(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    pct: number,
    color: string,
  ): void {
    ctx.fillStyle = "rgba(232,240,250,0.1)";
    roundRectPath(ctx, x, y, w, h, h / 2);
    ctx.fill();
    if (pct > 0) {
      ctx.fillStyle = color;
      roundRectPath(ctx, x, y, Math.max(h, w * Math.max(0, Math.min(1, pct))), h, h / 2);
      ctx.fill();
    }
  }

  private draw(meta: MetaState, ui: HqUiState, now: number): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, HQ_W, HQ_H);
    drawBackdrop(ctx, HQ_W, HQ_H, this.time);
    this.drawResources(ctx, meta);
    this.drawGrid(ctx, meta, ui, now);
    this.drawBuildingCard(ctx, meta, ui, now);
    this.drawRunShift(ctx);
    this.drawInfo(ctx, meta);
    this.drawNewGuild(ctx, ui);
    drawVignette(ctx, HQ_W, HQ_H, 0);
  }

  private drawResources(ctx: CanvasRenderingContext2D, meta: MetaState): void {
    const r = HQ_LAYOUT.resources;
    this.panel(ctx, r.x, r.y, r.w, r.h, withAlpha(PALETTE.amber, 0.55), 6);
    this.sectionLabel(ctx, r.x + 12, r.y + 16, "TREASURY", PALETTE.amber);

    const serverLvl = meta.buildings.find((b) => b.kind === "server")?.level ?? 1;
    const serverDef = getServerLevel(serverLvl);
    const cashCap = serverCashCap(meta);
    const usersCap = serverUsersCap(meta);
    const league = leagueFor(meta);

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.save();
    ctx.shadowColor = PALETTE.amber;
    ctx.shadowBlur = 10;
    ctx.fillStyle = PALETTE.amber;
    ctx.font = monoFont(800, 24);
    ctx.fillText(`$${Math.floor(meta.cash)}`, r.x + 14, r.y + 44);
    ctx.restore();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = monoFont(500, 9.5);
    ctx.textAlign = "right";
    ctx.fillText(`+$${serverDef.incomePerSec}/s idle`, r.x + r.w - 12, r.y + 46);
    ctx.textAlign = "left";
    this.bar(ctx, r.x + 14, r.y + 60, r.w - 28, 7, meta.cash / cashCap, PALETTE.amber);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = monoFont(500, 8.5);
    ctx.textAlign = "right";
    ctx.fillText(`cap $${cashCap}`, r.x + r.w - 12, r.y + 75);
    ctx.textAlign = "left";

    ctx.fillStyle = PALETTE.muted;
    ctx.font = monoFont(700, 9.5);
    ctx.fillText("USERS", r.x + 14, r.y + 94);
    ctx.textAlign = "right";
    ctx.fillStyle = PALETTE.emerald;
    ctx.font = monoFont(800, 15);
    ctx.fillText(`${Math.floor(meta.users)}`, r.x + r.w - 12, r.y + 94);
    ctx.textAlign = "left";
    this.bar(ctx, r.x + 14, r.y + 106, r.w - 28, 7, meta.users / usersCap, PALETTE.emerald);

    ctx.fillStyle = PALETTE.muted;
    ctx.font = monoFont(700, 9.5);
    ctx.fillText("TROPHIES", r.x + 14, r.y + 132);
    ctx.fillStyle = "#ffd166";
    ctx.font = monoFont(800, 14);
    ctx.fillText(`${meta.trophies}`, r.x + 76, r.y + 132);

    // league chip
    const chipW = 96;
    ctx.fillStyle = withAlpha(league.color, 0.14);
    ctx.strokeStyle = withAlpha(league.color, 0.8);
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, r.x + r.w - 12 - chipW, r.y + 121, chipW, 20, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = league.color;
    ctx.font = monoFont(700, 8.5);
    ctx.textAlign = "center";
    ctx.fillText(truncateText(league.name, 16), r.x + r.w - 12 - chipW / 2, r.y + 132);
    ctx.textAlign = "left";
  }

  private statLines(kind: BuildingInstance["kind"], level: number): [string, string][] {
    if (kind === "server") {
      const def = getServerLevel(level);
      return [
        ["capacity", `+${Math.round((def.capacityMul - 1) * 100)}%`],
        ["heat limit", `+${Math.round((def.heatMul - 1) * 100)}%`],
        ["idle income", `$${def.incomePerSec}/s`],
        ["cash cap", `$${def.cashCap}`],
        ["users cap", `${def.usersCap}`],
      ];
    }
    if (kind === "cache") {
      const def = getCacheLevel(level);
      const base = (NODE_SPECS.cache as CacheNodeSpec).capacityPerTick;
      return [["absorbs", `${(base * def.capacityMul).toFixed(2)} req/s`]];
    }
    const def = getLoadBalancerLevel(level);
    const base = (NODE_SPECS.loadBalancer as LoadBalancerNodeSpec).capacityMultiplier;
    return [["capacity", `x${(base * def.capacityMul).toFixed(2)}`]];
  }

  private drawGrid(ctx: CanvasRenderingContext2D, meta: MetaState, ui: HqUiState, now: number): void {
    const g = HQ_LAYOUT.grid;
    const w = g.cols * g.tile;
    const h = g.rows * g.tile;
    this.sectionLabel(ctx, g.x, g.y - 22, "GUILD HQ — DRAG BUILDINGS TO MOVE THEM", PALETTE.emerald);
    this.panel(ctx, g.x - 8, g.y - 8, w + 16, h + 16, "rgba(94,140,200,0.35)");

    ctx.strokeStyle = "rgba(94,140,200,0.12)";
    ctx.lineWidth = 1;
    for (let col = 0; col <= g.cols; col++) {
      ctx.beginPath();
      ctx.moveTo(g.x + col * g.tile, g.y);
      ctx.lineTo(g.x + col * g.tile, g.y + h);
      ctx.stroke();
    }
    for (let row = 0; row <= g.rows; row++) {
      ctx.beginPath();
      ctx.moveTo(g.x, g.y + row * g.tile);
      ctx.lineTo(g.x + w, g.y + row * g.tile);
      ctx.stroke();
    }

    if (ui.drag) {
      const col = Math.floor((ui.drag.x - g.x) / g.tile);
      const row = Math.floor((ui.drag.y - g.y) / g.tile);
      if (col >= 0 && col < g.cols && row >= 0 && row < g.rows) {
        const cell = tileRect(col, row);
        const occupied = meta.buildings.some(
          (b) => b.id !== ui.drag!.buildingId && b.x === col && b.y === row,
        );
        ctx.fillStyle = occupied ? "rgba(239,68,68,0.14)" : "rgba(52,211,153,0.14)";
        ctx.strokeStyle = occupied ? PALETTE.red : PALETTE.emerald;
        ctx.lineWidth = 2;
        roundRectPath(ctx, cell.x + 2, cell.y + 2, cell.w - 4, cell.h - 4, 8);
        ctx.fill();
        ctx.stroke();
      }
    }

    for (const b of meta.buildings) {
      const dragged = ui.drag?.buildingId === b.id;
      if (dragged) continue;
      this.drawBuilding(ctx, b, ui, now, 1);
    }

    if (ui.drag) {
      const dragged = meta.buildings.find((b) => b.id === ui.drag!.buildingId);
      if (dragged) {
        const ghost = { ...dragged, x: (ui.drag.x - g.x) / g.tile, y: (ui.drag.y - g.y) / g.tile };
        this.drawBuildingAt(ctx, ghost, ui, now, ui.drag.x, ui.drag.y, 0.9);
      }
    }
  }

  private drawBuilding(
    ctx: CanvasRenderingContext2D,
    b: BuildingInstance,
    ui: HqUiState,
    now: number,
    alpha: number,
  ): void {
    const p = buildingCenter(b);
    this.drawBuildingAt(ctx, b, ui, now, p.x, p.y, alpha);
  }

  private drawBuildingAt(
    ctx: CanvasRenderingContext2D,
    b: BuildingInstance,
    ui: HqUiState,
    now: number,
    cx: number,
    cy: number,
    alpha: number,
  ): void {
    const spec = getBuildingSpec(b.kind);
    const selected = ui.selectedId === b.id && ui.drag === null;
    const size = b.kind === "server" ? 40 : 36;
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 4);

    ctx.save();
    ctx.globalAlpha = alpha;

    if (selected) {
      ctx.save();
      ctx.shadowColor = spec.color;
      ctx.shadowBlur = 12 + pulse * 8;
      ctx.strokeStyle = withAlpha(spec.color, 0.9);
      ctx.lineWidth = 2;
      roundRectPath(ctx, cx - 22, cy - 22, 44, 44, 10);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.shadowColor = spec.color;
    ctx.shadowBlur = 8;
    const grad = ctx.createLinearGradient(cx, cy - size / 2, cx, cy + size / 2);
    grad.addColorStop(0, "#16233c");
    grad.addColorStop(1, "#0b1526");
    ctx.fillStyle = grad;
    ctx.strokeStyle = spec.color;
    ctx.lineWidth = 2.5;
    roundRectPath(ctx, cx - size / 2, cy - size / 2, size, size, 9);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    this.drawGlyph(ctx, b.kind, cx, cy, spec.color);

    // level badge
    ctx.fillStyle = spec.color;
    ctx.beginPath();
    ctx.arc(cx + size / 2 - 3, cy - size / 2 + 3, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0b1020";
    ctx.font = monoFont(800, 8.5);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${b.level}`, cx + size / 2 - 3, cy - size / 2 + 3.5);

    // label
    ctx.fillStyle = spec.color;
    ctx.font = monoFont(700, 8);
    const shortLabel =
      b.kind === "server" ? "SERVER HQ" : b.kind === "cache" ? "CACHE" : "BALANCER";
    ctx.fillText(shortLabel, cx, cy + size / 2 + 8);

    // upgrade progress
    if (b.upgradeEndsAt !== null && b.upgradeStartedAt !== null) {
      const total = Math.max(1, b.upgradeEndsAt - b.upgradeStartedAt);
      const pct = 1 - Math.max(0, (b.upgradeEndsAt - now) / total);
      this.bar(ctx, cx - 20, cy + size / 2 - 2, 40, 5, pct, PALETTE.amber);
      ctx.fillStyle = PALETTE.amber;
      ctx.font = monoFont(700, 7.5);
      ctx.fillText(
        formatDuration((b.upgradeEndsAt - now) / 1000),
        cx,
        cy + size / 2 + 20,
      );
    }

    ctx.restore();
  }

  private drawGlyph(
    ctx: CanvasRenderingContext2D,
    kind: BuildingInstance["kind"],
    cx: number,
    cy: number,
    color: string,
  ): void {
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    if (kind === "cache") {
      for (let i = -1; i <= 1; i++) {
        roundRectPath(ctx, cx - 9, cy + i * 5 - 1.7, 18, 3.4, 1.7);
        ctx.fill();
      }
    } else if (kind === "loadBalancer") {
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy);
      ctx.lineTo(cx - 2, cy);
      ctx.lineTo(cx + 2, cy - 7);
      ctx.lineTo(cx + 8, cy - 7);
      ctx.moveTo(cx - 2, cy);
      ctx.lineTo(cx + 2, cy + 7);
      ctx.lineTo(cx + 8, cy + 7);
      ctx.stroke();
    } else {
      // server tower glyph: stacked bays with LEDs
      roundRectPath(ctx, cx - 9, cy - 10, 18, 8, 2);
      ctx.stroke();
      roundRectPath(ctx, cx - 9, cy + 2, 18, 8, 2);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(cx - 5, cy - 6, 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx - 5, cy + 6, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawBuildingCard(
    ctx: CanvasRenderingContext2D,
    meta: MetaState,
    ui: HqUiState,
    now: number,
  ): void {
    const c = HQ_LAYOUT.buildingCard;
    const b = meta.buildings.find((x) => x.id === ui.selectedId) ?? null;

    if (!b) {
      this.panel(ctx, c.x, c.y, c.w, c.h, "rgba(94,140,200,0.35)");
      this.sectionLabel(ctx, c.x + 12, c.y + 16, "BUILDING", PALETTE.muted);
      ctx.fillStyle = "rgba(232,240,250,0.4)";
      ctx.font = monoFont(500, 11);
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("Select a building on", c.x + 16, c.y + 100);
      ctx.fillText("the base to inspect", c.x + 16, c.y + 118);
      ctx.fillText("and upgrade it.", c.x + 16, c.y + 136);
      return;
    }

    const spec = getBuildingSpec(b.kind);
    this.panel(ctx, c.x, c.y, c.w, c.h, withAlpha(spec.color, 0.7), 6);
    this.sectionLabel(
      ctx,
      c.x + 12,
      c.y + 16,
      `${spec.name.toUpperCase()} · L${b.level}`,
      spec.color,
    );

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(232,240,250,0.55)";
    ctx.font = monoFont(400, 9.5);
    ctx.fillText(truncateText(spec.description, 34), c.x + 14, c.y + 36);
    ctx.fillText(truncateText(spec.description.slice(34), 34), c.x + 14, c.y + 50);

    let y = c.y + 76;
    for (const [label, value] of this.statLines(b.kind, b.level)) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = monoFont(500, 10);
      ctx.textAlign = "left";
      ctx.fillText(label, c.x + 16, y);
      ctx.textAlign = "right";
      ctx.fillStyle = PALETTE.text;
      ctx.font = monoFont(700, 10);
      ctx.fillText(value, c.x + c.w - 16, y);
      y += 18;
    }

    const maxed = b.level >= spec.maxLevel;
    const upgrading = b.upgradeEndsAt !== null;
    const nextDef = maxed ? null : spec.levels[b.level];

    if (upgrading && b.upgradeEndsAt !== null && b.upgradeStartedAt !== null) {
      const total = Math.max(1, b.upgradeEndsAt - b.upgradeStartedAt);
      const pct = 1 - Math.max(0, (b.upgradeEndsAt - now) / total);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = monoFont(700, 10);
      ctx.textAlign = "left";
      ctx.fillText("UPGRADING", c.x + 16, c.y + 186);
      ctx.textAlign = "right";
      ctx.fillStyle = PALETTE.amber;
      ctx.fillText(
        formatDuration((b.upgradeEndsAt - now) / 1000),
        c.x + c.w - 16,
        c.y + 186,
      );
      this.bar(ctx, c.x + 16, c.y + 198, c.w - 32, 10, pct, PALETTE.amber);
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(232,240,250,0.4)";
      ctx.font = monoFont(500, 9);
      ctx.fillText("Keeps counting while you are away.", c.x + 16, c.y + 222);
    } else if (maxed) {
      ctx.fillStyle = PALETTE.emerald;
      ctx.font = monoFont(700, 11);
      ctx.textAlign = "left";
      ctx.fillText("MAX LEVEL — fully upgraded", c.x + 16, c.y + 196);
    } else if (nextDef) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = monoFont(500, 9.5);
      ctx.textAlign = "left";
      ctx.fillText(
        `Next L${b.level + 1} · ${formatDuration(nextDef.upgradeTimeSec)}`,
        c.x + 16,
        c.y + 186,
      );
      const nextStats = this.statLines(b.kind, b.level + 1);
      ctx.fillStyle = "rgba(232,240,250,0.5)";
      ctx.font = monoFont(500, 9);
      ctx.fillText(
        truncateText(
          nextStats.map(([k, v]) => `${k} ${v}`).join(" · "),
          36,
        ),
        c.x + 16,
        c.y + 202,
      );

      const btn = HQ_LAYOUT.upgradeButton;
      const affordable = meta.cash >= nextDef.cost;
      ctx.save();
      if (affordable) {
        ctx.shadowColor = spec.color;
        ctx.shadowBlur = 10;
      }
      const g = ctx.createLinearGradient(btn.x, btn.y, btn.x, btn.y + btn.h);
      if (affordable) {
        g.addColorStop(0, spec.color);
        g.addColorStop(1, withAlpha(spec.color, 0.72));
      } else {
        g.addColorStop(0, "#27324a");
        g.addColorStop(1, "#1c2638");
      }
      ctx.fillStyle = g;
      roundRectPath(ctx, btn.x, btn.y, btn.w, btn.h, 9);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = affordable ? "#0b1020" : PALETTE.muted;
      ctx.font = monoFont(800, 13);
      ctx.textAlign = "center";
      ctx.fillText(
        affordable ? `UPGRADE — $${nextDef.cost}` : `NEED $${nextDef.cost - Math.floor(meta.cash)} MORE`,
        btn.x + btn.w / 2,
        btn.y + btn.h / 2 + 1,
      );
      ctx.textAlign = "left";
    }
  }

  private drawRunShift(ctx: CanvasRenderingContext2D): void {
    const b = HQ_LAYOUT.runShift;
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 3);
    ctx.save();
    ctx.shadowColor = PALETTE.cyan;
    ctx.shadowBlur = 14 + pulse * 8;
    const g = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
    g.addColorStop(0, "#22d3ee");
    g.addColorStop(1, "#34d399");
    ctx.fillStyle = g;
    roundRectPath(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#041018";
    ctx.font = monoFont(800, 18);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("RUN SHIFT", b.x + b.w / 2, b.y + 24);
    ctx.font = monoFont(600, 9);
    ctx.fillText("60s defense — earn cash & trophies", b.x + b.w / 2, b.y + 44);
    ctx.textAlign = "left";
  }

  private drawInfo(ctx: CanvasRenderingContext2D, meta: MetaState): void {
    const p = HQ_LAYOUT.info;
    this.panel(ctx, p.x, p.y, p.w, p.h, "rgba(94,140,200,0.35)");
    this.sectionLabel(ctx, p.x + 12, p.y + 16, "HOW YOUR BASE FIGHTS", PALETTE.cyan);

    const serverLvl = meta.buildings.find((b) => b.kind === "server")?.level ?? 1;
    const serverDef = getServerLevel(serverLvl);
    const league = leagueFor(meta);
    const hasCache = meta.buildings.some((b) => b.kind === "cache");
    const hasLb = meta.buildings.some((b) => b.kind === "loadBalancer");

    const lines = [
      `${hasCache ? "•" : "○"} Cache ${hasCache ? "auto-deploys on the pipe" : "not owned"}`,
      `${hasLb ? "•" : "○"} Load Balancer ${hasLb ? "auto-deploys on the pipe" : "not owned"}`,
      `• Server L${serverLvl}: capacity +${Math.round((serverDef.capacityMul - 1) * 100)}%, heat +${Math.round((serverDef.heatMul - 1) * 100)}%`,
      `• Idle income $${serverDef.incomePerSec}/s · cap $${serverDef.cashCap}`,
      `• Upgrades keep counting offline`,
      `• League: ${league.name} (${meta.trophies} trophies)`,
      `• Shifts: ${meta.shiftsPlayed} played · best score ${Math.round(meta.bestScore)}`,
    ];
    ctx.font = monoFont(500, 9.5);
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    lines.forEach((line, i) => {
      ctx.fillStyle = i < 2 ? (i === 0 ? (hasCache ? PALETTE.emerald : PALETTE.muted) : hasLb ? PALETTE.amber : PALETTE.muted) : "rgba(232,240,250,0.55)";
      ctx.fillText(truncateText(line, 40), p.x + 12, p.y + 42 + i * 19);
    });
  }

  private drawNewGuild(ctx: CanvasRenderingContext2D, ui: HqUiState): void {
    const b = HQ_LAYOUT.newGuild;
    const armed = ui.newGuildArmed;
    ctx.fillStyle = armed ? withAlpha(PALETTE.red, 0.15) : "rgba(12,18,30,0.7)";
    ctx.strokeStyle = armed ? withAlpha(PALETTE.red, 0.8) : "rgba(94,140,200,0.35)";
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, b.x, b.y, b.w, b.h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = armed ? PALETTE.red : PALETTE.muted;
    ctx.font = monoFont(700, 9.5);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      armed ? "CLICK AGAIN TO RESET THE GUILD" : "NEW GUILD (RESET SAVE)",
      b.x + b.w / 2,
      b.y + b.h / 2 + 1,
    );
    ctx.textAlign = "left";
  }
}

export function hqBuildingAt(meta: MetaState, p: { x: number; y: number }): BuildingInstance | null {
  const g = HQ_LAYOUT.grid;
  for (const b of meta.buildings) {
    const c = buildingCenter(b);
    if (Math.abs(p.x - c.x) <= g.tile / 2 + 4 && Math.abs(p.y - c.y) <= g.tile / 2 + 4) {
      return b;
    }
  }
  return null;
}

export function hqTileAt(p: { x: number; y: number }): { col: number; row: number } | null {
  const g = HQ_LAYOUT.grid;
  const col = Math.floor((p.x - g.x) / g.tile);
  const row = Math.floor((p.y - g.y) / g.tile);
  if (col < 0 || col >= g.cols || row < 0 || row >= g.rows) return null;
  return { col, row };
}
