/** The real ground of the Alps stage (Terrain Tiles) and the studio's reckoned way over the Col Clapier. */
import { readFileSync } from "node:fs";
const root = new URL("../../..", import.meta.url).pathname;
/** Made by ground.ts: where it lies says LAND. */
const dir = process.env.LAND!, ground = JSON.parse(readFileSync(`${dir}/ground.json`, "utf8")), buf = readFileSync(`${dir}/ground.f32`);
const z = new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length));
export const route = JSON.parse(readFileSync(`${root}/data/map/alps.route.col-clapier.json`, "utf8"));
const pts = route.points as [number, number, number, number][];
export const LONG = route.length as number;
export function along(s: number): { x: number; y: number; h: number } {
  const at = (q: number) => { q = Math.max(0, Math.min(LONG - 1, q)); let i = pts.findIndex((p) => p[3] > q); i = i < 1 ? 1 : i; const [a, b] = [pts[i - 1]!, pts[i]!], u = (q - a[3]) / (b[3] - a[3] || 1); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u] as const; };
  const p = at(s), a = at(s - 90), b = at(s + 90); return { x: p[0], y: p[1], h: Math.atan2(b[1] - a[1], b[0] - a[0]) };
}
/** Real metres: how steep the way climbs, and how steep the hillside lies across it, over 200 m. */
const raw = (x: number, y: number) => z[Math.max(0, Math.min(ground.h - 1, Math.round((ground.north - y) / ground.cell))) * ground.w + Math.max(0, Math.min(ground.w - 1, Math.round((x - ground.west) / ground.cell)))]!;
export const height = raw;
export function slopes(s: number): { up: number; across: number } {
  const p = along(s), D = 120, [c, q] = [Math.cos(p.h), Math.sin(p.h)], a = along(s - 150), b = along(s + 150);
  return { up: (raw(b.x, b.y) - raw(a.x, a.y)) / 300, across: Math.abs(raw(p.x - q * D, p.y + c * D) - raw(p.x + q * D, p.y - c * D)) / (2 * D) };
}
