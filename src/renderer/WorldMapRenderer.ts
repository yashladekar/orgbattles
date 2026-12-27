import type { RivalClanSpec, SimulationState } from "@/types";
import { CONTRACTS, PLAYER_CLAN, RIVAL_CLANS, WORLD_SPEC } from "@/registries/world";
import { TICKS_PER_SEC } from "@/simulation/constants";
import {
  PALETTE,
  clamp01,
  drawBackdrop,
  drawVignette,
  monoFont,
  roundRectPath,
  withAlpha,
} from "./palette";

export const WORLD_W = 960;
export const WORLD_H = 540;

export const WORLD_LAYOUT = {
  sectionY: 100,
  map: { x: 300, y: 148, stepX: 14, stepY: 16 },
  treasury: { x: 24, y: 90, w: 256, h: 58 },
  campaignCard: { x: 24, y: 158, w: 256, h: 122 },
  campaignButton: { x: 40, y: 240, w: 224, h: 32 },
  contractHeader: { x: 24, y: 302 },
  contractCard: { x: 24, y: 316, w: 256, h: 128 },
  acceptButton: { x: 40, y: 398, w: 224, h: 32 },
  ranking: { x: 660, y: 118, w: 276, h: 54, gap: 10 },
  hqs: {
    player: { x: 510, y: 182 },
    "pixel-forge": { x: 356, y: 182 },
    "cloud-titans": { x: 566, y: 214 },
  },
} as const;

// Coarse 24x12 land dot-matrix for the holographic map.
const LAND_ROWS = [
  "...####........######...",
  "..######.....##########.",
  "..#######....##########.",
  "..#######....########...",
  "...######.....#######...",
  "....#####.....######....",
  ".....####...##..#####...",
  "......###...####...###..",
  ".......##....###....##..",
  "........#.....###....#..",
  "..............###..####.",
  "...............#....##..",
];

export function inWorldRect(
  p: { x: number; y: number },
  r: { x: number; y: number; w: number; h: number },
): boolean {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

interface RankRow {
  name: string;
  color: string;
  users: number;
  you: boolean;
}

export class WorldMapRenderer {
  private ctx: CanvasRenderingContext2D;
  private lastDraw = 0;
  private time = 0;

  constructor(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    this.ctx = ctx;
  }

  draw(state: SimulationState): void {
    const now = performance.now();
    const dt = Math.min(0.1, (now - this.lastDraw) / 1000);
    this.lastDraw = now;
    this.time += dt;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, WORLD_W, WORLD_H);
    drawBackdrop(ctx, WORLD_W, WORLD_H, this.time);
    this.drawMap(ctx, state);
    this.drawTreasury(ctx, state);
    this.drawCampaign(ctx, state);
    this.drawContract(ctx, state);
    this.drawRanking(ctx, state);
    const surgePulse =
      state.wave.intensity > 1.5 && state.phase === "running"
        ? 0.6 + 0.4 * Math.sin(this.time * 4)
        : 0;
    drawVignette(ctx, WORLD_W, WORLD_H, surgePulse);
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

  private drawMap(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    const { x, y, stepX, stepY } = WORLD_LAYOUT.map;
    this.sectionLabel(ctx, x, WORLD_LAYOUT.sectionY, "WORLD OVERVIEW — GUILD TERRITORIES", PALETTE.cyan);

    // Holographic land dots with slow shimmer.
    for (let row = 0; row < LAND_ROWS.length; row++) {
      const line = LAND_ROWS[row];
      for (let col = 0; col < line.length; col++) {
        if (line[col] !== "#") continue;
        const dx = x + col * stepX;
        const dy = y + row * stepY;
        const alpha = 0.16 + 0.1 * Math.sin(this.time * 1.4 + col * 0.7 + row * 0.9);
        ctx.fillStyle = withAlpha(PALETTE.cyan, alpha + 0.12);
        ctx.beginPath();
        ctx.arc(dx, dy, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const drawClanMarker = (
      pos: { x: number; y: number },
      color: string,
      label: string,
      pulsing: boolean,
      big: boolean,
      slantBelow: boolean,
    ) => {
      ctx.save();
      ctx.shadowColor = color;
      ctx.shadowBlur = 14;
      const r = big ? 9 : 7;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y - r);
      ctx.lineTo(pos.x + r, pos.y);
      ctx.lineTo(pos.x, pos.y + r);
      ctx.lineTo(pos.x - r, pos.y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      if (pulsing) {
        for (let i = 0; i < 2; i++) {
          const phase = (this.time * 1.3 + i / 2) % 1;
          ctx.strokeStyle = withAlpha(color, (1 - phase) * 0.75);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, 10 + phase * 22, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      ctx.fillStyle = color;
      ctx.font = monoFont(700, 9.5);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, pos.x, slantBelow ? pos.y + r + 12 : pos.y - r - 12);
    };

    const hqs = WORLD_LAYOUT.hqs;
    drawClanMarker(
      hqs.player,
      PLAYER_CLAN.color,
      PLAYER_CLAN.name.toUpperCase(),
      state.world.campaign !== null,
      true,
      false,
    );

    for (const rival of state.world.rivals) {
      const spec = RIVAL_CLANS.find((r) => r.id === rival.id) as RivalClanSpec | undefined;
      const pos = (hqs as Record<string, { x: number; y: number }>)[rival.id];
      if (!spec || !pos) continue;
      drawClanMarker(
        pos,
        spec.color,
        spec.name.toUpperCase(),
        rival.momentumTicksLeft > 0,
        false,
        rival.id === "cloud-titans",
      );
    }
  }

  private drawTreasury(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    const t = WORLD_LAYOUT.treasury;
    this.panel(ctx, t.x, t.y, t.w, t.h, withAlpha(PALETTE.amber, 0.6), 6);
    this.sectionLabel(ctx, t.x + 12, t.y + 16, "TREASURY", PALETTE.amber);
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.save();
    ctx.shadowColor = PALETTE.amber;
    ctx.shadowBlur = 10;
    ctx.fillStyle = PALETTE.amber;
    ctx.font = monoFont(800, 24);
    ctx.fillText(`$${Math.round(state.world.cash)}`, t.x + 14, t.y + 38);
    ctx.restore();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = monoFont(500, 9);
    ctx.textAlign = "right";
    ctx.fillText(
      `+$${WORLD_SPEC.incomePerServed} per served user`,
      t.x + t.w - 12,
      t.y + 40,
    );
  }

  private drawCampaign(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    const c = WORLD_LAYOUT.campaignCard;
    const campaign = state.world.campaign;
    const affordable = state.world.cash >= WORLD_SPEC.campaignCost;
    this.panel(ctx, c.x, c.y, c.w, c.h, withAlpha(PALETTE.orange, campaign ? 0.95 : 0.55), campaign ? 12 : 0);

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = PALETTE.orange;
    ctx.font = monoFont(700, 11.5);
    ctx.fillText("MARKETING WAVE", c.x + 14, c.y + 18);
    ctx.fillStyle = "rgba(232,240,250,0.6)";
    ctx.font = monoFont(500, 9.5);
    ctx.fillText(
      `$${WORLD_SPEC.campaignCost} · +${Math.round(WORLD_SPEC.campaignBoost * 100)}% traffic · ${WORLD_SPEC.campaignDurationSec}s`,
      c.x + 14,
      c.y + 36,
    );

    if (campaign) {
      const pct = clamp01(campaign.ticksLeft / campaign.totalTicks);
      ctx.fillStyle = "rgba(232,240,250,0.1)";
      roundRectPath(ctx, c.x + 14, c.y + 62, c.w - 28, 12, 6);
      ctx.fill();
      ctx.save();
      ctx.shadowColor = PALETTE.orange;
      ctx.shadowBlur = 8;
      ctx.fillStyle = PALETTE.orange;
      roundRectPath(ctx, c.x + 14, c.y + 62, Math.max(12, (c.w - 28) * pct), 12, 6);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = PALETTE.orange;
      ctx.font = monoFont(700, 11);
      ctx.fillText(
        `LIVE — ${(campaign.ticksLeft / TICKS_PER_SEC).toFixed(1)}s left`,
        c.x + 14,
        c.y + 96,
      );
    } else {
      const b = WORLD_LAYOUT.campaignButton;
      ctx.save();
      if (affordable) {
        ctx.shadowColor = PALETTE.orange;
        ctx.shadowBlur = 8 + 4 * Math.sin(this.time * 3);
      }
      const g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
      if (affordable) {
        g.addColorStop(0, "#fb923c");
        g.addColorStop(1, "#f59e0b");
      } else {
        g.addColorStop(0, "#27324a");
        g.addColorStop(1, "#1c2638");
      }
      ctx.fillStyle = g;
      roundRectPath(ctx, b.x, b.y, b.w, b.h, 8);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = affordable ? "#1a0f02" : PALETTE.muted;
      ctx.font = monoFont(700, 11.5);
      ctx.textAlign = "center";
      ctx.fillText(
        affordable ? "LAUNCH CAMPAIGN" : "NOT ENOUGH CASH",
        b.x + b.w / 2,
        b.y + b.h / 2 + 1,
      );
      ctx.textAlign = "left";
    }
  }

  private drawContract(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    this.sectionLabel(
      ctx,
      WORLD_LAYOUT.contractHeader.x,
      WORLD_LAYOUT.contractHeader.y,
      "B2B CONTRACTS",
      PALETTE.violet,
    );

    const card = WORLD_LAYOUT.contractCard;
    const offer = state.world.offers[0];
    const active = state.world.activeContract;

    if (offer) {
      const spec = CONTRACTS.find((c) => c.id === offer.id);
      if (!spec) return;
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 6);
      this.panel(ctx, card.x, card.y, card.w, card.h, spec.color, 8 + pulse * 6);

      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = spec.color;
      ctx.font = monoFont(700, 12);
      ctx.fillText(spec.name, card.x + 14, card.y + 20);
      ctx.fillStyle = "rgba(232,240,250,0.65)";
      ctx.font = monoFont(500, 10);
      ctx.fillText(spec.text, card.x + 14, card.y + 38);
      ctx.fillStyle = PALETTE.emerald;
      ctx.font = monoFont(700, 10);
      ctx.fillText(
        `+$${spec.payoutCash} · +${Math.round(spec.scoreBonus * 100)}% score`,
        card.x + 14,
        card.y + 55,
      );
      const secsLeft = Math.max(
        0,
        (offer.expiresAtTick - state.tick) / TICKS_PER_SEC,
      );
      ctx.fillStyle = PALETTE.amber;
      ctx.font = monoFont(700, 10);
      ctx.fillText(
        `OFFER EXPIRES — ${secsLeft.toFixed(1)}s`,
        card.x + 14,
        card.y + 72,
      );

      const b = WORLD_LAYOUT.acceptButton;
      ctx.save();
      ctx.shadowColor = spec.color;
      ctx.shadowBlur = 10 + pulse * 4;
      const g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
      g.addColorStop(0, "#c4b5fd");
      g.addColorStop(1, "#8b6cf6");
      ctx.fillStyle = g;
      roundRectPath(ctx, b.x, b.y, b.w, b.h, 8);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#0b1020";
      ctx.font = monoFont(700, 11.5);
      ctx.textAlign = "center";
      ctx.fillText("ACCEPT CONTRACT", b.x + b.w / 2, b.y + b.h / 2 + 1);
      ctx.textAlign = "left";
      return;
    }

    if (active) {
      const spec = CONTRACTS.find((c) => c.id === active.id);
      if (!spec) return;
      this.panel(ctx, card.x, card.y, card.w, card.h, spec.color, 8);
      const progress = state.resources.usersServed - active.startUsers;
      const pct = clamp01(progress / active.targetUsers);

      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = spec.color;
      ctx.font = monoFont(700, 12);
      ctx.fillText(spec.name, card.x + 14, card.y + 20);
      ctx.fillStyle = "rgba(232,240,250,0.65)";
      ctx.font = monoFont(500, 10);
      ctx.fillText(
        `${progress} / ${active.targetUsers} served · ${(active.ticksLeft / TICKS_PER_SEC).toFixed(1)}s left`,
        card.x + 14,
        card.y + 40,
      );
      ctx.fillStyle = "rgba(232,240,250,0.1)";
      roundRectPath(ctx, card.x + 14, card.y + 58, card.w - 28, 12, 6);
      ctx.fill();
      ctx.save();
      ctx.shadowColor = spec.color;
      ctx.shadowBlur = 8;
      ctx.fillStyle = spec.color;
      roundRectPath(ctx, card.x + 14, card.y + 58, Math.max(10, (card.w - 28) * pct), 12, 6);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = PALETTE.emerald;
      ctx.font = monoFont(700, 10);
      ctx.fillText(
        `Payout: +$${spec.payoutCash} · +${Math.round(spec.scoreBonus * 100)}% score`,
        card.x + 14,
        card.y + 92,
      );
      ctx.fillStyle = PALETTE.muted;
      ctx.font = monoFont(500, 9.5);
      ctx.fillText(
        "Miss the target and trust drops.",
        card.x + 14,
        card.y + 110,
      );
      return;
    }

    ctx.fillStyle = "rgba(232,240,250,0.3)";
    ctx.font = monoFont(500, 11);
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("No contract offers right now.", card.x + 4, card.y + 22);
    ctx.fillStyle = "rgba(232,240,250,0.22)";
    ctx.font = monoFont(500, 9.5);
    ctx.fillText("Deals arrive during the shift —", card.x + 4, card.y + 44);
    ctx.fillText("accept only what your server can serve.", card.x + 4, card.y + 60);
  }

  private drawRanking(ctx: CanvasRenderingContext2D, state: SimulationState): void {
    const r = WORLD_LAYOUT.ranking;
    this.sectionLabel(ctx, r.x, WORLD_LAYOUT.sectionY, "GUILD RANKING", PALETTE.emerald);

    const rows: RankRow[] = [
      {
        name: PLAYER_CLAN.name,
        color: PLAYER_CLAN.color,
        users: state.resources.usersServed,
        you: true,
      },
      ...state.world.rivals.map((rival) => {
        const spec = RIVAL_CLANS.find((x) => x.id === rival.id);
        return {
          name: spec?.name ?? rival.id,
          color: spec?.color ?? PALETTE.muted,
          users: rival.users,
          you: false,
        };
      }),
    ];
    rows.sort((a, b) => (b.users - a.users) || (a.you ? -1 : 1));
    const maxUsers = Math.max(1, rows[0].users);

    rows.forEach((row, index) => {
      const y = r.y + index * (r.h + r.gap);
      this.panel(
        ctx,
        r.x,
        y,
        r.w,
        r.h,
        row.you ? withAlpha(PALETTE.emerald, 0.8) : withAlpha(PALETTE.border, 1),
        row.you ? 8 : 0,
      );

      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = row.you ? PALETTE.emerald : PALETTE.muted;
      ctx.font = monoFont(800, 16);
      ctx.fillText(`#${index + 1}`, r.x + 12, y + 18);

      ctx.fillStyle = row.color;
      ctx.beginPath();
      ctx.arc(r.x + 48, y + 18, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = row.you ? "#fff" : PALETTE.text;
      ctx.font = monoFont(700, 12);
      ctx.fillText(row.name, r.x + 60, y + 18);

      ctx.textAlign = "right";
      ctx.fillStyle = row.you ? PALETTE.emerald : "rgba(232,240,250,0.75)";
      ctx.font = monoFont(700, 12);
      ctx.fillText(`${Math.round(row.users)}`, r.x + r.w - 12, y + 18);

      ctx.fillStyle = "rgba(232,240,250,0.1)";
      roundRectPath(ctx, r.x + 12, y + 34, r.w - 24, 8, 4);
      ctx.fill();
      ctx.fillStyle = row.color;
      roundRectPath(ctx, r.x + 12, y + 34, Math.max(8, (r.w - 24) * (row.users / maxUsers)), 8, 4);
      ctx.fill();
      ctx.textAlign = "left";
    });

    // Cashflow footnote under the ranking.
    const yNote = r.y + rows.length * (r.h + r.gap) + 12;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = monoFont(500, 9.5);
    ctx.textAlign = "left";
    ctx.fillText(
      `Rank #1 x${WORLD_SPEC.rankBonuses[0]} · #2 x${WORLD_SPEC.rankBonuses[1]} · #3 x${WORLD_SPEC.rankBonuses[2]} final score`,
      r.x,
      yNote,
    );
  }
}
