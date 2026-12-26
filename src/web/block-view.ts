/**
 * A scene's picture in the block style (#435): the ground and what stands on it from WebGL (blocks.ts), and over it, flat,
 * what is ink and not a thing: wakes, rings on the water, lead lines, fires, strikes, smoke, arrows, highlights, words.
 * Stills, the editor and later the film call it the same way, through drawFrame (frame.ts).
 */
import type { BlockGround } from "../scene/block-ground.ts";
import { clearings, H, type Plan, planAt, sizeAt } from "../scene/blocks.ts";
import type { Moment, Scene, View } from "../scene/model.ts";
import { BlockRenderer, TILT } from "./blocks.ts";
import { drawArrow, drawHighlight, drawShot, drawSmoke, drawStrike } from "./effects.ts";
import { credit } from "./ground.ts";

type Ctx = CanvasRenderingContext2D;

/** Captions and names (docs/style.md: a dark plate with a bronze line and light text; names cream with a soft shadow). */
const INK = { plate: "rgba(8, 8, 13, 0.78)", line: "#8a6a3a", text: "#e6d6ac", name: "#fbf6e8", water: "205, 220, 228", rope: "216, 190, 140", halo: "rgba(12, 9, 14, 0.7)", credit: "rgba(230, 214, 172, 0.55)" };

async function letters(): Promise<void> {
  for (const [family, file, weight] of [["Cinzel", "Cinzel.ttf", "400 900"], ["Alegreya Sans", "AlegreyaSans-Medium.ttf", "500"]] as const) document.fonts.add(await new FontFace(family, `url(/web/fonts/${file})`, { weight }).load());
}
let fonts: Promise<void> | null = null;

function ground(base: string): Promise<BlockGround> {
  return new Promise((ok, no) => {
    const w = new Worker("/web/block-worker.ts", { type: "module" });
    const end = (f: () => void) => (w.terminate(), f());
    w.onmessage = (e: MessageEvent<{ ground?: BlockGround; failed?: string }>) => end(() => (e.data.ground ? ok(e.data.ground) : no(new Error(`the ground of ${base}: ${e.data.failed}`))));
    w.onerror = (e) => end(() => no(new Error(`the ground of ${base}: ${e.message || "the worker did not start"}`)));
    w.postMessage(base);
  });
}

/** One stage's renderer for the page: kept from edit to edit, let go when another stage is shown. */
let kept: { base: string; view: Promise<BlockView> } | null = null;
export function blockView(base: string): Promise<BlockView> {
  if (kept?.base === base) return kept.view;
  const view = Promise.all([ground(base), (fonts ??= letters())]).then(([g]) => new BlockView(new BlockRenderer(g)));
  kept = { base, view };
  // A failure is not kept: the next try starts again.
  view.catch(() => kept?.view === view && (kept = null));
  return view;
}

export class BlockView {
  /** One layout unit up the picture is this many times the ground metres of one unit across: the camera looks down slanted. */
  readonly lean = 1 / Math.sin(TILT);
  readonly card: boolean;
  /** How many times finer the picture is drawn before it is made smaller. */
  ss = 1.5;
  private readonly r: BlockRenderer;
  private planted = "";
  private last: Scene | null = null;

  constructor(r: BlockRenderer) {
    this.r = r;
    this.card = r.card;
  }

  /** Points the camera without drawing, for `px` and `ground`. */
  aim(v: View, w: number, h: number): void {
    this.r.aim(v, w, h);
  }
  px(p: readonly [number, number]): [number, number] {
    return this.r.px(p[0], p[1]);
  }
  ground(x: number, y: number): [number, number] {
    return this.r.ground(x, y);
  }

  draw(ctx: Ctx, scene: Scene, m: Moment, u: number, view: View = m.view): void {
    const [w, h] = [ctx.canvas.width, ctx.canvas.height];
    if (scene !== this.last) {
      this.last = scene;
      const clear = clearings(scene);
      const key = clear.map((p) => p.map((q) => Math.round(q / 60)).join()).sort().join(" ");
      if (key !== this.planted) this.r.plant(clear);
      this.planted = key;
    }
    const plan = planAt(scene, this.r.on, m.t, view, m);
    this.r.draw(plan, w, h, { ss: this.ss });
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.drawImage(this.r.canvas, 0, 0, w, h);
    this.moods(ctx, m, u, view);
    this.water(ctx, plan, u);
    this.over(ctx, m, u);
    ctx.restore();
    credit(ctx, u, undefined, INK.credit);
  }

  /** Danger darkens the picture's edges round its place, relief lights it; night is the renderer's own light. */
  private moods(ctx: Ctx, m: Moment, u: number, view: View): void {
    const [w, h] = [ctx.canvas.width, ctx.canvas.height];
    for (const q of m.moods) {
      if (q.mood === "night" || q.strength <= 0.003) continue;
      const [x, y] = this.px([q.x, q.y]);
      const r0 = Math.max((q.radius / view.mpu) * u, 0.2 * h);
      const g = ctx.createRadialGradient(x, y, r0 * 0.6, x, y, r0 + 0.8 * h);
      const danger = q.mood === "danger";
      const k = q.strength * (danger ? 0.72 + 0.03 * Math.sin(m.t * 4.2) : 0.3);
      g.addColorStop(0, danger ? "rgba(20, 4, 2, 0)" : `rgba(255, 200, 110, ${k.toFixed(4)})`);
      g.addColorStop(1, danger ? `rgba(20, 4, 2, ${k.toFixed(4)})` : "rgba(255, 200, 110, 0)");
      ctx.save();
      if (!danger) ctx.globalCompositeOperation = "soft-light";
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  /** Wakes, rings round swimmers, the lines horses are led by. */
  private water(x: Ctx, p: Plan, u: number): void {
    const t = p.t;
    const dim = 1 - 0.45 * p.light.night;
    // Ink does not get thinner than half on wide pictures, where the boats are smaller.
    const fine = u * sizeAt(p.view.mpu);
    x.lineCap = "round";
    for (const o of p.flat.wakes) {
      if (o.alpha < 0.3) continue;
      const [cx, cy] = [Math.cos(o.h), -Math.sin(o.h)];
      const half = (o.raft ? 0.5 : 0.48) * o.s;
      for (const v of [-1, 1]) for (let k = 0; k < 2; k++) {
        const ph = (t * 0.55 + k * 0.5 + H(o.id, 3)) % 1;
        const [f, s] = [half * (0.75 - 1.5 * ph), (o.raft ? 0.3 : 0.17) * o.s + ph * 0.24 * o.s];
        const at = (q: number, r: number) => this.r.px(o.x + q * cx + v * r * cy, o.y + q * cy - v * r * cx, o.z + 1);
        const [a, b, e] = [at(f, s), at(f - 0.18 * o.s, s + 0.05 * o.s), at(f - 0.36 * o.s, s + 0.13 * o.s)];
        x.strokeStyle = `rgba(${INK.water}, ${(0.5 * (1 - ph) * dim * o.alpha).toFixed(4)})`;
        x.lineWidth = 1.5 * fine * (1 - 0.6 * ph);
        x.beginPath();
        x.moveTo(...a);
        x.quadraticCurveTo(...b, ...e);
        x.stroke();
      }
    }
    for (const o of p.flat.rings) for (let k = 0; k < 2; k++) {
      const ph = (t * 0.9 + k * 0.5 + H(o.id, 5)) % 1;
      const [X, Y] = this.r.px(o.x, o.y, o.z + 1);
      const r = ((o.r * (0.8 + ph)) / p.view.mpu) * u;
      x.strokeStyle = `rgba(${INK.water}, ${(0.5 * (1 - ph) * dim * o.alpha).toFixed(4)})`;
      x.lineWidth = 1.3 * fine * (1 - 0.6 * ph);
      x.beginPath();
      x.ellipse(X, Y, r * 1.2, r * 0.75, 0, 0.2 + H(o.id, k) * 2, 3.6 + H(o.id, k) * 2);
      x.stroke();
    }
    x.lineWidth = 1.1 * fine;
    for (const o of p.flat.ropes) {
      const [a, d] = [this.r.px(...o.from), this.r.px(...o.to)];
      x.strokeStyle = `rgba(${INK.rope}, ${(0.75 * dim * o.alpha).toFixed(4)})`;
      x.beginPath();
      x.moveTo(...a);
      x.quadraticCurveTo((a[0] + d[0]) / 2, (a[1] + d[1]) / 2 + 5 * fine, ...d);
      x.stroke();
    }
    for (const f of p.flat.fires) {
      const [X, Y] = this.r.px(f.x, f.y, f.z);
      const flicker = 0.78 + 0.22 * Math.sin(t * 9.1 + f.id * 1.7) * Math.sin(t * 5.3 + f.id * 0.9);
      x.save();
      x.globalAlpha = f.alpha;
      x.globalCompositeOperation = "lighter";
      for (const [r, a] of [[30, 0.35], [9, 0.95]] as const) {
        const g = x.createRadialGradient(X, Y, 0, X, Y, r * u);
        g.addColorStop(0, `rgba(255, 214, 130, ${(a * flicker).toFixed(4)})`);
        g.addColorStop(0.35, `rgba(240, 120, 40, ${(a * 0.6 * flicker).toFixed(4)})`);
        g.addColorStop(1, "rgba(200, 60, 20, 0)");
        x.fillStyle = g;
        x.fillRect(X - r * u, Y - r * u, 2 * r * u, 2 * r * u);
      }
      x.restore();
    }
  }

  /** Effects and words, the same moments every look shows. */
  private over(ctx: Ctx, m: Moment, u: number): void {
    const [w, h] = [ctx.canvas.width, ctx.canvas.height];
    for (const f of m.flashes) drawStrike(ctx, ...this.px([f.x, f.y]), f.age, u);
    ctx.globalAlpha = 1;
    for (const s of m.smoke) drawSmoke(ctx, ...this.px([s.x, s.y]), s.age, s.fade, u);
    for (const a of m.arrows) drawArrow(ctx, this.px(a.from), this.px(a.to), a.grow, u, INK.halo, INK.name);
    for (const l of m.highlights ?? []) drawHighlight(ctx, l.points.map((p) => this.px(p)), l.grow, l.alpha, m.t, u);
    for (const s of m.shots ?? []) drawShot(ctx, ...this.px(s.from), ...this.px(s.to), s.u, s.stuck, s.seed, u);
    for (const s of m.texts) {
      if (s.alpha <= 0) continue;
      ctx.save();
      ctx.globalAlpha = s.alpha;
      ctx.textBaseline = "middle";
      if (s.at) {
        const [x, y] = this.px(s.at);
        ctx.font = `700 ${14 * u}px Cinzel`;
        (ctx as Ctx & { letterSpacing: string }).letterSpacing = `${0.8 * u}px`;
        ctx.textAlign = "center";
        ctx.shadowColor = "rgba(5, 5, 9, 0.95)";
        ctx.shadowBlur = 5 * u;
        ctx.lineJoin = "round";
        ctx.strokeStyle = "rgba(8, 8, 13, 0.55)";
        ctx.lineWidth = 3 * u;
        ctx.strokeText(s.text.toUpperCase(), x, y);
        ctx.fillStyle = INK.name;
        ctx.fillText(s.text.toUpperCase(), x, y);
      } else if (s.screen) {
        const day = s.kind === "counter";
        ctx.font = day ? `700 ${20 * u}px Cinzel` : `500 ${25 * u}px "Alegreya Sans"`;
        ctx.textAlign = "center";
        const text = day ? s.text.toUpperCase() : s.text;
        const wide = ctx.measureText(text).width + 36 * u;
        const tall = (day ? 38 : 44) * u;
        // A day stands from its place to the right, a caption around its place.
        const [x, y] = [s.screen[0] * w + (day ? wide / 2 : 0), s.screen[1] * h];
        ctx.fillStyle = INK.plate;
        ctx.fillRect(x - wide / 2, y - tall / 2, wide, tall);
        ctx.fillStyle = INK.line;
        ctx.fillRect(x - wide / 2, y - tall / 2, wide, 1.6 * u);
        ctx.fillStyle = INK.text;
        ctx.fillText(text, x, y + u);
      }
      ctx.restore();
    }
  }
}
