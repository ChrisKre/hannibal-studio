/** Draws poses (sim.ts, POSE numbers a man) as the studio's small men, but with knees: thigh and shin reach for where the foot stands. */
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const POSE = 22, TALL = 1.75, HIP = 0.475, LEG = 0.247;
const SKIN = "#8f6846", BRONZE = "#7d6236", LEATHER = "#4a3524", HAIR = "#70451f";
const paint = (g: T.BufferGeometry, c: string) => { const k = new T.Color(c), n = g.attributes.position!.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute("color", new T.BufferAttribute(a, 3)); g.deleteAttribute("uv"); return g.index ? g.toNonIndexed() : g; };
const at = (g: T.BufferGeometry, x: number, y: number, z: number, c: string, r: [number, number, number] = [0, 0, 0]) => paint(g.rotateX(r[0]).rotateY(r[1]).rotateZ(r[2]).translate(x, y, z), c);
const W = "#ffffff", bar = (r0: number, r1: number, c: string) => at(new T.CylinderGeometry(r0, r1, 1, 6), 0, 0.5, 0, c);
/** `f`: how fine, 1 for a close picture; far away nobody sees the corners, and the film is drawn faster. */
const shapes = (bare: boolean, spear: boolean, f = 1): Record<string, T.BufferGeometry> => { const n = (k: number) => Math.max(4, Math.round(k * f)); return {
  // Everything above the hips turns about them, so the origin lies there.
  body: mergeGeometries([...(bare ? [at(new T.SphereGeometry(0.095, n(10), n(8)), 0, 0.42, 0, SKIN), at(new T.SphereGeometry(0.108, n(10), n(7), 0, 7, 0, 1.7), -0.02, 0.435, 0, HAIR)] : [at(new T.SphereGeometry(0.095, n(10), n(8)), 0, 0.41, 0, SKIN), at(new T.SphereGeometry(0.125, n(12), n(8), 0, 7, 0, 1.7), 0, 0.43, 0, BRONZE), at(new T.BoxGeometry(0.26, 0.1, 0.035), -0.02, 0.56, 0, LEATHER)])])!,
  cloth: mergeGeometries([at(new T.CylinderGeometry(0.17, 0.15, 0.36, n(10)).scale(0.75, 1, 1.12), 0, 0.15, 0, W), at(new T.CylinderGeometry(0.15, 0.2, 0.18, n(10)).scale(0.85, 1, 1), 0, -0.05, 0, W), at(new T.SphereGeometry(0.2, n(10), n(6)).scale(0.8, 0.45, 1.25), -0.02, 0.3, 0, W)])!,
  shield: paint(new T.CylinderGeometry(0.2, 0.2, 0.045, n(14)).scale(1.6, 1, 1).rotateZ(-Math.PI / 2 + 0.35), W),
  rim: at(new T.BoxGeometry(0.4, 0.05, 0.04), 0.03, 0.02, 0, W, [0, 0, -Math.PI / 2 + 0.35]),
  // A horse as tall as a rider needs it: its origin on the ground.
  horse: mergeGeometries([at(new T.SphereGeometry(0.2, n(10), n(8)).scale(2.1, 1, 0.85), 0, 0.72, 0, "#5a3b26"), at(new T.CylinderGeometry(0.09, 0.15, 0.46, n(8)), 0.46, 0.95, 0, "#5a3b26", [0, 0, -0.7]), at(new T.SphereGeometry(0.085, n(8), n(6)).scale(1.9, 1, 0.9), 0.7, 1.1, 0, "#5a3b26", [0, 0, -0.4]), at(new T.ConeGeometry(0.06, 0.4, 6), -0.5, 0.62, 0, "#241812", [0, 0, -0.35])])!,
  blanket: paint(new T.SphereGeometry(0.215, n(10), n(8)).scale(1.35, 1.02, 0.95).translate(-0.1, 0.735, 0), W),
  bales: mergeGeometries([-1, 1].map((z) => at(new T.BoxGeometry(0.42, 0.26, 0.2), -0.05, 0.8, z * 0.25, "#a58d5c")))!,
  sword: spear ? mergeGeometries([at(new T.CylinderGeometry(0.016, 0.02, 1.35, n(5)), 0.2, 0, 0, "#7a5836", [0, 0, -Math.PI / 2]), at(new T.ConeGeometry(0.04, 0.17, 5), 0.95, 0, 0, "#d5d9da", [0, 0, -Math.PI / 2])])! : mergeGeometries([at(new T.BoxGeometry(0.46, 0.02, 0.055), 0.28, 0, 0, "#aeb6b8"), at(new T.BoxGeometry(0.05, 0.05, 0.16), 0.05, 0, 0, BRONZE)])!,
  arm: bar(0.036, 0.036, SKIN), thigh: bar(0.05, 0.066, SKIN), shin: bar(0.036, 0.05, SKIN), shoe: at(new T.BoxGeometry(0.17, 0.05, 0.085), 0.035, 0.025, 0, LEATHER),
}; };
const SIDE = [{ top: "#8f2a22", mark: "#ecd9b4", bare: false }, { top: "#2a5876", mark: "#d9dcc8", bare: true }, { top: "#2f7044", mark: "#e6d6ac", bare: false }];
export class Army {
  group = new T.Group(); private m: Record<string, T.InstancedMesh> = {}; private n: number; private sides: number[];
  constructor(sides: number[], fine = 1) {
    this.sides = sides; this.n = sides.length;
    const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
    for (const s of new Set(sides)) for (const [k, g] of Object.entries(shapes(SIDE[s]!.bare, s === 2, fine))) {
      const o = new T.InstancedMesh(g, mat, this.n * (["thigh", "shin", "shoe"].includes(k) ? 4 : 1));
      o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.setColorAt(0, new T.Color()); this.m[s + k] = o; this.group.add(o);
    }
  }
  /** Diagonal legs go together, as at a walk or trot; each hoof stands where its foot was put. */
  private horse(p: Float32Array, o: number, S: { top: string }, put: (k: string, m: T.Matrix4, c: string | null, l: number) => void, limb: (k: string, a: T.Vector3, b: T.Vector3, l: number) => void): void {
    const g = (c: number) => p[o + c]!, s = SIDE.indexOf(S as never), h = g(2), [c, q] = [Math.cos(h), Math.sin(h)], K = TALL * 0.95;
    const m = new T.Matrix4().makeRotationY(h).setPosition(g(0), g(20), -g(1)).scale(new T.Vector3(K, K, K));
    put(s + "horse", m, null, 1); if (g(21) === 1) put(s + "blanket", m, S.top, 1.5); else put(s + "bales", m, null, 1.1);
    for (const [k, fore, side] of [[0, 1, 1], [1, 1, -1], [1, -1, 1], [0, -1, -1]] as const) {
      const a = 0.3 * fore * K, b = 0.1 * side * K, hip = new T.Vector3(g(0) + c * a - q * b, g(20) + 0.6 * K, -(g(1) + q * a + c * b));
      const f = k ? [g(10), g(11), g(12)] : [g(7), g(8), g(9)], along = (f[0]! - g(0)) * c + (f[1]! - g(1)) * q;
      limb(s + "shin", hip, new T.Vector3(g(0) + c * (a + along) - q * b, Math.max(g(20), f[2]!), -(g(1) + q * (a + along) + c * b)), 0.75);
    }
  }
  draw(p: Float32Array, from: number): void {
    for (const o of Object.values(this.m)) o.count = 0;
    const M = new T.Matrix4(), B = new T.Matrix4(), J = new T.Matrix4(), K = new T.Color(), E = new T.Euler(0, 0, 0, "YXZ"), Q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0);
    const put = (k: string, m: T.Matrix4, c: string | null, l: number) => { const o = this.m[k]!; o.setMatrixAt(o.count, m); o.setColorAt(o.count++, (c ? K.set(c) : K.setRGB(1, 1, 1)).multiplyScalar(l)); };
    const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
    const limb = (k: string, a: T.Vector3, b: T.Vector3, l: number) => { const d = b.clone().sub(a), len = d.length() || 1e-3; M.compose(a, Q.setFromUnitVectors(Y, d.divideScalar(len)), V(TALL, len, TALL)); put(k, M, null, l); };
    for (let i = 0; i < this.n; i++) {
      const o = from + i * POSE, g = (c: number) => p[o + c]!, s = this.sides[i]!, h = g(2), low = g(5), big = 0.95 + 0.1 * g(19), S = SIDE[s]!;
      const gz = g(20), kind = g(21); if (kind) { this.horse(p, o, S, put, limb); if (kind === 2) continue; }
      const [c, q] = [Math.cos(h), Math.sin(h)], L = 2 * LEG * TALL * big * 0.995;
      const feet = [V(g(7), g(9), -g(8)), V(g(10), g(12), -g(11))];
      // The hips sink as far as the legs must reach.
      let hip = HIP * TALL * big;
      if (kind) hip = 0.98 * TALL; else if (!low) for (const f of feet) { const d = Math.min(L * 0.8, Math.hypot(f.x - g(0), -f.z - g(1))); hip = Math.min(hip, f.y - gz + Math.sqrt(L * L - d * d)); }
      const lie = low * low * 1.5, a = g(6);
      const base = new T.Matrix4().makeTranslation(g(0), 0.12 * low + gz, -g(1));
      if (low) { base.multiply(J.makeRotationAxis(V(Math.sin(a), 0, Math.cos(a)), -lie)); }
      const l = (0.92 + 0.22 * ((g(19) * 7.3) % 1)) * (1 - 0.55 * low);
      B.copy(base).multiply(J.makeRotationFromEuler(E.set(-g(4), h, -g(3) * (1 - low))).setPosition(0, hip, 0)).scale(V(TALL * big, TALL * big, TALL * big));
      put(s + "body", B, null, l); put(s + "cloth", B, S.top, 1.55 * l);
      const up = g(13), sh = J.makeRotationFromEuler(E.set(0, 0.6 * (1 - up), 0)).setPosition(0.12 + 0.12 * up + 0.13 * g(14), 0.1 + 0.07 * up, -0.21 + 0.1 * up);
      M.multiplyMatrices(B, sh); put(s + "shield", M, S.top, 1.75 * l); put(s + "rim", M, S.mark, 0.8 * l);
      // Marching the blade leans on the shoulder; ready it points at the foe.
      const jab = g(15), hand = V(0.12 + 0.3 * jab, 0.12 + 0.06 * g(16), 0.2 - 0.06 * jab), ang = 1.25 - 1.05 * g(16) + 0.7 * Math.max(0, -jab) - 0.15 * jab;
      M.multiplyMatrices(B, new T.Matrix4().makeRotationFromEuler(E.set(0, 0, ang)).setPosition(hand)); put(s + "sword", M, null, 1.3 * l);
      limb(s + "arm", V(0, 0.28, 0.19).applyMatrix4(B), hand.clone().applyMatrix4(B), l);
      for (const k of [0, 1]) {
        const z = k ? 0.075 : -0.075, H = V(q * z * TALL, hip, c * z * TALL);
        if (low) { const kn = V(H.x, hip - LEG * TALL, H.z), f = V(H.x + c * 0.1, 0.05, H.z - q * 0.1); [H, kn, f].forEach((v) => v.applyMatrix4(base)); limb(s + "thigh", H, kn, l); limb(s + "shin", kn, f, l); continue; }
        H.x += g(0); H.y += gz; H.z -= g(1);
        if (kind) { const f = V(H.x + c * 0.25 - q * (k ? 0.2 : -0.2), H.y - 0.55, H.z - q * 0.25 - c * (k ? -0.2 : 0.2)); limb(s + "thigh", H, f, l); continue; }
        const F = feet[k]!.clone(); F.y += 0.05 * TALL * 0.6;
        const d = F.clone().sub(H), D = Math.min(L, d.length()), half = D / 2, out = Math.sqrt(Math.max(0, (L / 2) ** 2 - half * half));
        d.normalize(); const fw = V(c, 0, -q), bend = fw.sub(d.clone().multiplyScalar(fw.dot(d))).normalize();
        const kn = H.clone().addScaledVector(d, half).addScaledVector(bend, out), end = H.clone().addScaledVector(d, D);
        limb(s + "thigh", H, kn, l); limb(s + "shin", kn, end, l);
        M.compose(V(end.x, end.y - 0.05, end.z), Q.setFromAxisAngle(Y, h), V(TALL, TALL, TALL)); put(s + "shoe", M, null, l);
      }
    }
    for (const o of Object.values(this.m)) { o.instanceMatrix.needsUpdate = o.instanceColor!.needsUpdate = true; }
  }
}
export interface Land { w: number; h: number; west: number; north: number; cell: number; z: Float32Array }
export function stage(w: number, h: number, canvas?: HTMLCanvasElement, land?: Land, far = 45) {
  const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, canvas }); r.setSize(w, h, !canvas); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  const s = new T.Scene(); s.background = new T.Color("#59683a"); s.add(new T.HemisphereLight("#cfe0ff", "#5a5038", 1.3));
  const sun = new T.DirectionalLight("#ffe6bd", 3.4); sun.position.set(-32, 45, 21); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -far, right: far, top: far, bottom: -far, near: 1, far: 60 + 4 * far }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; s.add(sun, sun.target);
  if (land) {
    const { w: W, h: H } = land, g = new T.PlaneGeometry(1, 1, W - 1, H - 1), P = g.attributes.position!, col = new Float32Array(W * H * 3), k = new T.Color();
    for (let i = 0; i < W * H; i++) P.setXYZ(i, land.west + (i % W) * land.cell, land.z[i]!, -(land.north - Math.floor(i / W) * land.cell));
    g.computeVertexNormals(); const N = g.attributes.normal!, lo = land.z.reduce((a, b) => Math.min(a, b)), hi = land.z.reduce((a, b) => Math.max(a, b));
    let q = 9; const R = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < W * H; i++) { const up = N.getY(i), u = (land.z[i]! - lo) / (hi - lo), rock = Math.min(1, Math.max(0, (0.9 - up) * 5 + (u - 0.55) * 1.6)); k.set("#6f7d42").lerp(new T.Color("#8d8877"), rock).multiplyScalar(0.8 + 0.12 * R()); col.set([k.r, k.g, k.b], i * 3); }
    g.setAttribute("color", new T.BufferAttribute(col, 3));
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); m.receiveShadow = true; s.add(m); return { r, s, sun };
  }
  const c = document.createElement("canvas"); c.width = c.height = 1024; const x = c.getContext("2d")!; x.fillStyle = "#73803f"; x.fillRect(0, 0, 1024, 1024);
  let q = 5; const R = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 700; i++) { const [a, b, z] = [R() * 1024, R() * 1024, 20 + R() * 90], g = x.createRadialGradient(a, b, 0, a, b, z); const k = ["138,128,70", "96,116,52", "122,106,66"][i % 3]; g.addColorStop(0, `rgba(${k},.28)`); g.addColorStop(1, `rgba(${k},0)`); x.fillStyle = g; x.fillRect(a - z, b - z, 2 * z, 2 * z); }
  for (let i = 0; i < 26000; i++) { x.fillStyle = ["#8d9650", "#5d6c33", "#a09a5c"][i % 3]!; x.globalAlpha = 0.35; x.fillRect(R() * 1024, R() * 1024, 1.5, 3); }
  const tex = new T.CanvasTexture(c); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(9, 9); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
  const ground = new T.Mesh(new T.PlaneGeometry(320, 320).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: tex, roughness: 1 })); ground.receiveShadow = true; s.add(ground);
  return { r, s, sun };
}
/** The studio's slanted look down: 60 degrees, or flatter for a close moment. */
export function look(cam: T.PerspectiveCamera, x: number, y: number, wide: number, tilt = 60, turn = 0, z = 0): void {
  const d = wide / (2 * Math.tan((cam.fov * Math.PI) / 360) * cam.aspect), a = (tilt * Math.PI) / 180;
  cam.position.set(x + d * Math.cos(a) * Math.sin(turn), z + d * Math.sin(a), -y + d * Math.cos(a) * Math.cos(turn)); cam.lookAt(x, z + 0.6, -y); cam.updateProjectionMatrix();
}
