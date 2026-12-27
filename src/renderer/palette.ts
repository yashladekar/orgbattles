export const PALETTE = {
  bg: "#070b14",
  bgDeep: "#04070d",
  panel: "#0d1626",
  panelHi: "#131e33",
  border: "#22304a",
  text: "#e8f0fa",
  muted: "#8194b0",
  cyan: "#22d3ee",
  emerald: "#34d399",
  amber: "#f59e0b",
  orange: "#fb923c",
  violet: "#a78bfa",
  pink: "#f472b6",
  red: "#ef4444",
} as const;

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, alpha))})`;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function clamp01(t: number): number {
  return Math.max(0, Math.min(1, t));
}

export function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export function roundRectPath(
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

let cachedMono: string | null = null;
let cachedSans: string | null = null;

export function monoFont(weight: number | string, px: number): string {
  if (cachedMono === null) {
    cachedMono =
      typeof window !== "undefined"
        ? getComputedStyle(document.documentElement).getPropertyValue("--font-geist-mono").trim()
        : "";
  }
  const fam = cachedMono || "ui-monospace, SFMono-Regular, Menlo, monospace";
  return `${weight} ${px}px ${fam}, monospace`;
}

export function sansFont(weight: number | string, px: number): string {
  if (cachedSans === null) {
    cachedSans =
      typeof window !== "undefined"
        ? getComputedStyle(document.documentElement).getPropertyValue("--font-geist-sans").trim()
        : "";
  }
  const fam = cachedSans || "system-ui, -apple-system, sans-serif";
  return `${weight} ${px}px ${fam}, sans-serif`;
}

export function truncateText(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
): void {
  const g = ctx.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, "#0a1322");
  g.addColorStop(0.55, PALETTE.bg);
  g.addColorStop(1, "#04080f");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);

  const rg = ctx.createRadialGradient(width / 2, height * 0.56, 40, width / 2, height * 0.56, 560);
  rg.addColorStop(0, "rgba(34,211,238,0.07)");
  rg.addColorStop(0.5, "rgba(167,139,250,0.03)");
  rg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "rgba(94,140,200,0.07)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= width; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y <= height; y += 36) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Dim background server racks with blinking LEDs along the far wall.
  for (let i = 0; i < 7; i++) {
    const rw = 88;
    const rh = 46;
    const rx = 24 + i * 132;
    const ry = 62 + ((i * 37) % 9);
    ctx.fillStyle = "rgba(11,20,36,0.7)";
    ctx.strokeStyle = "rgba(34,52,84,0.55)";
    ctx.lineWidth = 1;
    roundRectPath(ctx, rx, ry, rw, rh, 6);
    ctx.fill();
    ctx.stroke();
    for (let led = 0; led < 4; led++) {
      const blink = Math.sin(time * (1.2 + led * 0.7) + i * 1.9 + led * 2.1) > 0.2;
      ctx.fillStyle = blink
        ? led % 2 === 0
          ? "rgba(52,211,153,0.5)"
          : "rgba(34,211,238,0.45)"
        : "rgba(30,44,70,0.6)";
      ctx.beginPath();
      ctx.arc(rx + 14 + led * 18, ry + rh - 12, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawVignette(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  surgePulse: number,
): void {
  const vg = ctx.createRadialGradient(
    width / 2,
    height / 2,
    height * 0.42,
    width / 2,
    height / 2,
    height * 0.95,
  );
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(2,4,10,0.62)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, width, height);

  if (surgePulse > 0.001) {
    const sg = ctx.createRadialGradient(
      width / 2,
      height / 2,
      height * 0.5,
      width / 2,
      height / 2,
      height * 1.05,
    );
    sg.addColorStop(0, "rgba(239,68,68,0)");
    sg.addColorStop(1, `rgba(239,68,68,${0.16 * surgePulse})`);
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, width, height);
  }
}
