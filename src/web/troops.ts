/**
 * The other two looks of troops close up (#551), drawn from the same blocks of the plan: a living mass of small round
 * pieces, and small figures. What a block does (`act`) moves them; a block without it stays a block. Every picture
 * follows from the plan and the second alone. How many pieces or men a block has counts nobody
 * (docs/features/renderer/README.md, "What no fact backs").
 */
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import style from "../../data/block-style.json" with { type: "json" };
import type { Busy } from "../kits/kit.ts";
import type { Footing } from "../scene/block-ground.ts";
import { type Act, type Block, H, soldierId } from "../scene/blocks.ts";
import { type Figure, figures } from "../scene/figures.ts";
import { noise, smooth } from "../scene/men.ts";
import { COLOURS, lookOfSide, menLight } from "../scene/settings.ts";
import { paint } from "./block-shapes.ts";

type Many = (g: T.BufferGeometry, n: number) => T.InstancedMesh;
/** At most so many small pieces of a kind, bodies of a kind and horses in one picture. */
const MAX = { pieces: 24000, men: 5000, horses: 2000, elephants: 60 };
const C = COLOURS;
const TAU = Math.PI * 2;

const SKIN = "#8f6846", BRONZE = "#7d6236", IRON = "#9aa0a2", WOOD = "#7a5836", LEATHER = "#4a3524", HORSE = "#4a3021", HIDE = "#5d6063";
const at = (g: T.BufferGeometry, x: number, y: number, z: number, c: string, turn?: [number, number, number]) => {
  if (turn) g.rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]);
  return paint(g.translate(x, y, z), c);
};
/** How far a shield on an arm leans back, so that it shows from above; a drawing choice. Its outside then looks `SHIELD_TURN` away from up. */
const SHIELD_TURN = -Math.PI / 2 + 0.6;
/** A shield for a man one unit tall: long or round, with its bar and the wood or iron in its middle. */
export function shieldShape(long: boolean) {
  const W = "#ffffff";
  return {
    shield: paint((long ? new T.CylinderGeometry(0.2, 0.2, 0.045, 14).scale(1.6, 1, 1) : new T.CylinderGeometry(0.25, 0.25, 0.045, 16)).rotateZ(SHIELD_TURN), W),
    bars: at(long ? new T.BoxGeometry(0.6, 0.03, 0.15) : new T.BoxGeometry(0.46, 0.03, 0.15), 0, 0, 0, W, [0, 0, SHIELD_TURN]).translate(0.026, 0.018, 0),
    rim: at(long ? new T.BoxGeometry(0.4, 0.05, 0.04) : new T.SphereGeometry(0.05, 8, 6), 0, 0, 0, W, [0, 0, SHIELD_TURN]).translate(0.03, 0.02, 0),
  };
}
/** The same with its outside up and its long side along x, for a shield that is on nobody's arm. */
export const looseShield = (long: boolean) => Object.fromEntries(Object.entries(shieldShape(long)).map(([k, g]) => [k, g.rotateZ(-SHIELD_TURN)])) as ReturnType<typeof shieldShape>;
/** How a shield is coloured: the side's colour, its stripe and its mark, each with how light it is. */
export const SHIELD_LIGHT = { shield: 2.1, bars: 2.3, rim: 0.7 } as const;
/**
 * A man one unit tall, looking along x; every part turns about its own joint, and white takes the side's colour. Helmet,
 * shield and weapon are a guess (docs/features/renderer/README.md, "What no fact backs"); only the Gauls' long sword has a
 * fact, for Cannae (`cannae-swords-and-shields`). `gaul`: long shield and sword, else round shield and spear; `bare`: no helmet.
 */
function man(gaul: boolean, bare: boolean) {
  const W = "#ffffff";
  const head = bare
    ? [at(new T.SphereGeometry(0.095, 10, 8), 0, 0.89, 0, SKIN), at(new T.SphereGeometry(0.108, 10, 7, 0, TAU, 0, 1.7), -0.02, 0.905, 0, "#70451f")]
    : [at(new T.SphereGeometry(0.095, 10, 8), 0, 0.88, 0, SKIN), at(new T.SphereGeometry(0.125, 12, 8, 0, TAU, 0, 1.7), 0, 0.9, 0, BRONZE), at(new T.BoxGeometry(0.26, 0.1, 0.035), -0.02, 1.03, 0, LEATHER)];
  const leg = (z: number) => mergeGeometries([at(new T.CylinderGeometry(0.062, 0.045, 0.44, 7), 0, -0.22, z, SKIN), at(new T.BoxGeometry(0.17, 0.06, 0.09), 0.035, -0.43, z, LEATHER)])!;
  return {
    body: mergeGeometries([...head, at(new T.CylinderGeometry(0.035, 0.035, 0.3, 6), 0.1, 0.66, 0.2, SKIN, [0, 0, -1.1])])!,
    cloth: mergeGeometries([at(new T.CylinderGeometry(0.17, 0.15, 0.36, 10).scale(0.75, 1, 1.12), 0, 0.62, 0, W), at(new T.CylinderGeometry(0.15, 0.21, 0.2, 10).scale(0.85, 1, 1), 0, 0.4, 0, W), at(new T.SphereGeometry(0.2, 10, 6).scale(0.8, 0.45, 1.25), -0.02, 0.77, 0, W), at(new T.BoxGeometry(0.07, 0.5, 0.36), -0.16, 0.52, 0, W, [0, 0, -0.22])])!,
    left: leg(-0.085), right: leg(0.085),
    ...shieldShape(gaul),
    // The second colour of a people that has one: a broad bar over the shield, a belt round the shirt.
    bands: mergeGeometries([[0.18, 0.52]].map(([r, y]) => at(new T.CylinderGeometry(r!, r!, 0.1, 10).scale(0.8, 1, 1.16), 0, y!, 0, W)))!,
    // What he works with, by its middle: a handle with an iron at its end.
    tool: mergeGeometries([at(new T.CylinderGeometry(0.02, 0.022, 0.78, 5), 0.3, 0, 0, WOOD, [0, 0, -Math.PI / 2]), at(new T.BoxGeometry(0.15, 0.05, 0.17), 0.72, 0, 0, IRON)])!,
    arm: gaul
      ? mergeGeometries([at(new T.BoxGeometry(0.46, 0.02, 0.055), 0.28, 0, 0, "#8f9698"), at(new T.BoxGeometry(0.05, 0.05, 0.16), 0.05, 0, 0, BRONZE)])!
      : mergeGeometries([at(new T.CylinderGeometry(0.016, 0.02, 1.35, 5), 0.2, 0, 0, WOOD, [0, 0, -Math.PI / 2]), at(new T.ConeGeometry(0.04, 0.17, 5), 0.95, 0, 0, "#d5d9da", [0, 0, -Math.PI / 2])])!,
  };
}
/** One of a people on the move, one unit tall, looking along x: a man with a bundle, or a woman or child in a long dress. Hair, dress and bundle are invented. */
function folk(long: boolean) {
  const W = "#ffffff";
  const leg = (z: number) => mergeGeometries([at(new T.CylinderGeometry(0.062, 0.045, 0.44, 7), 0, -0.22, z, "#6a5a46"), at(new T.BoxGeometry(0.17, 0.06, 0.09), 0.035, -0.43, z, LEATHER)])!;
  return {
    body: mergeGeometries([
      at(new T.SphereGeometry(0.1, 10, 8), 0, 0.89, 0, SKIN), at(new T.SphereGeometry(0.115, 10, 7, 0, TAU, 0, 1.75), -0.025, 0.905, 0, long ? "#7d4a22" : "#5a3a20"),
      ...(long ? [at(new T.CylinderGeometry(0.035, 0.05, 0.34, 6), -0.12, 0.75, 0, "#7d4a22", [0, 0, -0.15])] : [at(new T.SphereGeometry(0.15, 8, 6).scale(0.8, 1, 1.25), -0.2, 0.66, 0, "#8b7348")]),
    ])!,
    cloth: long
      ? mergeGeometries([at(new T.CylinderGeometry(0.13, 0.27, 0.66, 11).scale(0.9, 1, 1), 0, 0.37, 0, W), at(new T.SphereGeometry(0.17, 10, 6).scale(0.85, 0.6, 1.15), 0, 0.73, 0, W)])!
      : mergeGeometries([at(new T.CylinderGeometry(0.17, 0.19, 0.42, 10).scale(0.75, 1, 1.08), 0, 0.56, 0, W), at(new T.SphereGeometry(0.19, 10, 6).scale(0.8, 0.45, 1.2), 0, 0.77, 0, W)])!,
    left: leg(-0.085), right: leg(0.085),
  };
}
/** Undyed and plain wool; about half the people wear their side's colour instead. */
const WOOL = ["#b8a071", "#94764f", "#aaa38c", "#86553c"];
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

/** An elephant one unit tall, looking along x, with a cloth in the side's colour. What the cloth looked like no source says. */
function elephant() {
  const ear = (side: number) => at(new T.SphereGeometry(0.17, 10, 8).scale(0.9, 1.25, 0.22), 0.4, 0.8, side * 0.25, "#4c4f52", [side * -0.5, side * -0.5, 0]);
  const tusk = (side: number) => at(new T.ConeGeometry(0.03, 0.34, 6), 0.72, 0.46, side * 0.1, "#efe6cf", [0, 0, -1.15]);
  return {
    body: mergeGeometries([
      at(new T.SphereGeometry(0.31, 14, 10).scale(1.42, 1, 0.92), -0.05, 0.66, 0, HIDE),
      at(new T.SphereGeometry(0.2, 12, 9).scale(1.05, 1.15, 0.95), 0.48, 0.76, 0, HIDE),
      at(new T.CylinderGeometry(0.085, 0.06, 0.34, 8), 0.68, 0.56, 0, HIDE, [0, 0, 0.32]),
      at(new T.CylinderGeometry(0.058, 0.035, 0.34, 8), 0.75, 0.26, 0, HIDE, [0, 0, -0.08]),
      at(new T.CylinderGeometry(0.014, 0.022, 0.36, 5), -0.5, 0.55, 0, "#4f4a45", [0, 0, -0.15]),
      ear(1), ear(-1), tusk(1), tusk(-1),
    ])!,
    cloth: paint(new T.SphereGeometry(0.325, 14, 10).scale(0.95, 1.02, 0.96).translate(-0.08, 0.675, 0), "#ffffff"),
    left: at(new T.CylinderGeometry(0.095, 0.085, 0.5, 8), 0, -0.25, 0, HIDE),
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
  /** How much of what is put next can be seen (block-material.ts `fades`). */
  private there = 1;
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
    for (const [p, gaul, bare] of [["f", false, false], ["g", true, true], ["r", true, false]] as const) for (const [k, g] of Object.entries(man(gaul, bare))) add(`${p}.${k}`, g, MAX.men);
    for (const [p, long] of [["p", false], ["w", true]] as const) for (const [k, g] of Object.entries(folk(long))) add(`${p}.${k}`, g, MAX.men);
    for (const [k, g] of Object.entries(horse())) add(`h.${k}`, g, MAX.horses);
    for (const [k, g] of Object.entries(elephant())) add(`e.${k}`, g, 4 * MAX.elephants);
  }
  /** What it draws with. */
  get meshes(): T.InstancedMesh[] {
    return Object.values(this.m);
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
    (o.geometry.attributes.there!.array as Float32Array)[i] = this.there;
    this.n[k] = i + 1;
  }
  /** What a joint does to what hangs on it: moved to it, turned about it. */
  private joint(base: T.Matrix4, x: number, y: number, z: number, rz: number, ry = 0): T.Matrix4 {
    return this.B.multiplyMatrices(base, this.A.makeRotationFromEuler(this.E.set(0, ry, rz)).setPosition(x, y, z));
  }
  /** Draws the blocks that say what they do, and gives back the others. `bare`: the men without a shield (`Soldier.id`). */
  draw(list: readonly Block[], on: Footing, t: number, bare?: ReadonlySet<string>, busy?: ReadonlyMap<string, Busy>): Block[] {
    for (const k of Object.keys(this.m)) this.n[k] = 0;
    const rest: Block[] = [];
    const mine: Block[] = [];
    for (const q of list) (q.act && C[q.side] ? mine : rest).push(q);
    if (this.look === "mass") for (const q of mine) (this.there = q.there ?? 1), this.mass(q, q.act!, on, t);
    else for (const f of figures(mine, t, busy)) this.figure(f, on, t, bare);
    for (const [k, o] of Object.entries(this.m)) {
      o.count = this.n[k]!;
      o.instanceMatrix.needsUpdate = o.instanceColor!.needsUpdate = o.geometry.attributes.there!.needsUpdate = true;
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
    if (act.tall) {
      const s = act.tall;
      this.there *= act.shown;
      this.M.compose(this.P.set(q.x, on.height(q.x, q.y) + (act.up ?? 0) + 0.08 * s * act.go * Math.max(0, Math.sin(7 * t + 6 * H(id, 7))), -q.y), this.Q.identity(), this.S.set(0.5 * s, 0.72 * s, 0.5 * s));
      this.put("piece", this.M, act.folk && H(id, 21) > 0.5 ? WOOL[Math.floor(4 * H(id, 22))]! : c.top, 1.2);
      this.put("foot", this.M, c.top, 0.9);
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
      this.put("piece", this.M, foam ? c.mark : c.stripe && b === 1 ? c.stripe : c.top, foam ? 0.95 : 1.35 * light);
      this.put("foot", this.M, c.top, 0.9 * light);
    }
  }
  /** An elephant and its driver. Its legs on one side follow each other, as an elephant's do. */
  private elephant({ q, act, x: fx, y: fy, tall, step, go }: Figure): void {
    const c = C[q.side]!, light = menLight(q.side);
    const s = step * Math.PI;
    const sway = (q.roll ?? 0) + 0.03 * Math.sin(s) * go;
    this.M.compose(this.P.set(fx, q.z - q.H / 2 + 0.012 * tall * Math.abs(Math.cos(s)) * go, -fy), this.Q.setFromEuler(this.E.set(sway, -q.h, q.pitch ?? 0)), this.S.setScalar(tall));
    const base = this.M.clone();
    this.put("e.body", base, null, 1.05);
    this.put("e.cloth", base, c.top, 1.5 * light);
    for (const [x, z, ph] of [[0.24, 0.15, 0], [-0.3, 0.15, 0.9], [0.24, -0.15, Math.PI], [-0.3, -0.15, Math.PI + 0.9]] as const) this.put("e.left", this.joint(base, x, 0.5, z, Math.sin(s + ph) * 0.4 * go), null, 1);
    const kind = ({ swordsman: "g", legionary: "r", spearman: "f" })[lookOfSide(q.side).men];
    const seat = this.joint(base, 0.24, 0.72, 0, 0).scale(this.S.setScalar(0.5)).clone();
    this.put(`${kind}.body`, seat, null, 1);
    this.put(`${kind}.cloth`, seat, c.top, 1.75 * light);
  }
  /** One of the men, riders, horses and elephants of figures.ts. */
  private figure(f: Figure, on: Footing, t: number, bare?: ReadonlySet<string>): void {
    const { q, act, k, x, y, h, low, cut, fast, go, gait, tall: T0 } = f;
    this.there = f.there;
    if (act.kind === "elephant") return this.elephant(f);
    const c = C[q.side]!, front = q.front ?? 1, { war, flee } = act;
    const boat = act.kind === "crew", alone = act.kind === "horse", rides = act.kind === "rider" || alone;
    const kind = ({ swordsman: "g", legionary: "r", spearman: "f" })[lookOfSide(q.side).men];
    // The small men of the campaign map are lighter, or they are lost on land of their own colour.
    // Dark green is lost on grass at any distance.
    const light = (act.tall && on.map ? style.campaign.men.light : 1) * menLight(q.side);
    const s = f.step * Math.PI;
    // At work he bends to it and comes up again, each in his own time; at the fire he sits.
    const [job, at_it] = f.busy ? [f.busy.work, f.busy.busy] : ["stand", 0];
    const beat = Math.sin(t * (job === "hammer" ? 5.2 : 3.4) * (0.85 + 0.3 * H(k, 30)) + 9 * H(k, 31));
    const stoop = at_it * ({ dig: 0.42 + 0.26 * beat, hammer: 0.12 + 0.14 * beat, pull: -0.16 + 0.12 * beat, bend: 0.6, sit: 0.1, carry: 0, stand: 0 } as const)[job];
    const sits = job === "sit" ? at_it : 0;
    // Stepping back, the legs go the other way.
    const swing = Math.sin(s * gait) * 0.62 * go;
    // A horse nods at a walk; at a gallop it rocks, and its legs reach further.
    const bob = Math.abs(Math.cos(rides ? s / 2 : s)) * (0.035 + 0.03 * fast) * go * T0;
    const side = H(k, 9) < 0.5 ? -1 : 1;
    const lean = (rides ? 0.3 : 1) * (-0.1 * go - 0.2 * flee) - 0.22 * cut - stoop + (rides ? Math.sin(s / 2) * (0.03 + 0.1 * fast) * go : 0);
    const z = boat || alone ? q.z - q.H / 2 : on.height(x, y) + (act.up ?? 0);
    // He falls to a side, as one piece, and lies in the grass.
    this.M.compose(this.P.set(x, z + bob + low * 0.1 * T0 - 0.33 * sits * T0, -y), this.Q.setFromEuler(this.E.set(low * side * 1.5, -h, lean * (1 - low))), this.S.setScalar(T0));
    const dark = light * (1 - 0.6 * low) * (0.9 + 0.25 * H(k, 13));
    const base = this.M.clone();
    let seat = base;
    if (rides) {
      const g = this.joint(base, 0, 0, 0, 0).clone();
      if (!act.led) this.put("h.blanket", g, c.top, 1.7 * dark);
      this.put("h.body", g, null, dark * (0.8 + 0.9 * H(k, 14)));
      for (const [px, ph] of [[0.28, 0], [-0.3, 2.2]] as const) this.put("h.left", this.joint(g, px, 0.6, 0, Math.sin(s / 2 + ph * (1 - 0.35 * fast)) * (0.7 + 0.35 * fast) * go), null, dark);
      seat = this.joint(base, -0.04, 0.42, 0, 0).clone();
    }
    if (alone) return;
    if (act.folk) {
      const p = act.folk === "man" ? "p" : "w";
      this.put(`${p}.body`, seat, null, dark);
      // His side's colour a little paler than a soldier's: a people, not an army.
      this.put(`${p}.cloth`, seat, H(k, 21) > 0.5 ? WOOL[Math.floor(4 * H(k, 22))]! : c.stripe && H(k, 23) > 0.6 ? c.stripe : c.top, (H(k, 21) > 0.5 ? 1 : 1.9) * dark);
      for (const [leg, turn] of [["left", swing], ["right", -swing]] as const) this.put(`${p}.${leg}`, this.joint(seat, 0, 0.45, 0, turn), null, dark);
      return;
    }
    this.put(`${kind}.body`, seat, null, 1.0 * dark);
    if (c.stripe) this.put(`${kind}.bands`, seat, c.stripe, 2.1 * dark);
    this.put(`${kind}.cloth`, seat, c.top, 1.75 * dark);
    this.put(`${kind}.left`, this.joint(seat, 0, 0.45, 0, rides ? 0.5 : swing + 1.35 * sits), null, dark);
    this.put(`${kind}.right`, this.joint(seat, 0, 0.45, 0, rides ? 0.5 : -swing + 1.35 * sits), null, dark);
    // Marching: shield at the side, spear up. At blows: shield before him, spear levelled.
    if (f.busy && !f.busy.armed) {
      if (at_it > 0.05 && (job === "dig" || job === "hammer")) this.put(`${kind}.tool`, this.joint(seat, 0.12, 0.62, 0.12, job === "dig" ? -0.75 + 0.45 * beat : 0.35 - 0.95 * beat), null, 1.2 * dark);
      return;
    }
    if (!bare?.size || !bare.has(soldierId(q, k))) {
      const sh2 = this.joint(seat, 0.1 + 0.12 * war, 0.6, -0.2 + 0.1 * war, 0, 0.5 * (1 - war)).clone();
      this.put(`${kind}.shield`, sh2, c.top, SHIELD_LIGHT.shield * dark);
      if (c.stripe) this.put(`${kind}.bars`, sh2, c.stripe, SHIELD_LIGHT.bars * dark);
      this.put(`${kind}.rim`, sh2, c.mark, SHIELD_LIGHT.rim * dark);
    }
    const up = kind !== "f" ? -1.1 + war * front * (2 - 1.3 * cut + 0.35 * noise(t * 0.8, k + 2)) : 1.35 - 1.2 * war * (f.row === 0 && !front ? 0.35 : 1) + 0.06 * noise(t, k);
    this.put(`${kind}.arm`, this.joint(seat, 0.08 + 0.34 * cut, kind !== "f" ? 0.72 : 0.7, 0.2, up), null, 1.2 * dark);
  }
}
