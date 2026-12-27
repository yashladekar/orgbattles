import type { PlaceableNodeKind, SimulationState } from "@/types";
import { NODE_SPECS } from "@/registries/nodes";
import type { EventBus } from "@/simulation/events";
import type { DragState } from "./input";
import {
  PALETTE,
  clamp01,
  drawBackdrop,
  drawVignette,
  easeOutBack,
  hexToRgb,
  lerp,
  monoFont,
  roundRectPath,
  truncateText,
  withAlpha,
} from "./palette";

export const W = 960;
export const H = 540;

export const LAYOUT = {
  pipe: { x0: 130, x1: 830, y: 300 },
  source: { x: 35, y: 262, w: 95, h: 76 },
  server: { x: 458, y: 258, w: 112, h: 84 },
  sink: { x: 830, y: 262, w: 95, h: 76 },
  placedNodes: { cache: 0.33, loadBalancer: 0.42 },
  tray: { y: 468, h: 56, cards: [{ x: 150, kind: "cache" }, { x: 420, kind: "loadBalancer" }] },
} as const;

const PIPE_RANGE = 730; // x1 - x0

export function progressToPoint(progress: number): { x: number; y: number } {
  return { x: LAYOUT.pipe.x0 + progress * PIPE_RANGE, y: LAYOUT.pipe.y };
}

type ParticleKind = "smoke" | "ember" | "spark" | "ring" | "flash" | "popup";

interface Particle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  text?: string;
}

export function heatColor(t: number): string {
  const stops: Array<[number, string]> = [
    [0.0, PALETTE.emerald],
    [0.55, PALETTE.amber],
    [0.85, PALETTE.orange],
    [1.0, PALETTE.red],
  ];
  const clamped = clamp01(t);
  for (let i = 0; i < stops.length - 1; i++) {
    const [t0, c0] = stops[i];
    const [t1, c1] = stops[i + 1];
    if (clamped >= t0 && clamped <= t1) {
      const k = (clamped - t0) / (t1 - t0);
      const [r0, g0, b0] = hexToRgb(c0);
      const [r1, g1, b1] = hexToRgb(c1);
      return `rgb(${Math.round(lerp(r0, r1, k))},${Math.round(lerp(g0, g1, k))},${Math.round(lerp(b0, b1, k))})`;
    }
  }
  return PALETTE.red;
}

export class CanvasRenderer {
  private ctx: CanvasRenderingContext2D;
  private particles: Particle[] = [];
  private unsubscribers: Array<() => void> = [];
  private lastDraw = 0;
  private time = 0;
  private shake = 0;
  private nodeFirstSeen = new Map<number, number>();
  private lastTrust = 100;
  private lastServedShown = 0;
  private servedPopupCooldown = 0;
  private smokeAcc = 0;
  private emberAcc = 0;

  constructor(private canvas: HTMLCanvasElement, events: EventBus) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    this.ctx = ctx;

    this.unsubscribers.push(
      events.on("PACKET_FAILED", (e) => {
        const p = progressToPoint(e.progress);
        this.pushEffect({ kind: "flash", x: p.x, y: p.y, vx: 0, vy: 0, life: 0.45, maxLife: 0.45, size: 12, color: PALETTE.red });
        for (let i = 0; i < 4; i++) {
          const angle = Math.random() * Math.PI * 2;
          this.pushEffect({
            kind: "spark",
            x: p.x,
            y: p.y,
            vx: Math.cos(angle) * (40 + Math.random() * 70),
            vy: Math.sin(angle) * (40 + Math.random() * 70),
            life: 0.35,
            maxLife: 0.35,
            size: 2,
            color: PALETTE.red,
          });
        }
      }),
      events.on("PACKET_ABSORBED", (e) => {
        const p = progressToPoint(e.progress);
        this.pushEffect({ kind: "ring", x: p.x, y: p.y, vx: 0, vy: 0, life: 0.5, maxLife: 0.5, size: 10, color: PALETTE.emerald });
      }),
      events.on("SERVER_ON_FIRE", () => {
        this.shake = 1;
        this.burstEmbers(18);
      }),
      events.on("SERVER_CRASHED", () => {
        this.shake = 1;
        this.burstEmbers(26);
        const s = LAYOUT.server;
        for (let i = 0; i < 10; i++) {
          this.pushEffect({
            kind: "smoke",
            x: s.x + Math.random() * s.w,
            y: s.y + Math.random() * s.h * 0.5,
            vx: (Math.random() - 0.5) * 30,
            vy: -30 - Math.random() * 30,
            life: 1.4,
            maxLife: 1.4,
            size: 14 + Math.random() * 10,
            color: "#9aa7bd",
          });
        }
      }),
      events.on("TRUST_CHANGED", (e) => {
        const delta = e.trust - this.lastTrust;
        if (Math.abs(delta) >= 1) {
          const sink = LAYOUT.sink;
          this.pushEffect({
            kind: "popup",
            x: sink.x + sink.w / 2,
            y: sink.y - 4,
            vx: 0,
            vy: -26,
            life: 0.9,
            maxLife: 0.9,
            size: 12,
            color: delta < 0 ? PALETTE.red : PALETTE.emerald,
            text: `${delta < 0 ? "−" : "+"}${Math.round(Math.abs(delta))} trust`,
          });
        }
      }),
    );
  }

  resetEffects(): void {
    this.particles = [];
    this.shake = 0;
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

    if (state.tick === 0) {
      this.nodeFirstSeen.clear();
      this.lastTrust = state.resources.trust;
      this.lastServedShown = 0;
      this.shake = 0;
    }

    const ctx = this.ctx;
    ctx.clearRect(0, 0, W, H);

    ctx.save();
    if (this.shake > 0.01) {
      const amp = this.shake * 7;
      ctx.translate(Math.sin(this.time * 61) * amp, Math.cos(this.time * 47) * amp * 0.8);
    }

    drawBackdrop(ctx, W, H, this.time);
    this.drawPipe(ctx, state);
    this.drawSource(ctx, state);
    this.drawServer(ctx, state, dt);
    this.drawSink(ctx, state, dt);
    this.drawPlacedNodes(ctx, state);
    this.drawPackets(ctx, state);
    this.updateAndDrawParticles(ctx, dt);
    this.drawTray(ctx, state, drag);

    ctx.restore();

    const surgePulse =
      state.wave.intensity > 1.5 && state.phase === "running"
        ? 0.6 + 0.4 * Math.sin(this.time * 4)
        : 0;
    drawVignette(ctx, W, H, surgePulse);

    this.shake *= Math.exp(-dt * 3.2);
    if (state.server.onFire && !state.server.crashed) {
      this.shake = Math.max(this.shake, 0.22);
    }
    this.lastTrust = state.resources.trust;
  }

  private drawPipe(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    const { x0, x1, y } = LAYOUT.pipe;
    const surge = state.wave.intensity > 1.5;
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 4);
    const flowColor = surge ? PALETTE.orange : PALETTE.cyan;

    ctx.lineCap = "round";

    ctx.strokeStyle = "#0a1220";
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x1, y);
    ctx.stroke();

    ctx.strokeStyle = "#16243c";
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x1, y);
    ctx.stroke();

    ctx.strokeStyle = "#04070d";
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x1, y);
    ctx.stroke();

    ctx.save();
    ctx.shadowColor = flowColor;
    ctx.shadowBlur = 14 + (surge ? 10 : 0) + pulse * 5;
    ctx.strokeStyle = withAlpha(flowColor, 0.45 + 0.3 * pulse);
    ctx.lineWidth = 2.5 + state.wave.intensity * 0.9;
    ctx.beginPath();
    ctx.moveTo(x0 + 10, y);
    ctx.lineTo(x1 - 10, y);
    ctx.stroke();
    ctx.restore();

    // Animated chevrons carried along the conduit.
    const speed = 24 + state.wave.intensity * 26;
    const spacing = 46;
    const offset = (this.time * speed) % spacing;
    ctx.strokeStyle = withAlpha(flowColor, 0.42);
    ctx.lineWidth = 2;
    for (let cx = x0 + 26 + offset; cx < x1 - 12; cx += spacing) {
      ctx.beginPath();
      ctx.moveTo(cx - 5, y - 5);
      ctx.lineTo(cx + 1, y);
      ctx.lineTo(cx - 5, y + 5);
      ctx.stroke();
    }
  }

  private drawPanel(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    border: string,
    glowBlur = 0,
  ): void {
    ctx.save();
    if (glowBlur > 0) {
      ctx.shadowColor = border;
      ctx.shadowBlur = glowBlur;
    }
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, "#13203a");
    g.addColorStop(1, "#0b1425");
    ctx.fillStyle = g;
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    roundRectPath(ctx, x, y, w, h, 12);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawSource(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    const s = LAYOUT.source;
    const intensity = state.wave.intensity;
    const cx = s.x + s.w / 2;
    const cy = s.y + s.h / 2;

    this.drawPanel(ctx, s.x, s.y, s.w, s.h, withAlpha(PALETTE.cyan, 0.75), 8 + intensity * 6);

    for (let i = 0; i < 3; i++) {
      const phase = (this.time * (0.5 + intensity * 0.45) + i / 3) % 1;
      const radius = 10 + phase * 30;
      ctx.strokeStyle = withAlpha(PALETTE.cyan, (1 - phase) * 0.35);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = PALETTE.cyan;
    ctx.font = monoFont(700, 13);
    ctx.fillText("TRAFFIC", cx, cy - 8);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = monoFont(500, 9);
    ctx.fillText("requests in", cx, cy + 12);
  }

  private drawServer(ctx: CanvasRenderingContext2D, state: SimulationState, dt: number): void {
    const s = LAYOUT.server;
    const server = state.server;
    const heatRatio = server.heat / 100;
    const color = server.crashed ? "#4a5a72" : heatColor(heatRatio);
    const glow = server.crashed ? 0 : 6 + heatRatio * 26;

    this.drawPanel(ctx, s.x, s.y, s.w, s.h, color, glow);

    // LED row
    const ledCount = 8;
    for (let i = 0; i < ledCount; i++) {
      const lx = s.x + 14 + i * ((s.w - 28) / (ledCount - 1));
      const ly = s.y + 11;
      let ledColor: string;
      if (server.crashed) {
        ledColor = "#2a3648";
      } else if (server.onFire) {
        ledColor = Math.sin(this.time * 22 + i * 1.7) > 0 ? PALETTE.red : "#5c1f1f";
      } else {
        const on = Math.sin(this.time * (1.5 + (i % 3) * 0.5) + i * 1.3) > -0.3;
        ledColor = on
          ? i % 2 === 0
            ? PALETTE.emerald
            : PALETTE.cyan
          : "#22304a";
      }
      ctx.fillStyle = ledColor;
      ctx.beginPath();
      ctx.arc(lx, ly, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = server.crashed ? PALETTE.muted : PALETTE.text;
    ctx.font = monoFont(700, 13);
    ctx.fillText(
      server.crashed ? "CRASHED" : server.onFire ? "ON FIRE!" : "SERVER",
      s.x + s.w / 2,
      s.y + 30,
    );

    // vents
    ctx.strokeStyle = "rgba(255,255,255,0.07)";
    ctx.lineWidth = 1.5;
    for (let row = 0; row < 3; row++) {
      const vy = s.y + 43 + row * 6;
      ctx.beginPath();
      ctx.moveTo(s.x + 16, vy);
      ctx.lineTo(s.x + s.w - 16, vy);
      ctx.stroke();
    }

    // segmented heat meter
    const segs = 10;
    const segW = (s.w - 20 - (segs - 1) * 3) / segs;
    const filled = Math.round(heatRatio * segs);
    for (let i = 0; i < segs; i++) {
      ctx.fillStyle = i < filled ? color : "rgba(255,255,255,0.08)";
      roundRectPath(ctx, s.x + 10 + i * (segW + 3), s.y + s.h - 15, segW, 7, 2);
      ctx.fill();
    }

    // fire flames
    if (server.onFire) {
      for (let i = 0; i < 5; i++) {
        const fx = s.x + 10 + ((i * 24 + this.time * 26) % (s.w - 20));
        const fh = 14 + 11 * Math.abs(Math.sin(this.time * 9 + i * 1.7));
        ctx.save();
        ctx.shadowColor = PALETTE.amber;
        ctx.shadowBlur = 12;
        ctx.fillStyle = i % 2 === 0 ? withAlpha(PALETTE.orange, 0.9) : withAlpha(PALETTE.amber, 0.9);
        ctx.beginPath();
        ctx.moveTo(fx - 7, s.y);
        ctx.quadraticCurveTo(fx, s.y - fh * 1.8, fx + 7, s.y);
        ctx.fill();
        ctx.restore();
      }
      this.emberAcc += dt * 26;
      while (this.emberAcc >= 1) {
        this.emberAcc -= 1;
        this.burstEmbers(1);
      }
    } else if (!server.crashed && heatRatio >= 0.7) {
      this.smokeAcc += dt * (6 + 16 * ((heatRatio - 0.7) / 0.3));
      while (this.smokeAcc >= 1) {
        this.smokeAcc -= 1;
        this.pushEffect({
          kind: "smoke",
          x: s.x + 14 + Math.random() * (s.w - 28),
          y: s.y - 4,
          vx: (Math.random() - 0.5) * 16,
          vy: -22 - Math.random() * 22,
          life: 1.2,
          maxLife: 1.2,
          size: 8 + Math.random() * 8,
          color: "#8e9bb0",
        });
      }
    }
  }

  private drawSink(ctx: CanvasRenderingContext2D, state: SimulationState, dt: number): void {
    const s = LAYOUT.sink;
    this.drawPanel(ctx, s.x, s.y, s.w, s.h, withAlpha(PALETTE.emerald, 0.75), 10);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = PALETTE.emerald;
    ctx.font = monoFont(700, 13);
    ctx.fillText("USERS", s.x + s.w / 2, s.y + s.h / 2 - 10);
    ctx.fillStyle = PALETTE.text;
    ctx.font = monoFont(700, 16);
    ctx.fillText(`${state.resources.usersServed}`, s.x + s.w / 2, s.y + s.h / 2 + 12);

    this.servedPopupCooldown -= dt;
    const delta = state.resources.usersServed - this.lastServedShown;
    if (delta >= 4 && this.servedPopupCooldown <= 0) {
      this.lastServedShown = state.resources.usersServed;
      this.servedPopupCooldown = 0.5;
      this.pushEffect({
        kind: "popup",
        x: s.x + s.w / 2,
        y: s.y - 6,
        vx: 0,
        vy: -24,
        life: 0.8,
        maxLife: 0.8,
        size: 11,
        color: PALETTE.emerald,
        text: `+${delta}`,
      });
    }
  }

  private drawPlacedNodes(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    for (const node of state.nodes) {
      if (node.kind === "server") continue;
      const spec = NODE_SPECS[node.kind];
      const p = progressToPoint(LAYOUT.placedNodes[node.kind as PlaceableNodeKind]);

      let seen = this.nodeFirstSeen.get(node.id);
      if (seen === undefined) {
        seen = this.time;
        this.nodeFirstSeen.set(node.id, seen);
      }
      const scale = Math.min(1, easeOutBack(clamp01((this.time - seen) / 0.35)));

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(scale, scale);

      ctx.save();
      ctx.shadowColor = spec.color;
      ctx.shadowBlur = 14;
      ctx.fillStyle = "#0c1729";
      ctx.strokeStyle = spec.color;
      ctx.lineWidth = 2.5;
      roundRectPath(ctx, -19, -19, 38, 38, 9);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      this.drawNodeGlyph(ctx, node.kind as PlaceableNodeKind, spec.color);

      ctx.fillStyle = spec.color;
      ctx.font = monoFont(700, 8.5);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(spec.name.toUpperCase(), 0, -30);
      ctx.restore();
    }
  }

  private drawNodeGlyph(
    ctx: CanvasRenderingContext2D,
    kind: PlaceableNodeKind,
    color: string,
  ): void {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    if (kind === "cache") {
      for (let i = -1; i <= 1; i++) {
        roundRectPath(ctx, -10, i * 6 - 2, 20, 4, 2);
        ctx.fill();
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(-9, 0);
      ctx.lineTo(-2, 0);
      ctx.lineTo(3, -8);
      ctx.lineTo(9, -8);
      ctx.moveTo(3, 8);
      ctx.lineTo(9, 8);
      ctx.moveTo(-2, 0);
      ctx.lineTo(3, 8);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(6, -11);
      ctx.lineTo(10, -8);
      ctx.lineTo(6, -5);
      ctx.moveTo(6, 5);
      ctx.lineTo(10, 8);
      ctx.lineTo(6, 11);
      ctx.stroke();
    }
  }

  private drawPackets(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    for (const packet of state.packets) {
      const p = progressToPoint(packet.progress);
      const color = packet.kind === "repeat" ? PALETTE.pink : PALETTE.cyan;

      for (let k = 1; k <= 2; k++) {
        const back = packet.progress - packet.speedPerTick * 3 * k;
        if (back < 0) continue;
        const tp = progressToPoint(back);
        ctx.fillStyle = withAlpha(color, 0.26 / k);
        ctx.beginPath();
        ctx.arc(tp.x, tp.y, 4.4 - k * 1.1, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.shadowColor = color;
      ctx.shadowBlur = 10;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.beginPath();
      ctx.arc(p.x - 1.2, p.y - 1.2, 1.5, 0, Math.PI * 2);
      ctx.fill();

      if (packet.status === "processing") {
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 10 + packet.id);
        ctx.strokeStyle = withAlpha(PALETTE.amber, 0.4 + 0.4 * pulse);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 9 + pulse * 4, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  private drawTray(ctx: CanvasRenderingContext2D, state: SimulationState, drag: DragState): void {
    const trayY = LAYOUT.tray.y;
    const cardY = trayY + 8;
    const cardW = 240;
    const cardH = LAYOUT.tray.h;

    ctx.strokeStyle = "rgba(120,150,200,0.12)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, trayY - 14);
    ctx.lineTo(W, trayY - 14);
    ctx.stroke();

    ctx.fillStyle = PALETTE.muted;
    ctx.font = monoFont(500, 11);
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("ARCHITECT — drag a node onto the pipe", 24, trayY - 5);

    for (const card of LAYOUT.tray.cards) {
      const kind = card.kind;
      const spec = NODE_SPECS[kind];
      const placed = state.nodes.some((n) => n.kind === kind);
      const dragging = drag.active && drag.kind === kind;
      const x = card.x;

      ctx.save();
      ctx.globalAlpha = placed ? 0.38 : dragging ? 1 : 0.92;

      if (!placed) {
        ctx.shadowColor = spec.color;
        ctx.shadowBlur = 7 + 3 * Math.sin(this.time * 2.4);
      }
      ctx.fillStyle = placed ? "#0c1320" : "#0d1729";
      ctx.strokeStyle = placed ? "rgba(120,150,200,0.25)" : spec.color;
      ctx.lineWidth = 2;
      roundRectPath(ctx, x, cardY, cardW, cardH, 10);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // icon badge
      ctx.save();
      if (placed) ctx.globalAlpha = 0.4;
      ctx.fillStyle = withAlpha(spec.color, 0.14);
      ctx.strokeStyle = withAlpha(spec.color, 0.8);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x + 30, cardY + cardH / 2, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.translate(x + 30, cardY + cardH / 2);
      this.drawNodeGlyph(ctx, kind, spec.color);
      ctx.restore();

      ctx.textAlign = "left";
      ctx.fillStyle = placed ? "rgba(232,240,250,0.45)" : spec.color;
      ctx.font = monoFont(700, 12.5);
      ctx.fillText(placed ? `${spec.name} (ON PIPE)` : spec.name, x + 54, cardY + 21);
      ctx.fillStyle = "rgba(232,240,250,0.55)";
      ctx.font = monoFont(400, 9);
      ctx.fillText(
        placed ? "click it on the pipe to remove" : truncateText(spec.description, 33),
        x + 54,
        cardY + 39,
      );
    }

    if (drag.active && drag.kind) this.drawDragGhost(ctx, drag);
  }

  private drawDragGhost(ctx: CanvasRenderingContext2D, drag: DragState): void {
    if (!drag.kind) return;
    const spec = NODE_SPECS[drag.kind];
    ctx.save();
    ctx.translate(drag.x, drag.y);
    ctx.rotate(-0.07);
    ctx.shadowColor = spec.color;
    ctx.shadowBlur = 22;
    ctx.fillStyle = "#0d1729";
    ctx.strokeStyle = spec.color;
    ctx.lineWidth = 2.5;
    roundRectPath(ctx, -23, -23, 46, 46, 11);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.translate(0, 0);
    this.drawNodeGlyph(ctx, drag.kind, spec.color);
    ctx.fillStyle = spec.color;
    ctx.font = monoFont(700, 9);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(spec.name.toUpperCase(), 0, -36);
    ctx.restore();
  }

  private burstEmbers(count: number): void {
    const s = LAYOUT.server;
    for (let i = 0; i < count; i++) {
      this.pushEffect({
        kind: "ember",
        x: s.x + 14 + Math.random() * (s.w - 28),
        y: s.y + Math.random() * 12,
        vx: (Math.random() - 0.5) * 70,
        vy: -40 - Math.random() * 70,
        life: 0.7 + Math.random() * 0.4,
        maxLife: 1.1,
        size: 2 + Math.random() * 2.5,
        color: Math.random() < 0.5 ? PALETTE.amber : PALETTE.orange,
      });
    }
  }

  private pushEffect(particle: Particle): void {
    if (this.particles.length > 260) this.particles.shift();
    this.particles.push(particle);
  }

  private updateAndDrawParticles(ctx: CanvasRenderingContext2D, dt: number): void {
    const kept: Particle[] = [];
    for (const p of this.particles) {
      p.life -= dt;
      if (p.life <= 0) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === "ember") p.vy += 40 * dt;
      if (p.kind === "smoke") p.vx *= 1 - dt * 0.5;

      const t = p.life / p.maxLife;
      switch (p.kind) {
        case "smoke":
          ctx.fillStyle = withAlpha(p.color, 0.3 * t);
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size + (1 - t) * 10, 0, Math.PI * 2);
          ctx.fill();
          break;
        case "ember":
          ctx.save();
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 8;
          ctx.fillStyle = withAlpha(p.color, 0.9 * t);
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          break;
        case "spark":
          ctx.strokeStyle = withAlpha(p.color, 0.85 * t);
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
          ctx.stroke();
          break;
        case "ring": {
          const r = p.size + (1 - t) * 16;
          ctx.strokeStyle = withAlpha(p.color, 0.8 * t);
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.stroke();
          break;
        }
        case "flash": {
          const r = p.size * 0.6 + (1 - t) * 10;
          ctx.strokeStyle = withAlpha(p.color, 0.9 * t);
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(p.x - r, p.y - r);
          ctx.lineTo(p.x + r, p.y + r);
          ctx.moveTo(p.x + r, p.y - r);
          ctx.lineTo(p.x - r, p.y + r);
          ctx.stroke();
          break;
        }
        case "popup":
          ctx.fillStyle = withAlpha(p.color, 0.95 * Math.min(1, t * 2));
          ctx.font = monoFont(700, p.size);
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(p.text ?? "", p.x, p.y);
          break;
      }
      kept.push(p);
    }
    this.particles = kept;
  }
}
