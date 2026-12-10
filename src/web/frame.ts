/**
 * One frame of a scene, drawn from its moment alone (src/scene/model.ts). The preview page, the stills and later the
 * film all call `drawFrame`. Nothing here reads a clock or keeps state between frames, except caches of things that
 * follow from the stage and the scene file (the painted ground, the snow sheet).
 *
 * Layout is 720 units on the short side; `scale` is pixels per unit.
 */
import { type Moment, place, routeUpTo, type Scene, type View } from "../scene/model.ts";
import { FRESCO } from "./fresco.ts";
import { credit, draw, type Rivers, type Stage, texture } from "./ground.ts";
import { drawMoods, type MoodNow } from "./moods.ts";
import { drawPainted, type Painted, type RealmsInput } from "./painted.ts";
import { caption, counter, counterSize, label, scroll, type Sign } from "./signs.ts";

type Ctx = CanvasRenderingContext2D;

export interface Assets {
  stage: Stage & { relief: { flat: number; top: number } };
  relief: Uint8Array;
  rivers: Rivers;
  ground: HTMLCanvasElement;
  snow: HTMLCanvasElement;
  /** The painted look's sheets (painted.ts). Without them the frame is drawn in fresco. */
  painted?: Painted;
  /** One painting per rung the scene's time track uses; the frame mixes them as the light moves. */
  paintings?: Partial<Record<string, Painted>>;
  /** A rung was asked for on the command line: draw `painted` alone, whatever the time track says. */
  fixedLight?: boolean;
  /** Draw props (boats, horses, elephants) as counters, as storyboard v1 did. */
  counterProps?: boolean;
  /** The realm files a scene's `realms` track names, by campaign, with the shared border lines (painted look only). */
  realms?: Record<string, RealmsInput>;
}

/** What each kind of group is drawn as in the painted look: a side's colour and a sign. */
const KIND_SIGNS: Record<string, { side: string; sign: Sign }> = {
  column: { side: "column", sign: "horse" },
  carthaginians: { side: "carthaginians", sign: "foot" },
  hanno: { side: "carthaginians", sign: "foot" },
  allobroges: { side: "allobroges", sign: "foot" },
  gauls: { side: "gauls", sign: "foot" },
  romans: { side: "romans", sign: "foot" },
  ships: { side: "romans", sign: "boat" },
  boats: { side: "carthaginians", sign: "boat" },
  elephants: { side: "carthaginians", sign: "elephant" },
  horses: { side: "carthaginians", sign: "horse" },
};

/** The theme's colour for a mark: its side (#182), with the marching column and the Allobroges in their own. */
const sideKey = (k: { kind: string; side?: string }): string =>
  k.kind === "column" ? "column" : k.kind === "allobroges" ? "allobroges" : k.side === "carthage" ? "carthaginians" : k.side === "rome" ? "romans" : k.side === "gauls" ? "gauls" : k.side === "neutral" ? "neutral" : (KIND_SIGNS[k.kind] ?? KIND_SIGNS.column!).side;

/**
 * Props: boats, ships, swimming horses and elephants as small painted miniatures seen from above, lit from the west
 * with a shadow to the east, pointing where `facing` says. Larger than life, like trees from far off: they show what
 * is there, not how big it was or how many. Proposal for the Rhône storyboard v2 (look sheet against 3D models).
 */
export const PROPS = new Set(["boats", "ships", "horses", "elephants"]);
function drawProp(ctx: Ctx, kind: string, x: number, y: number, u: number, facing: number, alpha: number, seed: number, t: number, side: { fill: string; light: string }): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((facing * Math.PI) / 180);
  ctx.globalAlpha = alpha;
  const jitter = ((seed * 9301 + 49297) % 233280) / 233280;
  const shadow = (draw: () => void) => {
    ctx.save();
    ctx.rotate((-facing * Math.PI) / 180);
    ctx.translate(2.2 * u, 1.4 * u);
    ctx.rotate((facing * Math.PI) / 180);
    ctx.fillStyle = "rgba(25, 20, 10, 0.35)";
    ctx.filter = `blur(${(1.2 * u).toFixed(2)}px)`;
    draw();
    ctx.fill();
    ctx.restore();
  };
  if (kind === "boats" || kind === "ships") {
    const big = kind === "ships";
    const L = (big ? 26 : 15 + 4 * jitter) * u;
    const B = (big ? 8 : 4.2) * u;
    const hull = () => {
      ctx.beginPath();
      ctx.moveTo(0, -L / 2);
      ctx.bezierCurveTo(B * 0.75, -L * 0.3, B * 0.6, L * 0.35, 0, L / 2);
      ctx.bezierCurveTo(-B * 0.6, L * 0.35, -B * 0.75, -L * 0.3, 0, -L / 2);
      ctx.closePath();
    };
    // A wake behind the stern.
    ctx.strokeStyle = "rgba(236, 240, 236, 0.55)";
    ctx.lineWidth = 0.8 * u;
    ctx.beginPath();
    ctx.moveTo(-B * 0.4, L * 0.45);
    ctx.lineTo(-B * 1.3, L * 0.95);
    ctx.moveTo(B * 0.4, L * 0.45);
    ctx.lineTo(B * 1.3, L * 0.95);
    ctx.stroke();
    shadow(hull);
    const g = ctx.createLinearGradient(-B / 2, 0, B / 2, 0);
    g.addColorStop(0, "#c08a52");
    g.addColorStop(0.5, "#8a5a2e");
    g.addColorStop(1, "#4e3018");
    hull();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = "#2e1c0e";
    ctx.lineWidth = 0.6 * u;
    ctx.stroke();
    // The inside, darker, and the crew as dots in the side's colour.
    ctx.save();
    ctx.scale(0.62, 0.8);
    hull();
    ctx.fillStyle = "#3d2614";
    ctx.fill();
    ctx.restore();
    const crew = big ? 5 : 3;
    for (let i = 0; i < crew; i++) {
      ctx.beginPath();
      ctx.arc(0, -L * 0.28 + (i * L * 0.56) / Math.max(1, crew - 1), 1.15 * u, 0, 2 * Math.PI);
      ctx.fillStyle = side.light;
      ctx.fill();
    }
    // Oars that dip in time.
    const dip = Math.sin(t * 3.2 + seed) * 0.35;
    ctx.strokeStyle = "#e9dcc0";
    ctx.lineWidth = 0.55 * u;
    for (const sgn of [-1, 1])
      for (let i = 0; i < (big ? 4 : 2); i++) {
        const oy = -L * 0.15 + i * L * 0.18;
        ctx.beginPath();
        ctx.moveTo(sgn * B * 0.35, oy);
        ctx.lineTo(sgn * B * 1.2, oy + (0.25 + dip) * B);
        ctx.stroke();
      }
    if (big) {
      // A square sail across the hull.
      ctx.fillStyle = "#efe3c6";
      ctx.strokeStyle = "#6b4a2a";
      ctx.lineWidth = 0.5 * u;
      ctx.fillRect(-B * 0.95, -L * 0.12, B * 1.9, 2.2 * u);
      ctx.strokeRect(-B * 0.95, -L * 0.12, B * 1.9, 2.2 * u);
      ctx.fillStyle = side.fill;
      ctx.fillRect(-B * 0.95, -L * 0.12 + 0.8 * u, B * 1.9, 0.6 * u);
    }
  } else if (kind === "horses") {
    // A horse's head and neck above the water, ripples round it.
    ctx.strokeStyle = "rgba(236, 240, 236, 0.6)";
    ctx.lineWidth = 0.6 * u;
    for (const r of [3.2, 5]) {
      ctx.beginPath();
      ctx.ellipse(0, 1.5 * u, r * u, r * 0.6 * u, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    const head = () => {
      ctx.beginPath();
      ctx.ellipse(0, -0.5 * u, 1.5 * u, 3.4 * u, 0, 0, 2 * Math.PI);
    };
    shadow(head);
    head();
    ctx.fillStyle = ["#6b4226", "#3b2416", "#8a6a48"][seed % 3]!;
    ctx.fill();
    ctx.fillStyle = "#1e130a";
    ctx.beginPath();
    ctx.ellipse(0, 1.4 * u, 0.9 * u, 1.6 * u, 0, 0, 2 * Math.PI);
    ctx.fill();
  } else {
    // An elephant from above: body, head, ears, trunk, shaded from the west.
    const body = () => {
      ctx.beginPath();
      ctx.ellipse(0, 2 * u, 5 * u, 7.5 * u, 0, 0, 2 * Math.PI);
    };
    shadow(body);
    const g = ctx.createLinearGradient(-5 * u, 0, 5 * u, 0);
    g.addColorStop(0, "#a9a39a");
    g.addColorStop(1, "#5d5852");
    ctx.fillStyle = g;
    body();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-4.6 * u, -4.6 * u, 3.2 * u, 2.6 * u, -0.5, 0, 2 * Math.PI);
    ctx.ellipse(4.6 * u, -4.6 * u, 3.2 * u, 2.6 * u, 0.5, 0, 2 * Math.PI);
    ctx.fillStyle = "#7d776f";
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -5 * u, 3.4 * u, 3 * u, 0, 0, 2 * Math.PI);
    ctx.fillStyle = "#8e8880";
    ctx.fill();
    ctx.strokeStyle = "#6e6860";
    ctx.lineWidth = 1.4 * u;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, -7.5 * u);
    ctx.quadraticCurveTo(1.5 * u, -10 * u, 0.5 * u, -11.5 * u);
    ctx.stroke();
    // A cloth in the side's colour on the back.
    ctx.fillStyle = side.fill;
    ctx.fillRect(-2.6 * u, 0, 5.2 * u, 4 * u);
  }
  ctx.restore();
}

/** Draws the painted ground at the moment's light: one rung, or two mixed while the time track moves. */
function paintedAt(ctx: Ctx, a: Assets, scene: Scene, m: Moment, scale: number, view: View): void {
  const pick = (r: string) => (a.fixedLight ? a.painted! : (a.paintings?.[r] ?? a.painted!));
  drawPainted(ctx, pick(m.light.rung), a, scene, m, scale, view);
  if (a.fixedLight || m.light.mix <= 0.003 || m.light.next === m.light.rung) return;
  const [W, H] = [ctx.canvas.width, ctx.canvas.height];
  const off = document.createElement("canvas");
  [off.width, off.height] = [W, H];
  drawPainted(off.getContext("2d")!, pick(m.light.next), a, scene, m, scale, view);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = m.light.mix;
  ctx.drawImage(off, 0, 0);
  ctx.restore();
}

/**
 * A strike in the painted look (#220): a hot core that flares and dies in the first third, short rays, and a ring that
 * widens to 34 units with a dark edge so it reads on light ground. `age` runs 0 to 1. From the second alone.
 */
function drawStrike(ctx: Ctx, x: number, y: number, age: number, u: number): void {
  ctx.save();
  const core = Math.max(0, 1 - age / 0.35);
  if (core > 0) {
    const r = (10 + 14 * (1 - core)) * u;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255, 252, 235, ${core.toFixed(3)})`);
    g.addColorStop(0.35, `rgba(255, 196, 90, ${(0.85 * core).toFixed(3)})`);
    g.addColorStop(1, "rgba(200, 80, 20, 0)");
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    ctx.globalCompositeOperation = "source-over";
    // Eight short rays.
    ctx.strokeStyle = `rgba(255, 240, 200, ${core.toFixed(3)})`;
    ctx.lineWidth = 2 * u;
    ctx.lineCap = "round";
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + 0.3;
      const [r0, r1] = [(7 + 10 * (1 - core)) * u, (14 + 16 * (1 - core)) * u];
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
      ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
      ctx.stroke();
    }
  }
  const ring = (8 + 26 * age) * u;
  ctx.globalAlpha = 1 - age;
  ctx.beginPath();
  ctx.arc(x, y, ring, 0, 2 * Math.PI);
  ctx.strokeStyle = "rgba(40, 18, 6, 0.8)";
  ctx.lineWidth = (5.5 - 3 * age) * u;
  ctx.stroke();
  ctx.strokeStyle = "#fff4d6";
  ctx.lineWidth = (3.2 - 1.8 * age) * u;
  ctx.stroke();
  ctx.restore();
}

/**
 * A camp (#220): an earth bank in a square with a palisade of stakes, tents in rows inside, and a pennant in the side's
 * colour. About twice a counter, so it reads as a place, not a body. One sign for a camp, never a size.
 */
function drawCamp(ctx: Ctx, x: number, y: number, s: number, side: { fill: string; light: string }, seed: number): void {
  const h = s / 2;
  ctx.save();
  ctx.translate(x, y);
  // The bank and its shadow.
  ctx.save();
  ctx.shadowColor = "rgba(30, 16, 10, 0.5)";
  ctx.shadowBlur = s * 0.12;
  ctx.shadowOffsetX = s * 0.06;
  ctx.shadowOffsetY = s * 0.08;
  ctx.fillStyle = "#9b7a4a";
  ctx.fillRect(-h, -h, s, s);
  ctx.restore();
  ctx.fillStyle = "#b8975f";
  ctx.fillRect(-h * 0.86, -h * 0.86, s * 0.86, s * 0.86);
  // The palisade: stakes round the square, gates in the middle of each side.
  ctx.fillStyle = "#4a2e14";
  const n = 9;
  for (let side4 = 0; side4 < 4; side4++) {
    for (let i = 0; i < n; i++) {
      if (i === (n - 1) / 2) continue;
      const t = -h * 0.93 + (i * s * 0.93) / (n - 1);
      const [px, py] = side4 === 0 ? [t, -h * 0.93] : side4 === 1 ? [h * 0.93, t] : side4 === 2 ? [-t, h * 0.93] : [-h * 0.93, -t];
      ctx.beginPath();
      ctx.arc(px, py, s * 0.035, 0, 2 * Math.PI);
      ctx.fill();
    }
  }
  // The two streets, then tents in four blocks.
  ctx.fillStyle = "rgba(90, 60, 30, 0.35)";
  ctx.fillRect(-h * 0.86, -s * 0.03, s * 0.86, s * 0.06);
  ctx.fillRect(-s * 0.03, -h * 0.86, s * 0.06, s * 0.86);
  for (const qx of [-1, 1]) for (const qy of [-1, 1]) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const tx = qx * h * (0.24 + 0.34 * i);
    const ty = qy * h * (0.24 + 0.34 * j);
    const w = s * 0.1;
    ctx.fillStyle = "rgba(40, 22, 8, 0.35)";
    ctx.fillRect(tx - w / 2 + s * 0.015, ty - w * 0.35 + s * 0.02, w, w * 0.7);
    ctx.fillStyle = (seed + i + j) % 3 === 0 ? side.light : "#efe2c2";
    ctx.beginPath();
    ctx.moveTo(tx - w / 2, ty + w * 0.35);
    ctx.lineTo(tx, ty - w * 0.4);
    ctx.lineTo(tx + w / 2, ty + w * 0.35);
    ctx.closePath();
    ctx.fill();
  }
  // The pennant on its pole by the gate.
  ctx.strokeStyle = "#2b1a0c";
  ctx.lineWidth = s * 0.025;
  ctx.beginPath();
  ctx.moveTo(-h * 0.55, -h * 0.05);
  ctx.lineTo(-h * 0.55, -h * 1.25);
  ctx.stroke();
  ctx.fillStyle = side.fill;
  ctx.beginPath();
  ctx.moveTo(-h * 0.55, -h * 1.25);
  ctx.lineTo(-h * 0.05, -h * 1.1);
  ctx.lineTo(-h * 0.55, -h * 0.95);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(20, 10, 4, 0.7)";
  ctx.lineWidth = s * 0.015;
  ctx.strokeRect(-h, -h, s, s);
  ctx.restore();
}

/** A column of smoke: soft puffs that rise and drift east, thinning as they go. From the second alone. */
function drawSmoke(ctx: Ctx, x: number, y: number, age: number, fade: number, u: number): void {
  ctx.save();
  for (let i = 0; i < 14; i++) {
    const born = i * 0.35;
    const life = age - born;
    if (life < 0) continue;
    const k = (life % 4.9) / 4.9;
    const r = (8 + 26 * k) * u;
    const px = x + (6 * k + 3 * Math.sin(i * 1.7 + life)) * u * 2;
    const py = y - (8 + 150 * k) * u;
    const g = ctx.createRadialGradient(px, py, 0, px, py, r);
    const al = 0.8 * (1 - k) * fade;
    g.addColorStop(0, `rgba(222, 214, 200, ${al.toFixed(4)})`);
    g.addColorStop(1, "rgba(222, 214, 200, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(px - r, py - r, 2 * r, 2 * r);
  }
  ctx.restore();
}

export const INK = {
  route: "#321911",
  halo: "rgba(240, 222, 178, 0.85)",
  column: "#4b2412",
  carthaginians: "#8a1f14",
  allobroges: "#24425f",
  fire: "255, 150, 40",
  flash: "#f4e7c6",
  font: "Georgia, 'Times New Roman', serif",
};

/**
 * Lying snow as a sheet the size of the stage: white, shaded by the relief's light, on ground above `above_m`, fading
 * in over `soft_m` and out with distance from the spot. Lakes are left as they are painted.
 */
export function snowSheet(stage: Assets["stage"], relief: Uint8Array, at: [number, number], s: { above_m: number; soft_m: number; radius_km: number }): HTMLCanvasElement {
  const c = document.createElement("canvas");
  [c.width, c.height] = [stage.width, stage.height];
  const image = new ImageData(stage.width, stage.height);
  const { west, north, cell } = stage.box;
  const R = s.radius_km * 1000;
  const ease = (u: number) => {
    const v = Math.min(1, Math.max(0, u));
    return v * v * (3 - 2 * v);
  };
  const i0 = Math.max(0, Math.floor((at[0] - R - west) / cell));
  const i1 = Math.min(stage.width, Math.ceil((at[0] + R - west) / cell));
  const j0 = Math.max(0, Math.floor((north - at[1] - R) / cell));
  const j1 = Math.min(stage.height, Math.ceil((north - at[1] + R) / cell));
  for (let j = j0; j < j1; j++) {
    const y = north - (j + 0.5) * cell;
    for (let i = i0; i < i1; i++) {
      const k = j * stage.width + i;
      if (relief[4 * k + 2]! & 1) continue;
      const h = (relief[4 * k + 1]! / 255) ** 2 * stage.relief.top;
      const high = ease((h - s.above_m) / s.soft_m);
      if (high <= 0) continue;
      const d = Math.hypot(west + (i + 0.5) * cell - at[0], y - at[1]);
      const near = 1 - ease((d - 0.55 * R) / (0.45 * R));
      if (near <= 0) continue;
      const lit = relief[4 * k]! / stage.relief.flat;
      const v = Math.min(1, Math.max(0.55, 0.6 + 0.42 * lit));
      image.data.set([Math.round(246 * v), Math.round(247 * v), Math.round(250 * v), Math.round(205 * high * near)], 4 * k);
    }
  }
  c.getContext("2d")!.putImageData(image, 0, 0);
  return c;
}

/** Stage metres to pixels, for a view and a picture. */
export function projector(view: View, W: number, H: number, scale: number) {
  const [uw, uh] = [W / scale, H / scale];
  return {
    x: (x: number) => ((x - view.x) / view.mpu + uw / 2) * scale,
    y: (y: number) => ((view.y - y) / view.mpu + uh / 2) * scale,
  };
}

function sheetOver(ctx: Ctx, sheet: HTMLCanvasElement, stage: Stage, view: View, scale: number, alpha: number): void {
  if (alpha <= 0.003) return;
  const [W, H] = [ctx.canvas.width, ctx.canvas.height];
  const [uw, uh] = [W / scale, H / scale];
  const cell = stage.box.cell;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(sheet, (view.x - (uw / 2) * view.mpu - stage.box.west) / cell, (stage.box.north - (view.y + (uh / 2) * view.mpu)) / cell, (uw * view.mpu) / cell, (uh * view.mpu) / cell, 0, 0, W, H);
  ctx.restore();
}

function haloText(ctx: Ctx, text: string, x: number, y: number, size: number, alpha: number, opts: { italic?: boolean; bold?: boolean; align?: CanvasTextAlign } = {}): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${opts.italic ? "italic " : ""}${opts.bold ? "bold " : ""}${size}px ${INK.font}`;
  ctx.textAlign = opts.align ?? "left";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.strokeStyle = INK.halo;
  ctx.lineWidth = size * 0.32;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = FRESCO.ink;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** Draws the moment. `view` is the scene's camera unless the preview's free camera replaces it. */
export function drawFrame(ctx: Ctx, a: Assets, scene: Scene, m: Moment, scale: number, view: View = m.view): void {
  const [W, H] = [ctx.canvas.width, ctx.canvas.height];
  const P = projector(view, W, H, scale);
  const u = scale;

  if (a.painted) {
    // Ground, rivers, path, woods, snow, light and paper, each a layer of its own; the signs below lie on top.
    paintedAt(ctx, a, scene, m, scale, view);
  } else {
    draw(ctx, { stage: a.stage, rivers: a.rivers }, a.ground, view, scale);
    sheetOver(ctx, a.snow, a.stage, view, scale, m.snow);
    texture(ctx);
    const moods: MoodNow[] = m.moods.map((q) => ({ mood: q.mood, strength: q.strength, spot: [P.x(q.x), P.y(q.y)], radius: (q.radius / view.mpu) * u }));
    drawMoods(ctx, moods, m.t);
  }

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // The route: short dashes, the grade `reconstructed` (docs/evidence.md), drawn as far as the moment says. In the
  // painted look the path is a layer of the ground, under the woods.
  const line = a.painted || !scene.route ? [] : routeUpTo(scene.route, m.route.to);
  if (line.length > 1) {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const path = () => {
      ctx.beginPath();
      line.forEach(([x, y], i) => (i ? ctx.lineTo(P.x(x), P.y(y)) : ctx.moveTo(P.x(x), P.y(y))));
    };
    ctx.setLineDash([]);
    ctx.strokeStyle = INK.halo;
    ctx.lineWidth = 4.6 * u;
    path();
    ctx.stroke();
    ctx.setLineDash([5 * u, 4.5 * u]);
    ctx.lineDashOffset = 0;
    ctx.strokeStyle = INK.route;
    ctx.lineWidth = 2.2 * u;
    path();
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Marks: signs, not soldiers; their size is in layout units and claims no number.
  const pt = a.painted;
  for (const k of m.marks) {
    const [x, y] = [P.x(k.x), P.y(k.y)];
    if (x < -50 * u || y < -50 * u || x > W + 50 * u || y > H + 50 * u) continue;
    ctx.globalAlpha = k.alpha;
    if (pt && PROPS.has(k.kind) && !a.counterProps) {
      const what = KIND_SIGNS[k.kind] ?? KIND_SIGNS.column!;
      drawProp(ctx, k.kind, x, y, u * (k.size ?? 1) * Math.max(0.6, Math.min(1.4, 14 / view.mpu)), k.facing, k.alpha, k.index + 1, m.t, pt.theme.sides[sideKey(k)] ?? pt.theme.sides[what.side] ?? pt.theme.sides.column!);
    } else if (pt && k.element === "camp") {
      const what = KIND_SIGNS[k.kind] ?? KIND_SIGNS.column!;
      drawCamp(ctx, x, y, counterSize(view.mpu, false) * 2.2 * u, pt.theme.sides[sideKey(k)] ?? pt.theme.sides[what.side] ?? pt.theme.sides.column!, k.index + 1);
    } else if (pt && k.kind !== "fire") {
      // Painted look: a wood counter. One diagonal for the marching column, crossed diagonals for the others; a
      // counter going over the edge turns, shrinks and fades.
      const column = k.kind === "column";
      const what = KIND_SIGNS[k.kind] ?? KIND_SIGNS.column!;
      const side = pt.theme.sides[sideKey(k)] ?? pt.theme.sides[what.side] ?? pt.theme.sides.column!;
      // Boats and swimming horses are smaller than the troops they carry or follow, so the river reads between them.
      const small = k.kind === "boats" || k.kind === "horses" || k.kind === "ships" ? 0.72 : 1;
      // The catalogue element picks the sign where it says more than the old kind did (#182).
      const sign: Sign = k.element === "counter.horse" ? "horse" : k.element === "counter.foot" ? "foot" : what.sign;
      const size = counterSize(view.mpu, column) * small * u * (1 - 0.45 * k.falling);
      const [rx, ry, turn] = rub(k, x, y, size, m.t, P);
      counter(ctx, x + rx, y + ry, size, side, sign, pt.counters, { alpha: 1 - 0.7 * k.falling, turn: k.falling * 2.4 + turn, seed: k.index + 1, crack: k.crack ?? 0 });
    } else if (k.kind === "fire") {
      const flicker = 0.78 + 0.22 * Math.sin(m.t * 9.1 + k.index * 1.7) * Math.sin(m.t * 5.3 + k.index * 0.9);
      const r = (pt ? 13 : 6) * u;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255, 236, 170, ${(0.95 * flicker).toFixed(4)})`);
      g.addColorStop(0.3, `rgba(${INK.fire}, ${(0.75 * flicker).toFixed(4)})`);
      g.addColorStop(1, `rgba(${INK.fire}, 0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    } else if (k.kind === "allobroges") {
      const s = 6 * u;
      ctx.beginPath();
      ctx.moveTo(x, y - s);
      ctx.lineTo(x + s * 0.9, y + s * 0.6);
      ctx.lineTo(x - s * 0.9, y + s * 0.6);
      ctx.closePath();
      ctx.lineWidth = 1.6 * u;
      ctx.strokeStyle = INK.halo;
      ctx.stroke();
      ctx.fillStyle = INK.allobroges;
      ctx.fill();
    } else {
      if (k.from) {
        // The way it went over the edge, fading behind it.
        const [fx, fy] = [P.x(k.from[0]), P.y(k.from[1])];
        const g = ctx.createLinearGradient(fx, fy, x, y);
        g.addColorStop(0, "rgba(75, 36, 18, 0)");
        g.addColorStop(1, "rgba(75, 36, 18, 0.9)");
        ctx.globalAlpha = 1 - 0.6 * k.falling;
        ctx.strokeStyle = g;
        ctx.lineWidth = 2.6 * u;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      const r = (k.kind === "carthaginians" ? 4.2 : 3.4) * u * (1 - 0.3 * k.falling);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      ctx.lineWidth = 1.4 * u;
      ctx.strokeStyle = INK.halo;
      ctx.stroke();
      ctx.fillStyle = k.kind === "carthaginians" ? INK.carthaginians : INK.column;
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // Strikes: a burst of light, then a ring that widens and fades (element v2, #220: the old ring alone was not seen).
  for (const f of m.flashes) {
    const [x, y] = [P.x(f.x), P.y(f.y)];
    if (pt) {
      drawStrike(ctx, x, y, f.age, u);
      continue;
    }
    ctx.globalAlpha = 1 - f.age;
    ctx.lineWidth = (4.2 - 2.4 * f.age) * u;
    ctx.strokeStyle = INK.flash;
    ctx.beginPath();
    ctx.arc(x, y, (6 + 20 * f.age) * u, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.strokeStyle = INK.carthaginians;
    ctx.lineWidth = 2 * u;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  for (const sm of m.smoke) drawSmoke(ctx, P.x(sm.x), P.y(sm.y), sm.age, sm.fade, u);

  // Arrows: a gesture that arcs over the ground, so it does not read as a way marched. It grows from its start.
  for (const ar of m.arrows) {
    const [x0, y0] = [P.x(ar.from[0]), P.y(ar.from[1])];
    const [xe, ye] = [P.x(ar.to[0]), P.y(ar.to[1])];
    const len = Math.hypot(xe - x0, ye - y0);
    // The control point lifts the middle by a fifth of the length, on the upper side of the picture.
    let [nx, ny] = [-(ye - y0) / len, (xe - x0) / len];
    if (ny > 0) [nx, ny] = [-nx, -ny];
    const [cx, cy] = [(x0 + xe) / 2 + nx * len * 0.2, (y0 + ye) / 2 + ny * len * 0.2];
    // The first part of the curve, up to `grow` (de Casteljau).
    const g = ar.grow;
    const [qx, qy] = [x0 + (cx - x0) * g, y0 + (cy - y0) * g];
    const [x1, y1] = [(1 - g) ** 2 * x0 + 2 * (1 - g) * g * cx + g * g * xe, (1 - g) ** 2 * y0 + 2 * (1 - g) * g * cy + g * g * ye];
    const ang = Math.atan2(y1 - qy, x1 - qx);
    const head = 12 * u;
    for (const [style, width] of [[pt ? "rgba(30, 18, 8, 0.7)" : INK.halo, 6.5], [pt ? pt.theme.fonts.cream : FRESCO.ink, 3]] as const) {
      ctx.strokeStyle = style;
      ctx.fillStyle = style;
      ctx.lineWidth = width * u;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(qx, qy, x1 - Math.cos(ang) * head * 0.6, y1 - Math.sin(ang) * head * 0.6);
      ctx.stroke();
      const grow = width > 4 ? 1.5 * u : 0;
      ctx.beginPath();
      ctx.moveTo(x1 + Math.cos(ang) * grow, y1 + Math.sin(ang) * grow);
      ctx.lineTo(x1 - Math.cos(ang - 0.42) * (head + grow), y1 - Math.sin(ang - 0.42) * (head + grow));
      ctx.lineTo(x1 - Math.cos(ang + 0.42) * (head + grow), y1 - Math.sin(ang + 0.42) * (head + grow));
      ctx.closePath();
      ctx.fill();
    }
  }

  // Highlights: a warm glow runs along the line, then breathes while the voice names it.
  for (const hl of m.highlights ?? []) drawHighlight(ctx, hl.points.map(([x, y]) => [P.x(x), P.y(y)] as [number, number]), hl.grow, hl.alpha, m.t, u);

  // Volleys: each arrow arcs through the air, its shadow on the ground below it, and stays stuck a moment.
  for (const sh of m.shots ?? []) drawShot(ctx, P.x(sh.from[0]), P.y(sh.from[1]), P.x(sh.to[0]), P.y(sh.to[1]), sh.u, sh.stuck, sh.seed, u);

  // Words on screen: only what the eye needs (docs/storytelling.md).
  for (const tx of m.texts) {
    if (pt) {
      // Painted look: names in capitals on the map, the counter on the date scroll, anything else on a sheet.
      ctx.globalAlpha = tx.alpha;
      if ((tx.kind === "route-label" || tx.kind === "label") && tx.at) label(ctx, pt.theme, tx.text, P.x(tx.at[0]), P.y(tx.at[1]), u);
      else if (tx.kind === "counter" && tx.screen) scroll(ctx, pt.theme, tx.text, u, tx.screen[0] * W, tx.screen[1] * H - 17 * u);
      else if (tx.screen) caption(ctx, pt.theme, tx.text, tx.screen[0] * W, tx.screen[1] * H, u);
      ctx.globalAlpha = 1;
    } else if ((tx.kind === "route-label" || tx.kind === "label") && tx.at) {
      haloText(ctx, tx.text, P.x(tx.at[0]), P.y(tx.at[1]), 15 * u, tx.alpha, { italic: true, align: "center" });
    } else if (tx.kind === "counter" && tx.screen) {
      haloText(ctx, tx.text, tx.screen[0] * W, tx.screen[1] * H, 30 * u, tx.alpha, { bold: true });
    } else if (tx.screen) {
      const size = 17 * u;
      ctx.save();
      ctx.font = `${size}px ${INK.font}`;
      const w = ctx.measureText(tx.text).width + 28 * u;
      ctx.globalAlpha = tx.alpha * 0.8;
      ctx.fillStyle = "rgba(240, 226, 190, 0.92)";
      ctx.fillRect(tx.screen[0] * W - w / 2, tx.screen[1] * H - size * 0.95, w, size * 1.9);
      ctx.restore();
      haloText(ctx, tx.text, tx.screen[0] * W, tx.screen[1] * H, size, tx.alpha, { align: "center" });
    }
  }
  ctx.restore();
  credit(ctx, scale);
}

/** The snow spot of a scene, for building its sheet. */
export const snowSpot = (scene: Scene): [number, number] => (scene.file.snow ? place(scene.route, scene.file.snow.around, scene.named) : [0, 0]);

/**
 * A counter in a fight (storyboard v5): it closes on its foe until the two faces touch, then the two rub slowly against
 * each other, sliding along the line where they meet and pushing back and forth. In layout units, so it reads the same
 * at any width. Returns the offset from where the counter stands and a small turn.
 */
export function rub(k: { foe?: [number, number]; engage?: number; index: number }, x: number, y: number, size: number, t: number, P: { x: (m: number) => number; y: (m: number) => number }): [number, number, number] {
  if (!k.foe || !k.engage) return [0, 0, 0];
  const [fx, fy] = [P.x(k.foe[0]), P.y(k.foe[1])];
  const D = Math.hypot(fx - x, fy - y);
  if (D < 1e-6) return [0, 0, 0];
  const [dx, dy] = [(fx - x) / D, (fy - y) / D];
  // Faces touch a little inside each other: the counters press, they do not merely meet. A foe farther off than three
  // counters is only leant towards: the scene must bring the bodies together, the rub does not carry them.
  const close = (D <= size * 3 ? Math.max(0, (D - size * 0.9) / 2) : size * 0.3) * k.engage;
  // Slow: one push about every three seconds, one slide every five.
  const push = Math.sin(t * 2.1 + k.index * 0.9) * 0.07 * size * k.engage;
  const slide = Math.sin(t * 1.25) * 0.14 * size * k.engage;
  const turn = Math.sin(t * 1.7 + k.index) * 0.05 * k.engage;
  return [dx * (close + push) - dy * slide, dy * (close + push) + dx * slide, turn];
}

/** One arrow of a volley: in flight, lifted off its ground shadow by a high arc; then stuck slanting in the ground. */
export function drawShot(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, f: number, stuck: number, seed: number, u: number): void {
  const len = 11 * u;
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const arc = Math.min(160 * u, dist * 0.45);
  const at = (q: number): [number, number, number] => [x0 + (x1 - x0) * q, y0 + (y1 - y0) * q, 4 * arc * q * (1 - q)];
  ctx.save();
  ctx.lineCap = "round";
  if (f < 1) {
    const [gx, gy, lift] = at(f);
    const [hx, hy, hl] = at(Math.min(1, f + 0.02));
    const ang = Math.atan2(hy - hl - (gy - lift), hx - gx);
    const [dx, dy] = [Math.cos(ang), Math.sin(ang)];
    const g = Math.atan2(y1 - y0, x1 - x0);
    // The shadow on the ground, faint and blurred by height.
    ctx.strokeStyle = `rgba(20, 14, 6, ${(0.3 * (1 - lift / (arc + 1) * 0.6)).toFixed(3)})`;
    ctx.lineWidth = 1.6 * u;
    ctx.beginPath();
    ctx.moveTo(gx - Math.cos(g) * len, gy - Math.sin(g) * len);
    ctx.lineTo(gx, gy);
    ctx.stroke();
    const [x, y] = [gx, gy - lift];
    ctx.strokeStyle = "rgba(28, 20, 10, 0.95)";
    ctx.lineWidth = 1.6 * u;
    ctx.beginPath();
    ctx.moveTo(x - dx * len, y - dy * len);
    ctx.lineTo(x, y);
    ctx.stroke();
    // Fletching, pale.
    ctx.strokeStyle = "rgba(250, 244, 226, 0.85)";
    ctx.lineWidth = 1.1 * u;
    const [ex, ey] = [x - dx * len, y - dy * len];
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - dx * 3 * u - dy * s * 2.2 * u, ey - dy * 3 * u + dx * s * 2.2 * u);
      ctx.stroke();
    }
  } else {
    const alpha = Math.max(0, 1 - stuck / 2.5);
    if (alpha > 0.01) {
      // Stuck: a short shaft slanting back the way it came, its shadow on the ground.
      const g = Math.atan2(y1 - y0, x1 - x0) + Math.PI + (((seed * 0.618) % 1) - 0.5) * 0.5;
      const l = 6 * u;
      ctx.strokeStyle = `rgba(20, 14, 6, ${(0.3 * alpha).toFixed(3)})`;
      ctx.lineWidth = 1.4 * u;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + Math.cos(g) * l * 1.3 + 2 * u, y1 + Math.sin(g) * l * 0.6 + 1.5 * u);
      ctx.stroke();
      ctx.strokeStyle = `rgba(28, 20, 10, ${(0.95 * alpha).toFixed(3)})`;
      ctx.lineWidth = 1.5 * u;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + Math.cos(g) * l, y1 + Math.sin(g) * l - l * 0.7);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** A highlight along a line in picture units: drawn up to `grow` of its length, a soft wide glow under a bright core. */
export function drawHighlight(ctx: CanvasRenderingContext2D, pts: [number, number][], grow: number, alpha: number, t: number, u: number): void {
  if (pts.length < 2 || grow <= 0 || alpha <= 0) return;
  const lens = [0];
  for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  const end = lens[lens.length - 1]! * Math.min(1, grow);
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0]![0], pts[0]![1]);
    for (let i = 1; i < pts.length; i++) {
      if (lens[i]! <= end) { ctx.lineTo(pts[i]![0], pts[i]![1]); continue; }
      const f = (end - lens[i - 1]!) / (lens[i]! - lens[i - 1]! || 1);
      ctx.lineTo(pts[i - 1]![0] + (pts[i]![0] - pts[i - 1]![0]) * f, pts[i - 1]![1] + (pts[i]![1] - pts[i - 1]![1]) * f);
      break;
    }
  };
  // Once it has run its length it breathes slowly, about every two seconds.
  const breathe = grow >= 1 ? 0.8 + 0.2 * Math.sin(t * 3.1) : 1;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.globalCompositeOperation = "screen";
  for (const [w, a, blur] of [[20, 0.22, 16], [9, 0.3, 6], [3, 0.55, 2]] as const) {
    ctx.strokeStyle = `rgba(240, 190, 90, ${(a * alpha * breathe).toFixed(3)})`;
    ctx.lineWidth = w * u;
    ctx.shadowColor = `rgba(255, 210, 120, ${(0.8 * alpha).toFixed(3)})`;
    ctx.shadowBlur = blur * u;
    path();
    ctx.stroke();
  }
  ctx.restore();
}
