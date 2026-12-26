/**
 * A camp close up (#418, the owner's pick of 26 December): Rome's is a square with ditch and streets, everyone else's an uneven
 * palisade with tents as they came. window.camp([{ side, x, y, burn }], VIEW, t, o) draws them on the land of troops.js.
 * The plan, the size and the number of tents are invented; a scene shows a camp only where a fact names one.
 */
import { T, H, mix, SIDE, toon, box, cyl, roof, merge, paint, puffs } from "./engine.js";
import { E, ht } from "./troops.js";

const mat = toon({ side: T.DoubleSide });
const group = new T.Group();
E.scene.add(group);
const smoke = puffs(E.scene, "smoke", 900, 1.9);
const fire = puffs(E.scene, "fire", 900);
const CLOTH = ["#a8987a", "#9a8b6e", "#b3a384", "#8c7d62"];
const dark = (c, k) => new T.Color(c).multiplyScalar(k);

/** The trodden ground inside: a sheet on the land, its rim under the bank. */
const soil = (o, inside, r) => {
  const n = 46, pos = [], P = (i, j) => [o.x + (i / n - 0.5) * 2 * r, o.y + (j / n - 0.5) * 2 * r];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]].map((a) => P(...a));
    if (!q.every(([x, y]) => inside(x - o.x, y - o.y))) continue;
    for (const [x, y] of q) pos.push(x, ht(x, y) + 0.35, -y);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return paint(g, (x, _, z) => dark("#7c664a", 0.8 + 0.3 * H(Math.round(x * 2), Math.round(z * 2))));
};
const tent = (x, y, h, s, c) => roof(9 * s, 6 * s, 7.5 * s, x, ht(x, y) + 0.2, -y, (_x, _y, z) => dark(c, 0.92 + 0.16 * H(Math.round(z * 9))), h);
/** The commander's tent and the pennant: the only places with the side's colour. */
const heart = (L, o, x, y) => {
  const c = SIDE[o.side], z = ht(x, y);
  L.push(box(13, 7, 14, x, z + 3.5, -y, CLOTH[2]), roof(16, 9, 20, x, z + 7, -y, c.f, Math.PI / 2));
  L.push(cyl(0.7, 0.7, 30, x + 13, z + 15, -y - 4, "#4a3524", 6), box(15, 9, 0.8, x + 21, z + 25.5, -y - 4, c.f), box(15, 2.2, 1, x + 21, z + 25.5, -y - 4, c.l));
};
const KIND = {
  /** An uneven round of stakes, tents as they came. */
  palisade: (o, L, tents) => {
    const R = (a) => 53 * (1 + 0.045 * Math.sin(a * 2 + 1.2) + 0.03 * Math.sin(a * 5 + 1));
    const inside = (x, y) => Math.hypot(x, y * 1.12) < R(Math.atan2(y * 1.12, x));
    L.push(soil(o, inside, 62));
    const gate = (a) => [0.2, 3.5].some((g) => Math.abs(((a - g + 9.42) % 6.283) - 3.1416) < 0.13);
    for (let i = 0; i < 150; i++) {
      const a = (i / 150) * 6.283;
      if (gate(a)) continue;
      const x = o.x + Math.cos(a) * R(a), y = o.y + (Math.sin(a) * R(a)) / 1.12, h = 8 + 3.5 * H(i, 2);
      const g = new T.CylinderGeometry(0.25, 1.15, h, 5).toNonIndexed();
      g.rotateZ(-Math.cos(a) * 0.28), g.rotateX(-Math.sin(a) * 0.28);
      g.translate(x, ht(x, y) + h / 2 - 0.5, -y);
      L.push(paint(g, dark("#6b4a2e", 0.75 + 0.5 * H(i, 3))));
    }
    for (let i = 0, k = 0; k < 34 && i < 500; i++) {
      const a = H(i, 11) * 6.283, r = 47 * Math.sqrt(H(i, 12)), x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (Math.hypot(x, y * 1.12) > R(Math.atan2(y, x)) - 9 || (Math.abs(x) < 25 && Math.abs(y - 2) < 14) || tents.some((q) => Math.hypot(q.x - o.x - x, q.y - o.y - y) < 11)) continue;
      tents.push({ x: o.x + x, y: o.y + y, h: H(i, 13) * 3, s: 0.85 + 0.35 * H(i, 14) }), k++;
    }
    heart(L, o, o.x - 3, o.y + 2);
  },
  /** A square with a ditch, a bank, stakes in line, four gates and two streets. */
  square: (o, L, tents) => {
    const a = 50;
    L.push(soil(o, (x, y) => Math.max(Math.abs(x), Math.abs(y)) < a + 9, 62));
    for (let e = 0; e < 4; e++) for (let i = 0; i < 40; i++) {
      const u = -a + ((i + 0.5) * 2 * a) / 40;
      if (Math.abs(u) < 7) continue;
      const put = (d) => { const p = [[u, d], [d, u], [u, -d], [-d, u]][e]; return [o.x + p[0], o.y + p[1]]; };
      const [x, y] = put(a), [X, Y] = put(a + 7), flat = e % 2 ? [6, 2.6] : [2.6, 6];
      L.push(box(e % 2 ? 6 : 2.7, 5, e % 2 ? 2.7 : 6, x, ht(x, y) + 2, -y, dark("#6d5c40", 0.9 + 0.2 * H(i, e))));
      L.push(box(flat[0], 0.5, flat[1], X, ht(X, Y) + 0.45, -Y, "#1d1812"));
      L.push(cyl(0.9, 0.3, 6, x, ht(x, y) + 7, -y, dark("#6b4a2e", 0.8 + 0.4 * H(i, e + 5)), 5));
    }
    for (const qx of [-1, 1]) for (const qy of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const x = qx * (14 + i * 12.5), y = qy * (15 + j * 11.5);
      if (qx > 0 && qy > 0 && i < 2 && j < 2) continue;
      tents.push({ x: o.x + x, y: o.y + y, h: Math.PI / 2, s: 1.05 });
    }
    heart(L, o, o.x + 20, o.y + 20);
  },
};
window.camp = (list, v, t = 2, o = {}) => {
  group.children.forEach((q) => q.geometry.dispose());
  group.clear();
  const F = [], S = [], glow = [];
  for (const q of list) {
    const L = [], tents = [];
    KIND[q.side === "R" ? "square" : "palisade"](q, L, tents);
    tents.forEach((p, i) => {
      const lit = q.burn && H(i, 31) < 0.34;
      L.push(tent(p.x, p.y, p.h, p.s, q.burn && H(i, 31) < 0.6 ? "#33291f" : CLOTH[i % 4]));
      if (!lit) return;
      const z = ht(p.x, p.y) + 3, r = 5 * p.s;
      for (let k = 0; k < 9; k++) { const u = (t * 1.3 + H(k, i)) % 1, a = H(k, i + 1) * 6.283; F.push({ x: p.x + Math.cos(a) * r * (1 - u), y: p.y + Math.sin(a) * r * 0.7 * (1 - u), z: z + u * r * 2.4, s: r * 0.6 * (1 - u) + 0.2, id: k + i * 9 }); }
      for (let k = 0; k < 13; k++) { const u = (t * 0.16 + H(k, i + 5)) % 1; S.push({ x: p.x + u * 62 + Math.sin(k + u * 6) * 5 * u, y: p.y + u * 14, z: z + r + u * 74, s: (1.6 + r * 1.1 * Math.sin(u * 2.9) ** 0.7) * (u > 0.8 ? (1 - u) * 5 : 1), id: k + i * 13 }); }
      glow.push([p.x, p.y, z + r, r * 6]);
    });
    const m = new T.Mesh(merge(L), mat);
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    group.add(m);
  }
  fire.set(F);
  smoke.set(S);
  return window.troops(o.troops ?? [], v, t, { ...o, after: ({ x, pr, ppm }) => {
    x.globalCompositeOperation = "lighter";
    for (const [X, Y, Z, r] of glow) {
      const [a, b] = pr(X, Y, Z), R = r * ppm * 1.4, g = x.createRadialGradient(a, b, 0, a, b, R);
      g.addColorStop(0, "rgba(255,140,50,.2)"), g.addColorStop(1, "rgba(255,90,20,0)");
      x.fillStyle = g;
      x.fillRect(a - R, b - R, 2 * R, 2 * R);
    }
    x.globalCompositeOperation = "source-over";
  } });
};
