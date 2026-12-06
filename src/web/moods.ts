/**
 * Moods: light and focus that tell part of the story, never weather. Danger and relief are the approved old moods
 * (docs/history/code/moods.ts.txt) with their numbers unchanged; night is new, a plain darkening that claims only what
 * the fact behind it says (the enemy left their posts at night).
 *
 * Everything follows from the moment alone. Without a graphics card the costly parts are done small: blur by halving
 * the picture, soft shapes at a quarter of its size.
 */
type Ctx = CanvasRenderingContext2D;
type Pair = [number, number];

const scratch: Record<string, Ctx> = {};
/** A canvas kept for the next frame, cleared and of this size. Its content never carries over. */
function sheet(name: string, w: number, h: number): Ctx {
  const c = (scratch[name] ??= document.createElement("canvas").getContext("2d")!);
  if (c.canvas.width !== w || c.canvas.height !== h) [c.canvas.width, c.canvas.height] = [w, h];
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = "source-over";
  c.globalAlpha = 1;
  c.clearRect(0, 0, w, h);
  return c;
}

const clamp = (t: number) => Math.min(1, Math.max(0, t));

function around(c: Ctx, [x, y]: Pair, reach: number, rgb: string, strength: (r: number) => number): CanvasGradient {
  const g = c.createRadialGradient(x, y, 0, x, y, reach);
  const n = 14;
  for (let i = 0; i <= n; i++) g.addColorStop(i / n, `rgba(${rgb}, ${clamp(strength((i / n) * reach)).toFixed(4)})`);
  return g;
}

function wash(c: Ctx, how: GlobalCompositeOperation, fill: string, alpha = 1): void {
  if (alpha <= 0.003) return;
  c.globalCompositeOperation = how;
  c.globalAlpha = alpha;
  c.fillStyle = fill;
  c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  c.globalCompositeOperation = "source-over";
  c.globalAlpha = 1;
}

const SMALL = 4;
function small(c: Ctx, how: GlobalCompositeOperation, alpha: number, paint: (s: Ctx, w: number, h: number) => void): void {
  if (alpha <= 0.003) return;
  const [w, h] = [Math.ceil(c.canvas.width / SMALL), Math.ceil(c.canvas.height / SMALL)];
  const s = sheet("small", w, h);
  s.save();
  paint(s, w, h);
  s.restore();
  c.globalCompositeOperation = how;
  c.globalAlpha = alpha;
  c.drawImage(s.canvas, 0, 0, w * SMALL, h * SMALL);
  c.globalCompositeOperation = "source-over";
  c.globalAlpha = 1;
}

const round = (c: Ctx, how: GlobalCompositeOperation, alpha: number, [x, y]: Pair, reach: number, rgb: string, strength: (r: number) => number): void =>
  small(c, how, alpha, (s, w, h) => {
    s.fillStyle = around(s, [x / SMALL, y / SMALL], reach / SMALL, rgb, (r) => strength(r * SMALL));
    s.fillRect(0, 0, w, h);
  });

const vignette = (c: Ctx, alpha: number, rgb: string, strength: (r: number) => number): void =>
  small(c, "source-over", alpha, (s, w, h) => {
    s.setTransform(w / 2, 0, 0, h / 2, w / 2, h / 2);
    s.fillStyle = around(s, [0, 0], 1.42, rgb, strength);
    s.fillRect(-1, -1, 2, 2);
  });

function blur(c: Ctx, levels: 2 | 3, alpha: number, [x, y]: Pair, reach: number, strength: (r: number) => number): void {
  if (alpha <= 0.003) return;
  const [w, h] = [c.canvas.width, c.canvas.height];
  const steps = Array.from({ length: levels }, (_, i) => sheet(`blur${i}`, Math.max(1, Math.ceil(w / 2 ** (i + 1))), Math.max(1, Math.ceil(h / 2 ** (i + 1)))));
  steps.forEach((s, i) => s.drawImage(i ? steps[i - 1]!.canvas : c.canvas, 0, 0, w / 2 ** (i + 1), h / 2 ** (i + 1)));
  const s = steps[1]!;
  if (levels === 3) s.drawImage(steps[2]!.canvas, 0, 0, w / 4, h / 4);
  s.globalCompositeOperation = "destination-in";
  s.fillStyle = around(s, [x / 4, y / 4], reach / 4, "0, 0, 0", (r) => strength(r * 4));
  s.fillRect(0, 0, s.canvas.width, s.canvas.height);
  c.globalAlpha = alpha;
  c.drawImage(s.canvas, 0, 0, s.canvas.width * 4, s.canvas.height * 4);
  c.globalAlpha = 1;
}

export interface MoodNow {
  mood: "danger" | "relief" | "night";
  strength: number;
  /** Its spot and radius in pixels of the picture. */
  spot: Pair;
  radius: number;
}

/** What lies between the land and the marks. `t` is the scene's second. */
export function drawMoods(ctx: Ctx, moods: MoodNow[], t: number): void {
  const [W, H] = [ctx.canvas.width, ctx.canvas.height];
  for (const q of moods) {
    const k = q.strength;
    if (k <= 0.003) continue;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const half = W / 2;
    const reach = Math.hypot(Math.max(q.spot[0], W - q.spot[0]), Math.max(q.spot[1], H - q.spot[1]));
    const outside = (r0: number, soft: number) => (r: number) => clamp((r - r0) / soft) ** 2 * (3 - 2 * clamp((r - r0) / soft));
    if (q.mood === "danger") {
      const r0 = q.radius || half * 0.3;
      blur(ctx, 3, k, q.spot, reach, outside(r0, half * 0.36));
      wash(ctx, "saturation", "#808080", 0.42 * k);
      wash(ctx, "multiply", "#ffe9da", k);
      // It breathes, hardly visibly.
      const breath = 1 + 0.03 * Math.sin(t * 4.2);
      vignette(ctx, k, "22, 10, 4", (r) => 0.92 * Math.max(0, r * breath - 0.3) ** 1.15);
    } else if (q.mood === "relief") {
      wash(ctx, "multiply", "#fff3d2", k);
      // The light comes from the spot (old moods: from the direction the army faces).
      round(ctx, "soft-light", k, q.spot, W * 1.15, "255, 214, 120", (r) => 0.62 * (1 - clamp(r / (W * 1.05))));
      round(ctx, "screen", k, q.spot, W * 0.8, "255, 176, 64", (r) => 0.3 * (1 - clamp(r / (W * 0.78))) ** 2);
      vignette(ctx, k, "60, 28, 6", (r) => 0.34 * Math.max(0, r - 0.6));
    } else {
      wash(ctx, "saturation", "#808080", 0.55 * k);
      wash(ctx, "multiply", "#46557e", 0.85 * k);
      vignette(ctx, k, "6, 8, 20", (r) => 0.6 * Math.max(0, r - 0.35));
    }
    ctx.restore();
  }
}
