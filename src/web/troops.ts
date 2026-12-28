/**
 * The other two looks of troops close up (#551), drawn from the same blocks of the plan: a living mass of small round
 * pieces, and small figures. What a block does (`act`) moves them; a block without it stays a block. Every picture
 * follows from the plan and the second alone. How many pieces or men a block has counts nobody
 * (docs/features/renderer/README.md, "What no fact backs").
 */
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import style from "../../data/block-style.json" with { type: "json" };
import type { Footing } from "../scene/block-ground.ts";
import { type Act, type Block, H } from "../scene/blocks.ts";
import { paint } from "./block-shapes.ts";

type Many = (g: T.BufferGeometry, n: number) => T.InstancedMesh;
/** At most so many small pieces of a kind, bodies of a kind and horses in one picture. */
const MAX = { pieces: 24000, men: 5000, horses: 2000 };
/** How tall a man stands against the ground he has: far more than in life, or nobody would see him. */
const MEN_TALL = 1.65;
const C = style.sides as unknown as Record<string, { top: string; side: string; mark: string }>;
const TAU = Math.PI * 2;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (v: number) => { const u = clamp(v); return u * u * (3 - 2 * u); };
/** Smooth chance over time or place, -1 to 1. */
const noise = (v: number, k: number) => { const i = Math.floor(v), f = smooth(v - i); return 2 * (H(i, k) * (1 - f) + H(i + 1, k) * f) - 1; };

const SKIN = "#8f6846", HAIR = "#3a2517", LEATHER = "#4a3524", HORSE = "#4a3021";
const at = (g: T.BufferGeometry, x: number, y: number, z: number, c: string, turn?: [number, number, number]) => {
  if (turn) g.rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]);
  return paint(g.translate(x, y, z), c);
};
/**
 * A man one unit tall, looking along x; every part turns about its own joint, and white takes the side's colour. He is
 * plain on purpose: a helmet, a shield or a weapon says something about the past, so it comes with a fact (#512).
 */
function man() {
  const W = "#ffffff";
  const leg = (z: number) => mergeGeometries([at(new T.CylinderGeometry(0.062, 0.045, 0.44, 7), 0, -0.22, z, SKIN), at(new T.BoxGeometry(0.17, 0.06, 0.09), 0.035, -0.43, z, LEATHER)])!;
  return {
    body: mergeGeometries([at(new T.SphereGeometry(0.1, 10, 8), 0, 0.89, 0, SKIN), at(new T.SphereGeometry(0.113, 10, 7, 0, TAU, 0, 1.7), -0.025, 0.905, 0, HAIR)])!,
    cloth: mergeGeometries([at(new T.CylinderGeometry(0.17, 0.15, 0.36, 10).scale(0.75, 1, 1.12), 0, 0.62, 0, W), at(new T.CylinderGeometry(0.15, 0.21, 0.2, 10).scale(0.85, 1, 1), 0, 0.4, 0, W), at(new T.SphereGeometry(0.2, 10, 6).scale(0.9, 0.45, 1.45), -0.01, 0.77, 0, W)])!,
    left: leg(-0.085),
    right: leg(0.085),
    arm: at(new T.CylinderGeometry(0.05, 0.036, 0.4, 7), 0, -0.2, 0, SKIN),
  };
}
/** A horse one unit tall, looking along x. */
function horse() {
  return {
    body: mergeGeometries([
      at(new T.SphereGeometry(0.2, 10, 8).scale(2.1, 1, 0.85), 0, 0.72, 0, HORSE),
      at(new T.CylinderGeometry(0.09, 0.15, 0.46, 8), 0.46, 0.95, 0, HORSE, [0, 0, -0.7]),
      at(new T.SphereGeometry(0.085, 8, 6).scale(1.9, 1, 0.9), 0.7, 1.1, 0, HORSE, [0, 0, -0.4]),
      at(new T.ConeGeometry(0.06, 0.4, 6), -0.5, 0.62, 0, "#241812", [0, 0, -0.35]),
    ])!,
    blanket: paint(new T.SphereGeometry(0.215, 10, 8).scale(1.35, 1.02, 0.95).translate(-0.1, 0.735, 0), "#ffffff"),
    left: mergeGeometries([-0.09, 0.09].map((z) => at(new T.CylinderGeometry(0.05, 0.035, 0.58, 6), 0, -0.29, z, HORSE)))!,
  };
}

export class TroopFigures {
  private readonly look: "mass" | "men";
  private readonly m: Record<string, T.InstancedMesh> = {};
  private readonly n: Record<string, number> = {};
  private readonly M = new T.Matrix4();
  private readonly A = new T.Matrix4();
  private readonly B = new T.Matrix4();
  private readonly P = new T.Vector3();
  private readonly S = new T.Vector3();
  private readonly Q = new T.Quaternion();
  private readonly E = new T.Euler(0, 0, 0, "YXZ");
  private readonly K = new T.Color();
  constructor(look: "mass" | "men", many: Many) {
    this.look = look;
    const add = (k: string, g: T.BufferGeometry, n: number) => {
      (this.m[k] = many(g, n)).setColorAt(0, new T.Color());
    };
    if (look === "mass") {
      add("piece", paint(new T.SphereGeometry(0.5, 9, 6, 0, TAU, 0, Math.PI / 2).scale(1, 1.1, 1).translate(0, 0.45, 0), "#ffffff"), MAX.pieces);
      add("foot", paint(new T.CylinderGeometry(0.5, 0.55, 0.5, 9, 1, true).translate(0, 0.22, 0), "#8a8a8a"), MAX.pieces);
      return;
    }
    for (const [k, g] of Object.entries(man())) add(`m.${k}`, g, k === "arm" ? 2 * MAX.men : MAX.men);
    for (const [k, g] of Object.entries(horse())) add(`h.${k}`, g, MAX.horses);
  }
  /** Nothing of this look is in the picture. */
  clear(): void {
    for (const o of Object.values(this.m)) o.count = 0;
  }
  private put(k: string, m: T.Matrix4, c: string | null, light = 1): void {
    const o = this.m[k]!, i = this.n[k] ?? 0;
    if (i >= o.instanceMatrix.count) throw new Error(`too many troops for the look "${this.look}": at most ${o.instanceMatrix.count} of a kind in one picture`);
    o.setMatrixAt(i, m);
    o.setColorAt(i, (c ? this.K.set(c) : this.K.setRGB(1, 1, 1)).multiplyScalar(light));
    this.n[k] = i + 1;
  }
  /** What a joint does to what hangs on it: moved to it, turned about it. */
  private joint(base: T.Matrix4, x: number, y: number, z: number, rz: number, ry = 0): T.Matrix4 {
    return this.B.multiplyMatrices(base, this.A.makeRotationFromEuler(this.E.set(0, ry, rz)).setPosition(x, y, z));
  }
  /** Draws the blocks that say what they do, and gives back the others. */
  draw(list: readonly Block[], on: Footing, t: number): Block[] {
    for (const k of Object.keys(this.m)) this.n[k] = 0;
    const rest: Block[] = [];
    for (const q of list) {
      if (!q.act || !C[q.side]) rest.push(q);
      else if (this.look === "mass") this.mass(q, q.act, on, t);
      else this.men(q, q.act, on, t);
    }
    for (const [k, o] of Object.entries(this.m)) {
      o.count = this.n[k]!;
      o.instanceMatrix.needsUpdate = o.instanceColor!.needsUpdate = true;
    }
    return rest;
  }
  private mass(q: Block, act: Act, on: Footing, t: number): void {
    const c = C[q.side]!, N = 4, id = act.id;
    if (act.kind === "crew") {
      this.M.compose(this.P.set(q.x, q.z - q.H / 2, -q.y), this.Q.identity(), this.S.setScalar(q.L * 0.62));
      this.put("piece", this.M, c.top, 1.5); this.put("foot", this.M, c.top, 1.2);
      return;
    }
    const { go: way, war } = act, front = q.front ?? 1, step = (q.L * 1.17) / N;
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) {
      const k = id * 16 + a * N + b;
      // Each piece follows its place a little later than the next one: the body flows and tears instead of turning like a stamp.
      const lag = q.trail?.[Math.floor(H(k, 3) * q.trail.length)] ?? q;
      const low = smooth((lag.fallen ?? 0) * 2.2 - H(k, 4) * 1.1);
      // A surge runs from the back to the front.
      const back = -act.rank * N + a;
      const wave = Math.sin(back * 0.42 - t * 2.6 + 0.5 * noise(t * 0.7, act.unit));
      let u = (a - (N - 1) / 2 + (b % 2 ? 0.25 : -0.25) + (H(k, 5) - 0.5) * 0.3) * step + wave * step * (0.12 + 0.25 * way + 0.3 * war);
      const v = (b - (N - 1) / 2 + (H(k, 6) - 0.5) * 0.3) * step + noise(t * 0.9 + H(k, 8) * 9, k) * step * (0.06 + 0.28 * war);
      // At the line single men dart out and come back.
      u += war * front * Math.max(0, noise(t * 1.5 + H(k, 9) * 7, k + 5)) * step * 1.3;
      const [ch, sh] = [Math.cos(lag.h), Math.sin(lag.h)];
      const [x, y] = [lag.x + u * ch - v * sh, lag.y - u * sh - v * ch];
      const hop = Math.abs(Math.sin(act.walked / step + H(k, 7) * 6)) * way * 0.35 * step * (1 - low);
      const tall = step * (1.0 + 0.25 * H(k, 2)) * (1 - 0.72 * low);
      this.M.compose(this.P.set(x, on.height(x, y) + hop, -y), this.Q.identity(), this.S.set(step * 0.86 * (1 + 0.3 * low), tall, step * 0.86 * (1 + 0.3 * low)));
      const light = (0.95 + 0.5 * H(k, 1) + 0.28 * Math.max(0, wave)) * (1 - 0.72 * low);
      // The first pieces of the front row are light, like foam on a wave: they say where it looks and whose it is.
      const foam = a === N - 1 && front > 0.5 && low < 0.3;
      this.put("piece", this.M, foam ? c.mark : c.top, foam ? 0.95 : 1.35 * light);
      this.put("foot", this.M, c.top, 0.9 * light);
    }
  }
  private men(q: Block, act: Act, on: Footing, t: number): void {
    const c = C[q.side]!, id = act.id, front = q.front ?? 1;
    const boat = act.kind === "crew", alone = act.kind === "horse", rides = act.kind === "rider" || alone;
    const N = rides || boat ? 1 : 2;
    const step = (rides ? q.L * 1.05 : q.L * 1.17) / N;
    const tall = boat ? q.L * 1.35 : rides ? q.L * 0.72 : step * MEN_TALL;
    const { go, war, walked, lunge, flee } = act;
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) {
      const k = id * 4 + a * 2 + b;
      const low = smooth((q.fallen ?? 0) * 1.8 - H(k, 4) * 0.8);
      const u = (a - (N - 1) / 2 + (H(k, 5) - 0.5) * (N > 1 ? 0.36 : 0)) * step, v = (b - (N - 1) / 2 + (H(k, 6) - 0.5) * (N > 1 ? 0.36 : 0)) * step;
      const first = a === N - 1 ? 1 : 0.35;
      // Each strikes in his own time; the one the fight picked strikes hardest.
      const beat = t * (0.85 + 0.4 * H(k, 11)) + 9 * H(k, 12);
      const cut = war * (1 - low) * Math.max(lunge * first, front * first * Math.max(0, Math.sin(beat * TAU * 0.55)) ** 6);
      const h = q.h + (H(k, 7) - 0.5) * (0.22 + 0.5 * war * (1 - go)) + 0.12 * noise(t * 0.5, k);
      const [ch, sh] = [Math.cos(q.h), Math.sin(q.h)];
      const [x, y] = [q.x + (u + cut * 0.22 * step) * ch - v * sh, q.y - (u + cut * 0.22 * step) * sh - v * ch];
      const s = (walked / (tall * 0.42) + H(k, 8) * 2) * Math.PI;
      const swing = Math.sin(s) * 0.62 * go;
      const bob = Math.abs(Math.cos(s)) * 0.035 * go * tall;
      const side = H(k, 9) < 0.5 ? -1 : 1;
      const lean = -0.1 * go - 0.22 * cut - 0.2 * flee;
      const z = boat || alone ? q.z - q.H / 2 : on.height(x, y);
      const T0 = tall * (0.94 + 0.12 * H(k, 10));
      // He falls to a side, as one piece, and lies in the grass.
      this.M.compose(this.P.set(x, z + bob + low * 0.1 * T0, -y), this.Q.setFromEuler(this.E.set(low * side * 1.5, -h, lean * (1 - low))), this.S.setScalar(T0 * act.shown));
      const dark = (1 - 0.6 * low) * (0.9 + 0.25 * H(k, 13));
      const base = this.M.clone();
      let seat = base;
      if (rides) {
        const g = this.joint(base, 0, 0, 0, 0).clone();
        this.put("h.blanket", g, c.top, 1.7 * dark);
        this.put("h.body", g, null, dark * (0.8 + 0.9 * H(k, 14)));
        for (const [px, ph] of [[0.28, 0], [-0.3, 2.2]] as const) this.put("h.left", this.joint(g, px, 0.6, 0, Math.sin(s * 0.5 + ph) * 0.7 * go), null, dark);
        seat = this.joint(base, -0.04, 0.42, 0, 0).clone();
      }
      if (alone) continue;
      this.put("m.body", seat, null, 1.0 * dark);
      this.put("m.cloth", seat, c.top, 1.75 * dark);
      this.put("m.left", this.joint(seat, 0, 0.45, 0, rides ? 0.5 : swing), null, dark);
      this.put("m.right", this.joint(seat, 0, 0.45, 0, rides ? 0.5 : -swing), null, dark);
      // Arms swing against the legs on the march; at blows both come up, and the right one strikes.
      const up = war * (1 - low) * (0.9 + 0.35 * front * first);
      this.put("m.arm", this.joint(seat, 0.02, 0.76, -0.23, -swing * 0.8 * (1 - war) + up), null, 1.1 * dark);
      this.put("m.arm", this.joint(seat, 0.02 + 0.1 * cut, 0.76, 0.23, swing * 0.8 * (1 - war) + up + 0.75 * cut + 0.1 * noise(t * 0.8, k + 2)), null, 1.1 * dark);
    }
  }
}
