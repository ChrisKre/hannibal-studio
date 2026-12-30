/** Draws the baked trials on the kit's open ground: frame(NAME, SECOND, VIEW, OPTIONS). VIEW: { x, y, width }. */
import { E, ht, woods, TREES } from "../troops.js";
import { blockMesh, rect, style, puffs, cl } from "../engine.js";
const put = blockMesh(E.scene, 2000), dust = puffs(E.scene, "smoke", 700, 2.6), kept = {};
const KINDS = ["foot", "gauls", "legion", "horse", "numidians", "elephants", "foot"], SIDES = "CRG", F = 13;
const load = async (n) => (kept[n] ??= await (await fetch(`/bin/${n}.json`)).json());
window.troops([], { x: 0, y: 0, width: 400 }, 0, { w: 64, ss: 1 }); // nobody of the kit's own stands there
let clear = "";
export const frame = async (name, t, v, o = {}) => {
  const d = await load(name), i = Math.min(d.frames.length - 1, Math.round(t * 30)), a = d.frames[i], out = [];
  // Trees only where they can be seen, and off the ways of the units.
  const tall = ((o.tall ?? ((o.w ?? 1920) * 9) / 16) / (o.w ?? 1920)) * v.width * 0.6, key = `${name} ${v.x} ${v.y} ${v.width}`;
  if (key !== clear) { clear = key; const seen = TREES.filter((q) => (Math.abs(q.x) > 400 || Math.abs(q.y) > 300) && Math.abs(q.x - v.x) < v.width / 2 + 70 && Math.abs(q.y - v.y) < tall + 50); woods.forEach((w, k) => w.set(seen.filter((_, j) => (j & 3) === k))); }
  for (let k = 0; k < a.length; k += F) {
    const [x, y, z, h, p, q, L, W, T, mark, dead, sd, kd] = a.slice(k, k + F), side = SIDES[sd], piece = style.pieces[`block.${KINDS[kd]}`], g = ht(x, y);
    out.push({ x, y, z: g + z, h: -h, pitch: p, roll: q, L, W, H: T, sd: side, r: rect(side, mark ? piece.mark : "none", ...(mark || dead < 0.02 ? [] : [0.45, 0.45, 0.02, 0.02])), dead: dead > 0.5 });
    if (kd === 5 && dead < 0.5) for (const s of [-6, 6]) { const r = L / 2 + 6; out.push({ x: x + r * Math.cos(h) - s * Math.sin(h), y: y + r * Math.sin(h) + s * Math.cos(h), z: g + z + r * Math.sin(p) + s * Math.sin(q), h: -h, L: 13, W: 3.4, H: 3.4, sd: side, r: rect(side, "x", 0.49, 0.49, 0.02, 0.02), tusk: true }); }
  }
  const j = d.darts?.[i] ?? [];
  for (let k = 0; k < j.length; k += 5) { const [x, y, z, h, p] = j.slice(k, k + 5); out.push({ x, y, z: ht(x, y) + z, h: -h, pitch: p, L: 15, W: 1.3, H: 1.3, sd: "C", r: rect("C", "x", 0.49, 0.49, 0.02, 0.02), tusk: true }); }
  put(out);
  dust.set((o.dust === 0 ? [] : (d.dust ?? [])).filter((q) => t >= q.t && t < q.t + 1.6).slice(-700).map((q, k) => ({ id: k, x: q.x, y: q.y, z: ht(q.x, q.y) + 4 + 5 * (t - q.t), s: q.s * 0.55 * Math.sin(Math.PI * cl((t - q.t) / 1.6)) ** 0.7 })));
  const w = o.w ?? 1920;
  return E.draw({ ...v, h0: ht(v.x, v.y) }, w, o.tall ?? (w * 9) / 16, t, { a: o.light ?? "evening" }, { ss: o.ss ?? 1.25, pad: 60, shadow: o.shadow }).k;
};
window.frame = frame;
