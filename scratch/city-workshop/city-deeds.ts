/** TRIAL (city workshop): what happens to a city, and the small towns without their plate. */
import type { Footing } from "../scene/block-ground.ts";
import { type CityStand, MAP, type TownStand } from "../scene/block-map.ts";
import { H, type Plan } from "../scene/blocks.ts";
import type { Part } from "../scene/block-camps.ts";
import style from "../../data/block-style.json" with { type: "json" };
import { builtCity, TRIAL } from "./city-trial.ts";

const ROOFS = ["#74452f", "#7d5236", "#5f4130", "#6b5138"];
export function townOnLand(on: Footing, t: TownStand): Part[] {
  const seed = [...t.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7);
  const m = (t.wide / 19) * t.shown, up = m * 1.25;
  const out: Part[] = [];
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4 + H(i, seed), r = 2.05 * Math.sqrt(i) * (0.9 + 0.3 * H(i, seed + 2));
    const [x, y] = [t.x + Math.cos(a) * r * m * 1.1, t.y + Math.sin(a) * r * m];
    if (on.shore(x, y) < 1.2 * m) continue;
    const [L, W, high] = [2.1 + 0.8 * H(i, seed + 3), 1.5 + 0.4 * H(i, seed + 4), 1.3 + 0.7 * H(i, seed + 5) + (i ? 0 : 1.4)];
    const h = 1.6 * H(i, seed + 6), z = on.height(x, y);
    out.push({ shape: "box", x, y, z: z + (high / 2 - 0.6) * up, h, L: L * m, H: (high + 1.2) * up, W: W * m, colour: "#7d6e55", shade: 1.15 + 0.4 * H(i, seed + 7) });
    out.push({ shape: "tent", x, y, z: z + high * up, h, L: 1.16 * L * m, H: 0.9 * up, W: 1.24 * W * m, colour: ROOFS[Math.floor(4 * H(i, seed + 8))]!, shade: 1.1 + 0.5 * H(i, seed + 9) });
  }
  return out;
}
export function deeds(plan: Plan, cities: CityStand[], on: Footing, t: number): void {
  for (const c of cities) {
    const st = TRIAL.states[c.id] ?? {};
    const b = builtCity(c, on, TRIAL.way), k = b.k, kt = k * MAP.city_tall, s = 1 / MAP.city_ranks[c.rank - 1]!;
    const at = (x: number, y: number, up = 0) => ({ x: b.ox + x * k, y: b.oy + y * k, z: b.ground(x, y) + up * kt });
    const land = (x: number, y: number) => on.shore(b.ox + x * k, b.oy + y * k) > 0.8 * k;
    const siege = st.siege ?? 0;
    if (siege > 0) {
      const side = (style.sides as Record<string, { top: string }>)[st.by ?? "carthage"]!.top;
      // Two rings: stakes on a bank facing the city, and the tents and men of the besiegers behind it.
      const n = Math.round(150 / s);
      for (let i = 0; i < n * siege; i++) {
        const a = (i / n) * 2 * Math.PI + 0.6, r = b.radius(a) * 1.3 + 1.6 * s;
        const [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
        if (!land(x, y)) continue;
        plan.camps.parts.push({ shape: "box", ...at(x, y, 0.25 * s), h: -(a + Math.PI / 2), L: (2 * Math.PI * r * 1.15 * k) / n, H: 1.7 * s * kt, W: 0.7 * s * k, colour: "#7a5a34", shade: 1.35 + 0.4 * H(i, 3) });
        if (i % 9 === 4) plan.camps.parts.push({ shape: "box", ...at(x, y, 0.7 * s), h: -a, L: 1.15 * s * k, H: 3 * s * kt, W: 1.15 * s * k, colour: "#6d5130", shade: 1.35 });
        if (i % 3 === 0) { const q = r + (1.9 + 1.2 * H(i, 9)) * s; const [u, v] = [Math.cos(a) * q, Math.sin(a) * q]; if (land(u, v)) plan.camps.parts.push({ shape: "tent", ...at(u, v), h: a + H(i, 4), L: 1.4 * s * k, H: 1.2 * s * kt, W: 1.25 * s * k, colour: "#94815c", shade: 1.25 }); }
        if (i % 7 === 2) for (const e of [0, 1]) { const q = r + (3.9 + 1.5 * e) * s; const [u, v] = [Math.cos(a) * q, Math.sin(a) * q]; if (land(u, v)) plan.camps.parts.push({ shape: "box", ...at(u, v, 0.4 * s), h: -(a + Math.PI / 2), L: 2.6 * s * k, H: 0.9 * s * kt, W: 1.2 * s * k, colour: side, shade: 1.9 }); }
      }
    }
    // Smoke of hearths: thin and pale; of a fire: thick, with flames under it.
    const burn = st.burn ?? 0, hearth = (st.grow ?? 1) >= 1 && burn < 0.05 ? 1 : 0;
    const puffs = (x: number, y: number, up: number, size: number, count: number, tall: number, life: number, alpha: number, id: number) => {
      for (let i = 0; i < count; i++) { const u = ((t / life + i / count + H(id, 2)) % 1 + 1) % 1; const p = at(x, y, up + u * tall); plan.camps.smoke.push({ x: p.x + (u * tall * 0.55 + 0.4 * Math.sin(u * 7 + id)) * k, y: p.y + u * tall * 0.12 * k, z: p.z, s: size * (0.35 + 1.1 * u) * k, id: id * 17 + i, alpha: alpha * Math.min(1, u * 5) * (1 - u) }); }
    };
    if (hearth) for (let i = 0; i < 3; i++) { const a = i * 2.3 + c.seed, r = 0.55 * b.radius(a); puffs(Math.cos(a) * r, Math.sin(a) * r, 1.4 * s, 0.42 * s, 7, 5 * s, 5, 0.3, i + 40 * c.seed); }
    if (burn > 0.02) for (let i = 0; i < 9; i++) {
      const a = i * 2.4, r = (0.25 + 0.6 * H(i, 5)) * b.radius(a), [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
      const on_ = Math.min(1, Math.max(0, burn * 3 - i * 0.22));
      if (on_ <= 0) continue;
      if (i < 5) puffs(x, y, 1.5 * s, 1.5 * s, 12, 11 * s, 4.5, 0.85 * on_, 300 + i);
      for (let j = 0; j < 5; j++) { const u = ((t * 1.3 + j / 5 + H(i, j)) % 1 + 1) % 1; const p = at(x + (H(j, i) - 0.5) * 1.2 * s, y, (0.7 + u * 2.4) * s); plan.camps.flames.push({ ...p, s: 0.62 * s * (1.1 - 0.7 * u) * k, id: 900 + i * 9 + j, alpha: on_ * (1 - u) }); }
    }
  }
}
