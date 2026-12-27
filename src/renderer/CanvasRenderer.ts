import type { PlaceableNodeKind, SimulationState } from "@/types";
import { NODE_SPECS } from "@/registries/nodes";
import type { EventBus } from "@/simulation/events";
import type { DragState } from "./input";

export const W = 960;
export const H = 540;

export const LAYOUT = {
  pipe: { x0: 130, x1: 830, y: 300 },
  source: { x: 35, y: 262, w: 95, h: 76 },
  server: { x: 458, y: 258, w: 112, h: 84 },
  sink: { x: 830, y: 262, w: 95, h: 76 },
  placedNodes: { cache: 0.35, loadBalancer: 0.47 },
  tray: { y: 468, h: 56, cards: [{ x: 150, kind: "cache" }, { x: 420, kind: "loadBalancer" }] },
} as const;

const PIPE_RANGE = 730; // x1 - x0

export function progressToPoint(progress: number): { x: number; y: number } {
  return { x: LAYOUT.pipe.x0 + progress * PIPE_RANGE, y: LAYOUT.pipe.y };
}

interface Effect {
  x: number;
  y: number;
  ttl: number;
  kind: "fail" | "absorb";
}

export function heatColor(t: number): string {
  const stops: Array<[number, [number, number, number]]> = [
    [0.0, [107, 199, 107]],
    [0.6, [255, 210, 63]],
    [0.85, [255, 123, 61]],
    [1.0, [255, 61, 61]],
  ];
  for (let i = 0; i < stops.length - 1; i++) {
    const [t0, c0] = stops[i];
    const [t1, c1] = stops[i + 1];
    if (t >= t0 && t <= t1) {
      const k = (t - t0) / (t1 - t0);
      const r = Math.round(c0[0] + (c1[0] - c0[0]) * k);
      const g = Math.round(c0[1] + (c1[1] - c0[1]) * k);
      const b = Math.round(c0[2] + (c1[2] - c0[2]) * k);
      return `rgb(${r},${g},${b})`;
    }
  }
  return "rgb(255,61,61)";
}

export class CanvasRenderer {
  private ctx: CanvasRenderingContext2D;
  private effects: Effect[] = [];
  private unsubscribers: Array<() => void> = [];
  private lastDraw = 0;
  private time = 0;

  constructor(private canvas: HTMLCanvasElement, events: EventBus) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    this.ctx = ctx;

    this.unsubscribers.push(
      events.on("PACKET_FAILED", (e) => {
        const p = progressToPoint(e.progress);
        this.pushEffect({ x: p.x, y: p.y, ttl: 0.5, kind: "fail" });
      }),
      events.on("PACKET_ABSORBED", (e) => {
        const p = progressToPoint(e.progress);
        this.pushEffect({ x: p.x, y: p.y, ttl: 0.45, kind: "absorb" });
      }),
    );
  }

  resetEffects(): void {
    this.effects = [];
  }

  private pushEffect(effect: Effect): void {
    if (this.effects.length > 150) this.effects.shift();
    this.effects.push(effect);
  }

  destroy(): void {
    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];
  }

  draw(state: SimulationState, drag: DragState): void {
    const now = performance.now();
    const dt = Math.min(0.1, (now - this.lastDraw) / 1000);
    this.lastDraw = now;
    this.time += dt;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, W, H);
    this.drawBackground(ctx);
    this.drawPipe(ctx, state);
    this.drawSource(ctx, state);
    this.drawServer(ctx, state);
    this.drawSink(ctx, state);
    this.drawPlacedNodes(ctx, state);
    this.drawPackets(ctx, state);
    this.drawEffects(ctx, dt);
    this.drawTray(ctx, state, drag);
  }

  private drawBackground(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = "#0d1117";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(255,255,255,0.04)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
  }

  private drawPipe(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    const { x0, x1, y } = LAYOUT.pipe;
    const surge = state.wave.intensity > 1.5;
    ctx.strokeStyle = surge ? "rgba(255,123,61,0.35)" : "rgba(255,255,255,0.12)";
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x1, y);
    ctx.stroke();

    ctx.strokeStyle = "#1c2330";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x1, y);
    ctx.stroke();
  }

  private drawSource(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    const s = LAYOUT.source;
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 6) * state.wave.intensity;
    this.drawBox(ctx, s.x, s.y, s.w, s.h, "rgba(91,141,214,0.15)", "rgba(91,141,214,0.6)");
    ctx.fillStyle = `rgba(91,141,214,${0.35 + 0.3 * pulse})`;
    ctx.font = "700 15px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("TRAFFIC", s.x + s.w / 2, s.y + s.h / 2 - 8);
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.font = "10px monospace";
    ctx.fillText("packets in", s.x + s.w / 2, s.y + s.h / 2 + 12);
  }

  private drawServer(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    const s = LAYOUT.server;
    const heatRatio = state.server.heat / 100;
    const color = state.server.crashed ? "#555555" : heatColor(heatRatio);
    const border = state.server.onFire ? "#ff3d3d" : color;
    const glow = state.server.onFire ? 24 : heatRatio > 0.7 ? 14 : 0;
    if (glow > 0) {
      ctx.shadowColor = border;
      ctx.shadowBlur = glow;
    }
    this.drawBox(ctx, s.x, s.y, s.w, s.h, "rgba(20,26,36,0.95)", border);
    ctx.shadowBlur = 0;

    ctx.fillStyle = state.server.crashed ? "#888888" : "#ffffff";
    ctx.font = "700 14px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(state.server.crashed ? "CRASHED" : state.server.onFire ? "ON FIRE!" : "SERVER", s.x + s.w / 2, s.y + s.h / 2 - 14);

    // heat bar inside the box
    ctx.fillStyle = "rgba(255,255,255,0.1)";
    ctx.fillRect(s.x + 14, s.y + s.h - 24, s.w - 28, 8);
    ctx.fillStyle = color;
    ctx.fillRect(s.x + 14, s.y + s.h - 24, (s.w - 28) * Math.min(1, heatRatio), 8);

    if (state.server.onFire) {
      this.drawFlames(ctx, s);
    } else if (heatRatio > 0.7 && !state.server.crashed) {
      this.drawSmoke(ctx, s);
    }
  }

  private drawSmoke(ctx: CanvasRenderingContext2D, s: { x: number; y: number; w: number; h: number }): void {
    for (let i = 0; i < 4; i++) {
      const phase = (this.time * 1.4 + i * 0.33) % 1;
      const x = s.x + 18 + ((i * 29 + this.time * 8) % (s.w - 36));
      const y = s.y - 6 - phase * 42;
      ctx.fillStyle = `rgba(160,160,170,${0.35 * (1 - phase)})`;
      ctx.beginPath();
      ctx.arc(x, y, 3 + phase * 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawFlames(ctx: CanvasRenderingContext2D, s: { x: number; y: number; w: number; h: number }): void {
    for (let i = 0; i < 5; i++) {
      const x = s.x + 8 + ((i * 24 + this.time * 20) % (s.w - 16));
      const h = 12 + 10 * Math.abs(Math.sin(this.time * 9 + i * 1.7));
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,123,61,0.85)" : "rgba(255,210,63,0.85)";
      ctx.beginPath();
      ctx.moveTo(x - 7, s.y);
      ctx.quadraticCurveTo(x, s.y - h * 1.7, x + 7, s.y);
      ctx.fill();
    }
  }

  private drawSink(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    const s = LAYOUT.sink;
    this.drawBox(ctx, s.x, s.y, s.w, s.h, "rgba(122,199,79,0.12)", "rgba(122,199,79,0.6)");
    ctx.fillStyle = "#7ac74f";
    ctx.font = "700 15px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("USERS", s.x + s.w / 2, s.y + s.h / 2 - 8);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "12px monospace";
    ctx.fillText(`${state.resources.usersServed}`, s.x + s.w / 2, s.y + s.h / 2 + 12);
  }

  private drawPlacedNodes(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    for (const node of state.nodes) {
      if (node.kind === "server") continue;
      const spec = NODE_SPECS[node.kind];
      const p = progressToPoint(LAYOUT.placedNodes[node.kind as PlaceableNodeKind]);
      ctx.fillStyle = spec.color;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 20);
      ctx.lineTo(p.x + 16, p.y);
      ctx.lineTo(p.x, p.y + 20);
      ctx.lineTo(p.x - 16, p.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.4)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#0d1117";
      ctx.font = "700 8px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(spec.name.toUpperCase(), p.x, p.y - 26);
    }
  }

  private drawPackets(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    for (const packet of state.packets) {
      const p = progressToPoint(packet.progress);
      ctx.fillStyle = packet.kind === "repeat" ? "#b39df8" : "#7ac74f";
      ctx.beginPath();
      ctx.arc(p.x, p.y, packet.kind === "repeat" ? 4.5 : 4, 0, Math.PI * 2);
      ctx.fill();
      if (packet.status === "processing") {
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 10 + packet.id);
        ctx.strokeStyle = `rgba(255,210,63,${0.4 + 0.4 * pulse})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 9 + pulse * 4, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  private drawEffects(ctx: CanvasRenderingContext2D, dt: number): void {
    const remaining: Effect[] = [];
    for (const effect of this.effects) {
      effect.ttl -= dt;
      if (effect.ttl <= 0) continue;
      const alpha = effect.ttl / 0.5;
      if (effect.kind === "fail") {
        ctx.strokeStyle = `rgba(255,61,61,${alpha})`;
        ctx.lineWidth = 2.5;
        const r = 10 + (0.5 - effect.ttl) * 16;
        ctx.beginPath();
        ctx.moveTo(effect.x - r, effect.y - r);
        ctx.lineTo(effect.x + r, effect.y + r);
        ctx.moveTo(effect.x + r, effect.y - r);
        ctx.lineTo(effect.x - r, effect.y + r);
        ctx.stroke();
      } else {
        ctx.strokeStyle = `rgba(122,199,79,${alpha})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(effect.x, effect.y, 8 + (0.45 - effect.ttl) * 18, 0, Math.PI * 2);
        ctx.stroke();
      }
      remaining.push(effect);
    }
    this.effects = remaining;
  }

  private drawTray(ctx: CanvasRenderingContext2D, state: SimulationState, drag: DragState): void {
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath();
    ctx.moveTo(0, LAYOUT.tray.y - 14);
    ctx.lineTo(W, LAYOUT.tray.y - 14);
    ctx.stroke();

    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.font = "11px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("ARCHITECT — drag a node onto the pipe:", 24, LAYOUT.tray.y - 6);

    for (const card of LAYOUT.tray.cards) {
      const kind = card.kind;
      const spec = NODE_SPECS[kind];
      const placed = state.nodes.some((n) => n.kind === kind);
      const dragging = drag.active && drag.kind === kind;
      const w = 240;
      const x = card.x;
      const y = LAYOUT.tray.y + 8;
      const alpha = placed ? 0.35 : dragging ? 1 : 0.85;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = placed ? "#22262e" : "#161b24";
      ctx.strokeStyle = placed ? "rgba(255,255,255,0.15)" : spec.color;
      ctx.lineWidth = 2;
      this.roundRect(ctx, x, y, w, LAYOUT.tray.h, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = placed ? "rgba(255,255,255,0.4)" : spec.color;
      ctx.font = "700 12px monospace";
      ctx.textAlign = "left";
      ctx.fillText(placed ? `${spec.name} (ON PIPE)` : spec.name, x + 12, y + 20);
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.font = "9.5px monospace";
      ctx.fillText(placed ? "click it on the pipe to remove" : spec.description, x + 12, y + 38);
      ctx.globalAlpha = 1;
    }

    if (drag.active && drag.kind) {
      const spec = NODE_SPECS[drag.kind];
      ctx.fillStyle = spec.color;
      ctx.beginPath();
      ctx.moveTo(drag.x, drag.y - 20);
      ctx.lineTo(drag.x + 16, drag.y);
      ctx.lineTo(drag.x, drag.y + 20);
      ctx.lineTo(drag.x - 16, drag.y);
      ctx.closePath();
      ctx.fill();
    }
  }

  private drawBox(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    fill: string,
    stroke: string,
  ): void {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    this.roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();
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
