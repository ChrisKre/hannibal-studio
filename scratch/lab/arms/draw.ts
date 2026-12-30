/** Draws a World: the studio's small men with weapons of their own, horses with four jointed legs, elephants, and what flies. */
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { armOf, type Body, type World } from "./world.ts";
const TALL = 1.75, HIP = 0.475, LEG = 0.247, SKIN = "#8f6846", BRONZE = "#8a6c3a", LEATHER = "#4a3524", HAIR = "#70451f", WOOD = "#7a5836", IRON = "#c3c9ca", W = "#ffffff";
type V3 = [number, number, number];
const paint = (g: T.BufferGeometry, c: string) => { const k = new T.Color(c), n = g.attributes.position!.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute("color", new T.BufferAttribute(a, 3)); g.deleteAttribute("uv"); return g.index ? g.toNonIndexed() : g; };
const at = (g: T.BufferGeometry, x: number, y: number, z: number, c: string, r: V3 = [0, 0, 0]) => paint(g.rotateX(r[0]).rotateY(r[1]).rotateZ(r[2]).translate(x, y, z), c);
const ball = (x: number, y: number, z: number, r: V3, c: string, turn = 0) => at(new T.SphereGeometry(1, 12, 9).scale(...r), x, y, z, c, [0, 0, turn]);
/** A limb from a to b. */ const tube = (a: V3, b: V3, r0: number, r1: number, c: string, n = 8) => { const p = new T.Vector3(...a), d = new T.Vector3(...b).sub(p), l = d.length(); return paint(new T.CylinderGeometry(r1, r0, l, n).translate(0, l / 2, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())).translate(...a), c); };
const bar = (r0: number, r1: number, c: string) => at(new T.CylinderGeometry(r0, r1, 1, 7), 0, 0.5, 0, c), M = (g: T.BufferGeometry[]) => mergeGeometries(g)!;
/** A shaft along x with its hand at 0. */ const shaft = (back: number, fore: number, r: number, tip = 0.2) => M([tube([-back, 0, 0], [fore, 0, 0], r, r * 0.85, WOOD, 5), at(new T.ConeGeometry(r * 2.4, tip, 5), fore + tip / 2, 0, 0, IRON, [0, 0, -Math.PI / 2])]);
const oval = (h: number, w: number) => M([paint(new T.CylinderGeometry(1, 1, 0.05, 16).scale(h / 2, 1, w / 2).rotateZ(-Math.PI / 2), W), at(new T.BoxGeometry(h * 0.86, 0.05, 0.05), 0.03, 0, 0, "#cbb68a", [0, 0, -Math.PI / 2]), ball(0.05, 0, 0, [0.06, 0.09, 0.07], BRONZE)]);
const HORSE = ["#6a4629", "#4a3020", "#7d5a38", "#8d8170", "#35241a"], MANE = "#1d140f";
const SHAPES: Record<string, () => T.BufferGeometry> = {
  helm: () => M([at(new T.SphereGeometry(0.095, 10, 8), 0, 0.41, 0, SKIN), at(new T.SphereGeometry(0.125, 12, 8, 0, 7, 0, 1.7), 0, 0.43, 0, BRONZE), at(new T.BoxGeometry(0.26, 0.1, 0.035), -0.02, 0.56, 0, LEATHER)]),
  bare: () => M([at(new T.SphereGeometry(0.095, 10, 8), 0, 0.42, 0, SKIN), at(new T.SphereGeometry(0.108, 10, 7, 0, 7, 0, 1.7), -0.02, 0.435, 0, HAIR)]),
  cloth: () => M([at(new T.CylinderGeometry(0.17, 0.15, 0.36, 10).scale(0.75, 1, 1.12), 0, 0.15, 0, W), at(new T.CylinderGeometry(0.15, 0.2, 0.18, 10).scale(0.85, 1, 1), 0, -0.05, 0, W), at(new T.SphereGeometry(0.2, 10, 6).scale(0.8, 0.45, 1.25), -0.02, 0.3, 0, W)]),
  big: () => oval(1.15, 0.64), small: () => oval(0.62, 0.62),
  sword: () => M([at(new T.BoxGeometry(0.7, 0.025, 0.08), 0.42, 0, 0, IRON), at(new T.BoxGeometry(0.06, 0.07, 0.22), 0.05, 0, 0, BRONZE)]),
  spear: () => shaft(0.95, 1.45, 0.026, 0.28), javelin: () => shaft(0.55, 0.85, 0.02, 0.2), dart: () => shaft(0.75, 0.6, 0.034, 0.3),
  arrow: () => M([shaft(0.45, 0.4, 0.02, 0.14), at(new T.BoxGeometry(0.24, 0.015, 0.13), -0.36, 0, 0, "#e9e2cf"), at(new T.BoxGeometry(0.24, 0.13, 0.015), -0.36, 0, 0, "#e9e2cf")]), stone: () => ball(0, 0, 0, [0.16, 0.075, 0.075], "#efe8d8"),
  bow: () => M([-1, 1].flatMap((s) => [tube([0, 0, 0], [-0.05, 0.36 * s, 0], 0.026, 0.022, WOOD, 6), tube([-0.05, 0.36 * s, 0], [-0.22, 0.66 * s, 0], 0.022, 0.013, WOOD, 6)])),
  arm: () => bar(0.038, 0.042, SKIN), thigh: () => bar(0.05, 0.066, SKIN), shin: () => bar(0.036, 0.05, SKIN), shoe: () => at(new T.BoxGeometry(0.17, 0.05, 0.085), 0.035, 0.025, 0, LEATHER), string: () => bar(0.012, 0.012, "#e6dcc3"),
  // In metres, the back at 1.4 m, the origin on the ground under the middle.
  horse: () => M([ball(0.42, 1.14, 0, [0.4, 0.33, 0.25], W), ball(0, 1.13, 0, [0.62, 0.3, 0.27], W), ball(-0.48, 1.17, 0, [0.38, 0.33, 0.28], W), tube([0.6, 1.2, 0], [1.02, 1.72, 0], 0.2, 0.105, W), ball(1.05, 1.73, 0, [0.15, 0.12, 0.085], W, -0.6), tube([1.05, 1.74, 0], [1.38, 1.46, 0], 0.095, 0.058, W), ball(1.39, 1.45, 0, [0.075, 0.062, 0.055], "#55483f"), tube([1.0, 1.82, 0.05], [1.02, 1.95, 0.065], 0.03, 0.008, W, 5), tube([1.0, 1.82, -0.05], [1.02, 1.95, -0.065], 0.03, 0.008, W, 5)]),
  mane: () => M([...[0, 1, 2, 3, 4].map((i) => ball(0.56 + i * 0.1, 1.42 + i * 0.115, 0, [0.1, 0.13, 0.035], MANE, 0.5)), ball(1.1, 1.86, 0, [0.08, 0.05, 0.03], MANE)]), tail: () => M([tube([0, 0, 0], [-0.16, -0.2, 0], 0.05, 0.075, MANE), tube([-0.16, -0.2, 0], [-0.24, -0.72, 0], 0.075, 0.02, MANE)]),
  rug: () => at(new T.SphereGeometry(1, 12, 8, 0, 7, 0, 1.75).scale(0.36, 0.3, 0.3), -0.02, 1.15, 0, W), hoof: () => at(new T.CylinderGeometry(0.05, 0.065, 0.09, 8), 0, 0.045, 0, "#241b15"), upper: () => bar(0.062, 0.115, W), lower: () => bar(0.04, 0.055, W),
  // 2.4 m at the shoulder, a guess for the forest elephant.
  beast: () => M([ball(0, 1.62, 0, [1.2, 0.78, 0.72], W), ball(0.75, 1.72, 0, [0.62, 0.66, 0.6], W), ball(-0.8, 1.6, 0, [0.62, 0.68, 0.62], W), ball(1.5, 1.98, 0, [0.46, 0.5, 0.42], W), ball(1.66, 2.2, 0, [0.28, 0.24, 0.3], W), tube([-1.34, 1.75, 0], [-1.5, 0.95, 0], 0.05, 0.03, W, 6), ...[-1, 1].flatMap((s) => [tube([1.78, 1.68, 0.2 * s], [2.2, 1.38, 0.27 * s], 0.06, 0.05, "#e8dfc6", 7), tube([2.2, 1.38, 0.27 * s], [2.56, 1.42, 0.24 * s], 0.05, 0.012, "#e8dfc6", 7), ball(1.86, 2.06, 0.33 * s, [0.04, 0.04, 0.03], "#17110c")])]),
  ear: () => M([ball(-0.3, -0.12, 0, [0.42, 0.5, 0.045], W, 0.25), ball(-0.18, -0.45, 0, [0.2, 0.28, 0.04], W)]), trunk: () => bar(0.085, 0.115, W), post: () => bar(0.17, 0.25, W), post2: () => bar(0.19, 0.17, W), cloak: () => at(new T.SphereGeometry(1, 12, 8, 0, 7, 0, 1.6).scale(0.62, 0.72, 0.76), 0.1, 1.68, 0, W), pad: () => at(new T.CylinderGeometry(0.21, 0.235, 0.12, 12), 0, 0.06, 0, "#4d473f"),
};
const SIDE = [{ top: "#8f2a22", shield: "#a5352b", helm: true }, { top: "#2a5876", shield: "#3d7296", helm: false }, { top: "#2f7044", shield: "#3b8152", helm: true }];
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v)), V = (x: number, y: number, z: number) => new T.Vector3(x, y, z), Y = V(0, 1, 0);
export class Picture {
  group = new T.Group(); private m: Record<string, T.InstancedMesh> = {}; private K = new T.Color(); private A = new T.Matrix4(); private Q = new T.Quaternion();
  constructor(w: World) {
    const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: T.DoubleSide }), n = w.men.length + 4, b = w.mounts.length, darts = w.men.reduce((s, m) => s + m.ammo, 0) + 4;
    for (const [k, g] of Object.entries(SHAPES)) {
      const many = ["arrow", "stone", "dart"].includes(k) ? darts : ["thigh", "shin", "shoe", "arm", "string"].includes(k) ? 2 * n : ["horse", "mane", "tail", "rug", "beast", "cloak"].includes(k) ? b : ["hoof", "upper", "lower", "post", "post2", "pad", "ear"].includes(k) ? 4 * b : k === "trunk" ? 6 * b : n; if (!many) continue;
      const o = new T.InstancedMesh(g(), mat, many); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.setColorAt(0, new T.Color()); this.m[k] = o; this.group.add(o);
    }
    // A bank of earth with stakes under those who stand higher.
    for (const u of w.units) if (u.o.z) { const o = u.o, z = o.z!, wide = o.files * o.room[0] + 14, x = o.at[0] - 0.75, g: T.BufferGeometry[] = [at(new T.CylinderGeometry(3.1, 4.3, z, 4, 1).rotateY(Math.PI / 4).scale(0.9, 1, wide / 5.4), x + 2.4, z / 2, 0, "#6b5636")]; for (let i = 0; i < wide / 0.34; i++) g.push(at(new T.CylinderGeometry(0.07, 0.09, 1.0 + 0.16 * ((i * 7) % 5) / 5, 6), x + 0.35, z + 0.42, (i - wide / 0.68) * 0.34, i % 3 ? "#8a6a44" : "#77593a")); const b = new T.Mesh(M(g), mat); b.castShadow = b.receiveShadow = true; b.rotation.y = 0; b.position.z = -o.at[1]; this.group.add(b); }
  }
  private put(k: string, m: T.Matrix4, c: string | null, l = 1): void { const o = this.m[k]!; o.setMatrixAt(o.count, m); o.setColorAt(o.count++, (c ? this.K.set(c) : this.K.setRGB(1, 1, 1)).multiplyScalar(l)); }
  private limb(k: string, a: T.Vector3, b: T.Vector3, c: string | null, l = 1, wide = 1): void { const d = b.clone().sub(a), len = d.length() || 1e-3; this.put(k, this.A.compose(a, this.Q.setFromUnitVectors(Y, d.divideScalar(len)), V(wide, len, wide)), c, l); }
  /** Two bones from a to b, the joint towards `to`. */
  private bend(a: T.Vector3, b: T.Vector3, l1: number, l2: number, to: T.Vector3): [T.Vector3, T.Vector3] { const d = b.clone().sub(a), D = Math.min(l1 + l2 - 0.002, Math.max(0.05, d.length())); d.normalize(); const x = clamp((l1 * l1 - l2 * l2 + D * D) / (2 * D), -l1, l1), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), n = to.clone().sub(d.clone().multiplyScalar(to.dot(d))).normalize(); return [a.clone().addScaledVector(d, x).addScaledVector(n, h), a.clone().addScaledVector(d, D)]; }
  draw(w: World): void {
    for (const o of Object.values(this.m)) o.count = 0;
    for (const m of w.men) if (m.kind === 0) this.man(w, m, null); else if (m.kind === 1) this.horse(w, m); else this.beast(w, m);
    const E = new T.Euler(0, 0, 0, "YXZ"), X = V(1, 0, 0);
    for (const f of w.flying) {
      if (f.is === "gone" || (f.is === "stuck" && f.on!.low > 0.6 && !f.on!.kind)) continue; const k = f.arm === "bow" ? "arrow" : f.arm === "sling" || f.arm === "rock" ? "stone" : "dart"; if (f.is === "ground" && k === "stone") { this.put(k, this.A.makeTranslation(f.x, 0.05, -f.y), null); continue; }
      let p = V(f.x, f.z, -f.y), d = V(f.vx, f.vz, -f.vy).normalize();
      if (f.is === "ground") { d = V(f.vx, Math.min(f.vz, -0.45 * Math.hypot(f.vx, f.vy)), -f.vy).normalize(); p = V(f.x, 0.1, -f.y).addScaledVector(d, -0.55); }
      if (f.is === "stuck") { const m = f.on!, h = m.h, a = h + f.dh!, up = f.shield ? 0.3 * m.cover : 0, sag = f.shield ? Math.min(0.35, (w.t - f.t1) * 0.6) : 0.12; d = V(Math.cos(a), -0.15 - sag * -1.2, -Math.sin(a)).normalize(); p = V(m.x + Math.cos(h) * f.a! - Math.sin(h) * f.b!, Math.max(0.3, f.z + up - (m.kind ? m.low * f.z * 0.6 : 0)), -(m.y + Math.sin(h) * f.a! + Math.cos(h) * f.b!)).addScaledVector(d, -0.55); if (f.roof) { d = V(Math.cos(a), -0.75, -Math.sin(a)).normalize(); p = V(m.x + Math.cos(h) * f.a! - Math.sin(h) * f.b!, 1.9, -(m.y + Math.sin(h) * f.a! + Math.cos(h) * f.b!)).addScaledVector(d, -0.55); } }
      this.put(k, this.A.compose(p, this.Q.setFromUnitVectors(X, d), V(1, 1, 1)), null, 1.25);
    } void E;
    for (const p of w.props) this.put("big", new T.Matrix4().makeRotationFromEuler(new T.Euler(0, p.h, Math.PI / 2 - 1.4 * (1 - ease((w.t - p.t) / 0.45)), "YXZ")).setPosition(p.x, 0.07 + 0.8 * (1 - ease((w.t - p.t) / 0.45)), -p.y), SIDE[p.side]!.shield, 1.35);
    for (const o of Object.values(this.m)) { o.instanceMatrix.needsUpdate = o.instanceColor!.needsUpdate = true; }
  }
  /** On his feet, or, with `seat`, on an animal. */
  private man(w: World, m: Body, seat: T.Matrix4 | null): void {
    const { t } = w, k = m.own, o = m.u.o.volley ? { ...m.u.o, arm: armOf(m) } : m.u.o, S = SIDE[m.side]!, h = m.h, [c, q] = [Math.cos(h), Math.sin(h)], low = seat ? 0 : m.low, big = 0.95 + 0.1 * k[7]!, v = Math.hypot(m.vx, m.vy), u = m.act ? clamp((t - m.a0) / m.aT) : 0, dead = m.dead <= t;
    const jab = m.act === "stab" ? (u < 0.32 ? -0.4 * ease(u / 0.32) : u < 0.47 ? -0.4 + 1.4 * ease((u - 0.32) / 0.15) : 1 - ease((u - 0.47) / 0.53)) : 0, taken = m.act === "guard" || m.act === "reel" ? Math.sin(Math.PI * Math.sqrt(u)) : 0, cover = seat ? 0 : m.cover, toss = seat ? (m.kind === 1 && m.side0 > 0 && t - m.side0 < 0.8 ? (t - m.side0) / 0.8 : 0) : m.act === "throw" ? u : 0, away = seat ? toss > 0.44 : m.hit;
    const lean = seat ? 0.12 : clamp(0.05 * (m.ax * c + m.ay * q) + 0.05 * Math.min(3.5, v) * Math.sign(m.vx * c + m.vy * q + 0.01) + 0.12 * m.guard + 0.2 * jab + 0.18 * cover - (m.act === "reel" ? 0.42 : 0.1) * taken + (toss && (o.arm === "javelin" || o.arm === "rock") ? (toss < 0.5 ? -0.35 * ease(toss / 0.5) : 0.4 * Math.sin((Math.PI * (toss - 0.5)) / 0.5)) : 0), -0.5, t >= m.flees ? 0.3 : 0.6);
    const feet = [V(m.feet[0].x, 0, -m.feet[0].y), V(m.feet[1].x, 0, -m.feet[1].y)]; m.feet.forEach((f, i) => { if (f.up) feet[i]!.y = Math.sin(Math.PI * f.u) * (0.07 + 0.09 * Math.min(1, v / 3)); });
    // He jumps against the shields, and stands on his feet again.
    const lift = (o.z ?? 0) + (m.act === "leap" ? 0.85 * Math.sin(Math.PI * clamp(u / 0.85)) ** 0.7 : 0), hop = m.act === "leap" ? Math.sin(Math.PI * clamp(u / 0.85)) : 0; if (lift) feet.forEach((f, i) => { f.y += lift; if (hop) { f.x += (m.x + c * (i ? 0.25 : 0.1) - f.x) * hop; f.z += (-(m.y + q * (i ? 0.25 : 0.1)) - f.z) * hop; f.y += 0.18 * hop; } });
    const L = 2 * LEG * TALL * big * 0.995; let hip = HIP * TALL * big - 0.07 * TALL * Math.max(cover, 0.45 * m.guard); if (!low) for (const f of feet) { const d = Math.min(L * 0.8, Math.hypot(f.x - m.x, -f.z - m.y)); hip = Math.min(hip, f.y - lift + Math.sqrt(L * L - d * d)); } if (!seat) hip += low ? 0 : lift;
    const base = seat ? seat.clone() : new T.Matrix4().makeTranslation(m.x, 0.12 * low + (low ? lift : 0), -m.y); if (low) base.multiply(new T.Matrix4().makeRotationAxis(V(Math.sin(m.fall), 0, Math.cos(m.fall)), -1.5 * low));
    const l = (0.92 + 0.22 * ((k[7]! * 7.3) % 1)) * (dead ? 1 - 0.5 * low : 1), E = new T.Euler(0, 0, 0, "YXZ"), R = (x: number, y: number, z: number) => new T.Matrix4().makeRotationFromEuler(E.set(x, y, z, "YXZ"));
    const B = base.clone().multiply(R(seat ? 0 : -clamp(0.05 * (-m.ax * q + m.ay * c), -0.3, 0.3), seat ? 0 : h, -lean * (1 - low)).setPosition(0, seat ? 0 : hip, 0)); const U = B.clone().scale(V(TALL * big, TALL * big, TALL * big)), pt = (x: number, y: number, z: number) => V(x, y, z).applyMatrix4(B);
    this.put(S.helm && o.shield === 2 ? "helm" : "bare", U, null, l); this.put("cloth", U, S.top, 1.6 * l);
    const sR: V3 = [0.02, 0.5, 0.31], sL: V3 = [0.02, 0.5, -0.31], hold = (k2: string, hand: V3, ang: number, yaw = 0) => { this.put(k2, B.clone().multiply(R(0, yaw, ang).setPosition(...hand)), null, 1.25 * l); this.limb("arm", pt(...sR), pt(...hand), null, l, TALL); };
    const g = m.guard, gone = low > 0.5 && dead;
    const tug = m.act === "tug" ? Math.sin(Math.PI * u) : 0, roof = seat ? 0 : m.roof ?? 0;
    if (o.shield && !gone && t < m.flees && m.bare > t && (roof > 0.02 || tug)) {
      // Over the head like a tile, outwards at the edge, or shaken because a javelin sticks in it.
      const e = m.edge, g0 = 0.14 + 0.1 * g, a = 0.1 + (Math.PI / 2 - 0.22) * roof + 0.35 * tug * Math.sin(t * 13 + 9 * k[1]!), yaw = 0.45 * (1 - g) * (1 - roof) + 0.5 * tug * Math.sin(t * 9 + 7 * k[2]!);
      const x = 0.38 + 0.12 * roof + 0.12 * tug * Math.sin(t * 7), y = g0 + (0.92 - 0.14 * Math.abs(e)) * roof, z = -0.1 * (1 - roof) + 0.16 * e * roof; this.put("big", B.clone().multiply(R(0.75 * e * roof, yaw, 0).multiply(new T.Matrix4().makeRotationZ(a)).setPosition(x, y, z)), S.shield, 1.5 * l); this.limb("arm", pt(...sL), pt(x - 0.04, y - 0.06 * roof, z * 0.8), null, l, TALL);
    } else if (o.shield && !gone && t < m.flees && !(m.bare <= t)) { const y = (o.shield === 2 ? 0.14 : 0.24) + 0.1 * g + 0.3 * cover, x = 0.24 + 0.14 * g + 0.12 * taken + 0.1 * cover, z = -0.3 + 0.2 * Math.max(g, cover); this.put(o.shield === 2 ? "big" : "small", B.clone().multiply(R(0, 0.45 * (1 - Math.max(g, cover)), 0.1 + 0.35 * cover).setPosition(x, y, z)), S.shield, 1.5 * l); this.limb("arm", pt(...sL), pt(x - 0.05, y + 0.05, z), null, l, TALL); }
    else if (o.arm !== "bow" || seat) this.limb("arm", pt(...sL), pt(0.22 + 0.2 * Math.sin(m.phase), 0.16, -0.3), null, l, TALL);
    if (t >= m.flees && !seat) this.limb("arm", pt(...sR), pt(0.22 - 0.25 * Math.sin(m.phase), 0.16, 0.3), null, l, TALL);
    else if (gone) this.limb("arm", pt(...sR), pt(0.3, 0.2, 0.55), null, l, TALL);
    else if (o.arm === "spear") { const ready = Math.max(g, 0.15); hold("spear", [0.16 + 0.55 * jab, 0.14 + 0.22 * ready, 0.33 - 0.05 * ready], 1.45 - 1.42 * ready - 0.06 * jab, 0.04); }
    else if (o.arm === "sword" && roof > 0.5) hold("sword", [0.16, 0.02, 0.24], -1.15);
    else if (o.arm === "sword") hold("sword", [0.2 + 0.5 * jab, 0.12 + 0.12 * g, 0.36 - 0.1 * jab], (1.2 - 0.95 * g) + 0.9 * Math.max(0, -jab) - 0.1 * jab);
    else if (o.arm === "javelin") {
      const up = toss ? ease(toss / 0.3) : seat ? 0.5 : 0, th = toss > 0.42 ? ease((toss - 0.42) / 0.16) : 0, hand: V3 = toss ? [0.15 - 0.55 * up + 1.05 * th, 0.2 + 0.5 * up - 0.3 * Math.max(0, toss - 0.6), 0.36] : [0.2, seat ? 0.6 : 0.1, 0.36];
      if (m.ammo > 0 && !(toss && away)) hold("javelin", hand, toss ? 0.25 : seat ? 0.12 : 0.5); else if (m.ammo <= 0 && seat) hold("sword", [0.3 + 0.4 * jab, 0.45 + 0.2 * Math.abs(jab), 0.4], 0.9 - 1.3 * jab); else this.limb("arm", pt(...sR), pt(...hand), null, l, TALL);
    } else if (o.arm === "rock") {
      const up = toss ? ease(toss / 0.3) : 0, th = toss > 0.42 ? ease((toss - 0.42) / 0.16) : 0, hand: V3 = [0.15 - 0.4 * up + 0.95 * th, 0.12 + 0.75 * up - 0.4 * th, 0.36]; this.limb("arm", pt(...sR), pt(...hand), null, l, TALL); if (m.ammo > 0 && !(toss && away)) this.put("stone", new T.Matrix4().makeTranslation(...(pt(...hand).toArray() as V3)), null, 1.1);
    } else if (o.arm === "bow") {
      const el = 0.22, aim = toss ? ease(toss / 0.25) : 0, left: V3 = [0.2 + 0.42 * aim, 0.1 + (0.4 + 0.62 * el) * aim, -0.28 + 0.1 * aim], pull = toss && !m.hit ? ease((toss - 0.25) / 0.4) : 0, right: V3 = [0.22 + 0.36 * aim - 0.52 * pull, 0.12 + (0.38 + 0.5 * el) * aim - 0.1 * pull, 0.3 - 0.4 * aim + 0.12 * pull];
      this.put("bow", B.clone().multiply(R(0, 0, el * aim - 0.5 * (1 - aim)).setPosition(...left)), null, 1.2); this.limb("arm", pt(...sL), pt(...left), null, l, TALL); this.limb("arm", pt(...sR), pt(...right), null, l, TALL);
      const e = (s: number) => pt(left[0] - 0.22 - 0.66 * s * Math.sin(el), left[1] + 0.66 * s, left[2]); for (const s of [-1, 1]) this.limb("string", e(s), aim > 0.5 && !m.hit ? pt(...right) : e(-s), null, 1);
    } else if (o.arm === "sling") {
      const spin = toss && !m.hit ? toss * m.aT * 11 : 0, hand: V3 = toss ? [0.05 + 0.12 * Math.cos(spin) + (m.hit ? 0.5 * Math.sin(Math.PI * clamp((toss - 0.7) / 0.3)) : 0), 0.92, 0.3 + 0.12 * Math.sin(spin)] : [0.18, 0.05, 0.36]; this.limb("arm", pt(...sR), pt(...hand), null, l, TALL);
      const end: V3 = toss ? (m.hit ? [hand[0] + 0.55, hand[1] - 0.35, hand[2]] : [hand[0] + 0.85 * Math.cos(spin), hand[1] + 0.05, hand[2] + 0.85 * Math.sin(spin)]) : [hand[0] + 0.05, hand[1] - 0.45, hand[2]]; this.limb("string", pt(...hand), pt(...end), null, 1, 1.6); if (!m.hit && toss) this.put("stone", new T.Matrix4().makeTranslation(...(pt(...end).toArray() as V3)), null, 1.2);
    }
    for (const i of [0, 1]) {
      const z = i ? 0.075 : -0.075;
      if (seat) { const H = pt(0.02, 0, z * 1.6 * TALL), kn = pt(0.3, -0.2, z * 4.4 * TALL * 0.62), f = pt(0.16, -0.6, z * 4.3 * TALL * 0.62); this.limb("thigh", H, kn, null, l, TALL); this.limb("shin", kn, f, null, l, TALL); this.put("shoe", new T.Matrix4().makeRotationFromEuler(E.set(0, h, 0)).setPosition(f).scale(V(TALL, TALL, TALL)), null, l); continue; }
      const H = V(q * z * TALL, hip, c * z * TALL);
      if (low) { const kn = V(H.x + c * 0.12, hip - LEG * TALL, H.z - q * 0.12), f = V(H.x + c * 0.05, 0.05, H.z - q * 0.05); [H, kn, f].forEach((p) => p.applyMatrix4(base)); this.limb("thigh", H, kn, null, l, TALL); this.limb("shin", kn, f, null, l, TALL); continue; }
      H.x += m.x; H.z -= m.y; const F = feet[i]!.clone(); F.y += 0.05; const [kn, end] = this.bend(H, F, L / 2, L / 2, V(c, 0, -q)); this.limb("thigh", H, kn, null, l, TALL); this.limb("shin", kn, end, null, l, TALL); this.put("shoe", this.A.compose(V(end.x, end.y - 0.05, end.z), this.Q.setFromAxisAngle(Y, h), V(TALL, TALL, TALL)), null, l);
    }
  }
  /** The trunk of an animal: rocks with its stride, leans into the turn, sinks back when it brakes, rears. */
  private trunkOf(w: World, m: Body, rear: number): T.Matrix4 {
    const beat = 2 * Math.PI * m.phase, run = clamp((m.v - 4.5) / 3), big = m.kind === 2, bob = big ? 0.03 * Math.sin(2 * beat) * clamp(m.v) : 0.02 * Math.sin(2 * beat) * clamp(m.v / 2) * (1 - run) + 0.07 * Math.sin(beat + 0.6) * run, rock = big ? 0 : 0.075 * Math.sin(beat - 0.5) * run, pitch = rock + 0.02 * clamp(m.ax, -4, 3) + 0.72 * rear, fall = m.low;
    const M0 = new T.Matrix4().makeRotationFromEuler(new T.Euler(-m.roll * (big ? 0.5 : 0.9) * (1 - fall) + fall * 1.45 * (m.own[5]! < 0.5 ? 1 : -1), m.h, pitch, "YXZ")).setPosition(m.x, bob + (big ? 0.35 : 0.2) * fall, -m.y);
    if (rear) M0.multiply(new T.Matrix4().makeTranslation(0.55 * rear, 0.1 * rear, 0)); return M0;
  }
  private horse(w: World, m: Body): void {
    const { t } = w, u = m.act === "rear" ? clamp((t - m.a0) / m.aT) : 0, rear = u ? Math.sin(Math.PI * u) ** 1.3 : 0, B = this.trunkOf(w, m, rear), coat = HORSE[Math.floor(m.own[6]! * 5)]!, l = m.dead <= t ? 0.75 : 1.15, p = (x: number, y: number, z: number) => V(x, y, z).applyMatrix4(B), [c, q] = [Math.cos(m.h), Math.sin(m.h)];
    this.put("horse", B, coat, l); this.put("mane", B, null, l); this.put("rug", B, SIDE[m.side]!.top, 1.5); const f = clamp(m.v / 8); this.put("tail", B.clone().multiply(new T.Matrix4().makeRotationZ(-0.9 * f + 0.15 * Math.sin(t * 2 + 9 * m.own[1]!)).setPosition(-0.84, 1.3, 0)), null, l);
    m.hoofs.forEach((g, i) => {
      const fore = i % 2 === 1, z = i < 2 ? -0.15 : 0.15, a = p(fore ? 0.52 : -0.56, 1.06, z), flop = m.low > 0;
      const to = flop ? p(fore ? 0.75 : -0.7, 0.05, z) : rear > 0.02 && fore ? p(0.95 + 0.12 * Math.sin(t * 9 + i), 0.62 + 0.1 * Math.cos(t * 9 + i), z) : V(g.x, g.z + 0.09, -g.y), [k, e] = this.bend(a, to, 0.52, 0.5, V(fore ? c : -c, 0, fore ? -q : q));
      this.limb("upper", a, k, coat, l); this.limb("lower", k, e, coat, l * 0.8); this.put("hoof", this.A.makeTranslation(e.x, e.y - 0.09, e.z), null);
    });
    if (m.dead > t || m.low < 1) this.man(w, m, B.clone().multiply(new T.Matrix4().makeTranslation(-0.04, 1.44, 0)));
  }
  private beast(w: World, m: Body): void {
    const { t } = w, B = this.trunkOf(w, m, 0), S = 1.04, hide = "#6d655c", l = 0.95 + 0.2 * m.own[6]!, p = (x: number, y: number, z: number) => V(x, y, z).applyMatrix4(B), wild = clamp((t - m.turned) / 1.2) || 0, mad = m.turned <= t ? wild : 0, beat = 2 * Math.PI * m.phase; void S;
    this.put("beast", B, hide, l); this.put("cloak", B, SIDE[m.side]!.top, 1.5);
    // Ears stand out when it is angry; the trunk swings with the walk and goes up when it is afraid.
    for (const s of [-1, 1]) this.put("ear", B.clone().multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(0, s * (0.35 + 0.9 * Math.max(mad, 0.45 * clamp(m.v / 4)) + 0.18 * Math.sin(t * (2.4 + 3 * mad) + 6 * m.own[2]!)), 0)).setPosition(1.38, 2.12, 0.4 * s)), hide, l * 0.92);
    let a = p(1.88, 1.86, 0), ang = -1.15 + 0.5 * mad; const swing = 0.22 * Math.sin(beat); let [x, y, z] = [1.88, 1.86, 0]; for (let i = 0; i < 5; i++) { const r = 0.34; x += Math.cos(ang) * r; y += Math.sin(ang) * r; z += swing * 0.12 * (i + 1); const b = p(x, y, z); this.limb("trunk", a, b, hide, l, 1 - 0.14 * i); a = b; ang += mad ? 0.62 * mad - 0.12 * (1 - mad) : i < 2 ? -0.16 : 0.42; }
    m.hoofs.forEach((g, i) => { const fore = i % 2 === 1, side = i < 2 ? -0.34 : 0.34, H = p(fore ? 0.8 : -0.82, 1.35, side), [k, e] = this.bend(H, V(g.x, g.z + 0.1, -g.y), 0.66, 0.64, V(Math.cos(m.h), 0, -Math.sin(m.h))); this.limb("post", H, k, hide, l); this.limb("post2", k, e, hide, l * 0.93); this.put("pad", this.A.makeTranslation(e.x, e.y - 0.1, e.z), null); });
    const rider = { ...m, u: { ...m.u, o: { ...m.u.o, arm: "sword", shield: 0 } }, act: "", flees: Infinity } as Body; this.man(w, rider, B.clone().multiply(new T.Matrix4().makeTranslation(1.0, 2.42, 0)));
  }
}
