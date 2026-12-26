/**
 * Throw-away (block trial): the studio's own scene file, unchanged, turned into blocks, boats, rafts and elephants.
 * Uses the studio's resolve() and momentOf(); a block's place is a formula of its unit's record and the second.
 */
// @ts-nocheck: leans on look.ts, which has no types
import { momentOf, resolve } from "../../src/scene/model.ts";
import { type Block, H, markRect, type Thing } from "./look.ts";

export async function loadTrial(content: string, name: string) {
  const json = async (u) => (await fetch(`${content}/${u}`)).json();
  const file = await json(`scenes/${name}.json`);
  const script = await json(`scripts/${file.script}.json`);
  return { file, script, scene: resolve(file, script, null, {}, {}) };
}
export const again = (d) => { d.scene = resolve(d.file, d.script, null, {}, {}); };

/** Places every tree keeps clear of: each mark at each of its keys, and between them. */
export function clearings(scene): [number, number, number][] {
  const L = [];
  for (const g of scene.file.groups) {
    const ks = g.keys.filter((k) => k.points);
    ks.forEach((k, i) => k.points.forEach((p, j) => {
      const q = ks[i + 1]?.points[j] ?? p;
      for (let u = 0; u < 1; u += 0.25) L.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, 170]);
    }));
  }
  return L;
}

const FOOT = { c: 5, r: 5, d: 17.5, L: 14, H: 13, jit: 1.8 };

/** One second of the scene: what stands where, and what is drawn over the picture afterwards. */
export function compose(look, scene, t: number, extra = 0) {
  const m = momentOf(scene, t);
  const past = [0.18, 0.36, 0.54, 0.72, 0.9].map((q) => momentOf(scene, Math.max(0, t - q)));
  const mpu = m.view.mpu;
  const night = Math.min(1, Math.max(0, ...m.moods.filter((q) => q.mood === "night").map((q) => q.strength)));
  const light = { rung: m.light.rung, next: m.light.next, mix: m.light.mix, night };
  const things: Thing[] = [];
  const blocks: Block[] = [];
  const over = { wakes: [], ropes: [], rings: [], picks: [] };
  const water = (x, y) => look.height(x, y);
  const was = (n, k) => past[k].marks.find((q) => q.group === n.group && q.index === n.index) ?? n;
  const boats = [];
  const slope = (x, y, d) => {
    const [a, b] = [look.height(x - d, y) - look.height(x + d, y), look.height(x, y + d) - look.height(x, y - d)];
    const l = Math.hypot(a, 2 * d, b);
    return [a / l, (2 * d) / l, b / l];
  };
  const unit = (id, side, X, Y, sc, hd, past5, wild) => {
    for (let r = 0; r < FOOT.r; r++) for (let c = 0; c < FOOT.c; c++) {
      const k = r * FOOT.c + c;
      // Ranks follow the front rank a moment later, so a unit flows instead of sliding like a stamp.
      const q = past5 ? past5[r] : [X, Y];
      const fx = (-(r - 2) * FOOT.d + (H(k, 4) - 0.5) * 2 * FOOT.jit) * sc;
      const fz = ((c - 2) * FOOT.d + (H(k, 13) - 0.5) * 2 * FOOT.jit) * sc;
      const x = q[0] + fx * Math.cos(hd) - fz * Math.sin(hd);
      const y = q[1] - fx * Math.sin(hd) - fz * Math.cos(hd);
      const w = t * 7.5 + H(k, id) * 6;
      const hop = Math.max(0, Math.sin(w)) * 4.2 * wild * sc;
      blocks.push({ x, y, z: look.height(x, y) + (FOOT.H / 2) * sc + hop, h: hd, L: FOOT.L * sc, H: FOOT.H * sc, W: FOOT.L * sc, side, rect: markRect(side, "x", (4 - r) / 5, c / 5, 1 / 5, 1 / 5), pitch: 0.09 * Math.cos(w) * wild, up: slope(x, y, 12 * sc) });
    }
  };
  for (const n of m.marks) {
    if (n.alpha <= 0.02) continue;
    const a = n.alpha;
    const hd = ((n.facing - 90) * Math.PI) / 180; // clockwise from east, as the picture's z runs south
    const id = n.index + n.group.length * 7;
    const old = was(n, 0);
    const sp = Math.hypot(n.x - old.x, n.y - old.y) / 0.18;
    const z = water(n.x, n.y);
    const bob = Math.sin(t * 2.1 + id * 1.7);
    if (n.element === "boat") {
      const big = (n.size ?? 1) > 1.2;
      const s = (big ? 58 : 34) * mpu * a;
      const wob = { roll: 0.05 * Math.sin(t * 2.4 + id), pitch: 0.035 * bob };
      things.push({ kind: "canoe", x: n.x, y: n.y, z: z - 0.02 * s + 0.01 * s * bob, h: hd, s, ...wob });
      const [cx, cy] = [Math.cos(hd), -Math.sin(hd)];
      const slots = big ? [[-0.27, 0.09], [-0.27, -0.09], [-0.05, 0.11], [-0.05, -0.11], [0.17, 0.09], [0.17, -0.09]] : [[-0.2, 0], [0.12, 0]];
      const b = (big ? 0.155 : 0.23) * s;
      slots.forEach(([u, v], i) => {
        const [dx, dy] = [u * s * cx - v * s * -cy, u * s * cy - v * s * cx];
        blocks.push({ x: n.x + dx, y: n.y + dy, z: z + 0.135 * s + b * 0.45 + 0.012 * s * Math.max(0, Math.sin(t * 3.2 + i * 0.9 + id)), h: hd, L: b, H: b * 0.9, W: b, side: n.side, rect: markRect(n.side, "none"), ...wob });
      });
      const boat = { n, s, cx, cy, z, id, big, sp, group: n.group };
      boats.push(boat);
      over.wakes.push(boat);
    } else if (n.element === "raft") {
      const s = 62 * mpu * a;
      things.push({ kind: "raft", x: n.x, y: n.y, z: z + 0.005 * s * bob, h: hd, s, roll: 0.02 * bob });
      over.wakes.push({ n, s, cx: Math.cos(hd), cy: -Math.sin(hd), z, id, raft: true, sp });
    } else if (n.element === "elephant") {
      const u = (mpu * a * 24) / 31;
      const d = look.shore(n.x, n.y);
      const raft = m.marks.find((q) => q.element === "raft" && q.alpha > 0.5 && Math.hypot(q.x - n.x, q.y - n.y) < 26 * mpu);
      const swim = !raft && d < 0;
      const sway = swim ? 0.05 * bob : 0.07 * Math.sin(t * 2.1 + id) * Math.min(1, sp / 8 + 0.25);
      const zz = z + (raft ? 0.13 * 62 * mpu : swim ? -12 * u + 1.2 * u * bob : 0) + 13.5 * u;
      const e = { x: n.x, y: n.y, z: zz, h: hd, L: 31 * u, H: 27 * u, W: 24 * u, side: n.side, rect: markRect(n.side, "tusk"), roll: sway, pitch: 0.03 * bob };
      blocks.push(e);
      for (const v of [-6, 6]) {
        const [f, g] = [20 * u, v * u];
        things.push({ kind: "tusk", x: n.x + f * Math.cos(hd) - g * Math.sin(hd), y: n.y - f * Math.sin(hd) - g * Math.cos(hd), z: zz - 4 * u, h: hd, s: u, roll: sway });
      }
      if (swim) over.rings.push({ x: n.x, y: n.y, z, r: 20 * u, id });
    } else if (n.element === "horse") {
      const u = (mpu * a * 17) / 24;
      const s = { x: n.x, y: n.y, z: z + (-3.4 + bob) * u, h: hd, L: 24 * u, H: 15 * u, W: 12.6 * u };
      blocks.push({ ...s, side: n.side, rect: markRect(n.side, "slash"), pitch: 0.1 * Math.sin(t * 2.8 + id) });
      over.rings.push({ x: n.x, y: n.y, z, r: 15 * u, id });
      over.ropes.push({ n, z });
    } else if (n.element === "counter.foot") {
      const sc = 0.66 * mpu * a;
      // Without a facing in the file a unit turns its front to the water.
      const e = 200;
      const h2 = Math.atan2(-(look.shoreWide(n.x, n.y - e) - look.shoreWide(n.x, n.y + e)), -(look.shoreWide(n.x + e, n.y) - look.shoreWide(n.x - e, n.y)));
      const back = [n, ...[0, 1, 2, 3].map((k) => was(n, k))].map((q) => [q.x, q.y]);
      unit(id, n.side, n.x, n.y, sc, h2, back, 0.55 + Math.min(0.45, sp / 60));
    } else throw new Error(`the trial draws no ${n.element} yet`);
    over.picks.push({ group: n.group, index: n.index, x: n.x, y: n.y, z });
  }
  // A crowd that is not in the scene file, to see what many units cost (measuring only).
  for (let i = 0; i < extra; i++) {
    const [X, Y] = [m.view.x + ((i % 10) - 4.5) * 105 * mpu, m.view.y + (Math.floor(i / 10) - extra / 20) * 90 * mpu];
    unit(i, i & 1 ? "gauls" : "carthage", X, Y, 0.66 * mpu, i & 1 ? Math.PI : 0, null, 1);
  }
  over.ropes.forEach((r) => (r.boat = boats.filter((b) => !b.big).sort((p, q) => Math.hypot(p.n.x - r.n.x, p.n.y - r.n.y) - Math.hypot(q.n.x - r.n.x, q.n.y - r.n.y))[0]));
  return { m, mpu, light, things, blocks, over, view: { x: m.view.x, y: m.view.y, width: mpu * 1280 } };
}

/** Wakes, rings, ropes and the caption: ink over the finished picture. */
export function ink(x, look, c, w: number, h: number, t: number) {
  const un = w / 1280;
  const mpp = c.view.width / w;
  const pr = (a, b, z) => look.project(a, b, z, w, h);
  const dim = 1 - 0.45 * c.light.night;
  x.lineCap = "round";
  for (const o of c.over.wakes) {
    if (o.n.alpha < 0.3) continue;
    const half = (o.raft ? 0.5 : 0.48) * o.s;
    for (const v of [-1, 1]) for (let k = 0; k < 2; k++) {
      const ph = (t * 0.55 + k * 0.5 + H(o.id, 3)) % 1;
      const [f, s] = [half * (0.75 - 1.5 * ph), (o.raft ? 0.3 : 0.17) * o.s + ph * 0.24 * o.s];
      const p = (q, r) => pr(o.n.x + q * o.cx - v * r * -o.cy, o.n.y + q * o.cy - v * r * o.cx, o.z + 1);
      const [a, b, e] = [p(f, s), p(f - 0.18 * o.s, s + 0.05 * o.s), p(f - 0.36 * o.s, s + 0.13 * o.s)];
      x.strokeStyle = `rgba(205,220,228,${0.5 * (1 - ph) * dim * o.n.alpha})`;
      x.lineWidth = 1.5 * un * (1 - 0.6 * ph);
      x.beginPath();
      x.moveTo(...a);
      x.quadraticCurveTo(...b, ...e);
      x.stroke();
    }
  }
  for (const o of c.over.rings) for (let k = 0; k < 2; k++) {
    const ph = (t * 0.9 + k * 0.5 + H(o.id, 5)) % 1;
    const [X, Y] = pr(o.x, o.y, o.z + 1);
    const r = (o.r * (0.8 + ph)) / mpp;
    x.strokeStyle = `rgba(205,220,228,${0.5 * (1 - ph) * dim})`;
    x.lineWidth = 1.3 * un * (1 - 0.6 * ph);
    x.beginPath();
    x.ellipse(X, Y, r * 1.2, r * 0.75, 0, 0.2 + H(o.id, k) * 2, 3.6 + H(o.id, k) * 2);
    x.stroke();
  }
  x.strokeStyle = `rgba(216,190,140,${0.75 * dim})`;
  x.lineWidth = 1.1 * un;
  for (const o of c.over.ropes) {
    if (!o.boat || Math.hypot(o.boat.n.x - o.n.x, o.boat.n.y - o.n.y) > 80 * c.mpu) continue;
    const b = o.boat;
    const [a, d] = [pr(b.n.x - 0.45 * b.s * b.cx, b.n.y - 0.45 * b.s * b.cy, b.z + 0.12 * b.s), pr(o.n.x + 6 * c.mpu * b.cx, o.n.y + 6 * c.mpu * b.cy, o.z + 3 * c.mpu)];
    x.beginPath();
    x.moveTo(...a);
    x.quadraticCurveTo((a[0] + d[0]) / 2, (a[1] + d[1]) / 2 + 5 * un, ...d);
    x.stroke();
  }
  for (const s of c.m.texts) {
    if (!s.screen || s.alpha <= 0) continue;
    x.save();
    x.globalAlpha = s.alpha;
    x.font = `${25 * un}px TrialSans, sans-serif`;
    x.textAlign = "center";
    x.textBaseline = "middle";
    const [X, Y] = [s.screen[0] * w, s.screen[1] * h];
    const W = x.measureText(s.text).width;
    x.fillStyle = "rgba(8,8,13,.78)";
    x.fillRect(X - W / 2 - 18 * un, Y - 22 * un, W + 36 * un, 44 * un);
    x.fillStyle = "#8a6a3a";
    x.fillRect(X - W / 2 - 18 * un, Y - 22 * un, W + 36 * un, 1.6 * un);
    x.fillStyle = "#e6d6ac";
    x.fillText(s.text, X, Y + un);
    x.restore();
  }
}
