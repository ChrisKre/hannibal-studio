/** Direction 3, lit from within: where the crowd at Cannae is pressed hardest its blocks begin to glow (crowd.ts works the pressure out). Beats `mitte-sog` to `ende-kreis`, episode 10. The glow is our reckoning, not a source's. */
import { open, camera, frame, words, fadeEnds, jpg, u } from "/lab/stagepage.ts"; import { Kit, cl, sm, mix, hash, type Piece } from "/lab/kit.ts"; import { crowd, foes, NR, S, END, FPS } from "/lab/crowd.ts";
const s = await open({ stage: "cannae", end: END, width: 5, middle: [0, 300], light: [{ at: 0, light: "day" }, { at: 10, light: "evening" }] }), r = s.r, kit = new Kit(r.scene, 900), T = crowd(), at = (f: number, i: number, k: number) => mix(T.at(Math.floor(f), i, k), T.at(Math.floor(f) + 1, i, k), f % 1);
const C: [number, number] = [0, 300], REF = 780, RISE: [number, number][] = []; for (let x = -3600; x <= 3600; x += 90) for (let y = -2300; y <= 3000; y += 90) RISE.push([C[0] + x, C[1] + y]); r.plant(RISE);
const g = (x: number, y: number): number => r.on.height(x, y); let now = 0, hot: [number, number, number][] = []; const draw = r.draw.bind(r);
const lit = (v: number) => (1 - 0.93 * sm(now, 35.2, 38.6)) * (1 - Math.exp(-((v / REF) ** 1.25)));
r.draw = (p: any, ...rest: any[]) => {
  const t = now, f = Math.min(END * FPS, t * FPS), l: Piece[] = []; hot = [];
  for (let i = 0; i < NR; i++) { const [x, y, a] = [at(f, i, 0), at(f, i, 1), at(f, i, 2)], dead = T.at(Math.floor(f), i, 8), q = dead >= 0 ? sm(dead, 0, 0.8) : 0, e = [0, 1, 2, 3].map((k) => lit(at(f, i, 3 + k))), core = lit(at(f, i, 7) / 2.6) * (1 - q), pulse = 1 + 0.07 * Math.sin(t * 5 + i * 2.1), sq = core * (1 - q);
    l.push({ x, y, z: g(x, y) - 4 + (q > 0 ? 0 : 0), h: a + q * 0.5 * (hash(i, 9) - 0.5), L: S * (1 - 0.05 * sq) * (1 + 0.06 * q), W: S * (1 - 0.05 * sq) * (1 + 0.06 * q), H: mix(S * (0.82 + 0.28 * sq), S * 0.16, q), side: "rome", sign: 1, glow: e.map((v) => v * 1.15 * pulse * (1 - q)), core: core * 0.62 * pulse, low: q * 0.78, seed: i % 89 });
    if (core > 0.12) hot.push([x, y, core * pulse]); }
  for (let j = 0; j < foes.length; j++) { const q = foes[j]!, [x, y, h] = q.at(t), [x2, y2] = q.at(t + 0.1), v = Math.hypot(x2 - x, y2 - y) * 10, hop = Math.abs(Math.sin(t * 7 + j)) * cl(v / 260) * 9; if (Math.abs(x) > 3300) continue; const horse = q.kind === "horse"; l.push({ x, y, z: g(x, y) - 4 + hop, h, L: horse ? S * 1.35 : S, W: horse ? S * 0.78 : S, H: S * (horse ? 1.0 : 0.82), side: q.kind === "gaul" ? "gauls" : "carthage", sign: horse ? 2 : 1, seed: j % 83 }); }
  // Dust where the horse ride and where men strike.
  const puff = (j: number, a: number, r0: number, alpha: number) => { const q = foes[j]!, b = Math.floor(t + hash(j, 20)) - a - hash(j, 20); if (b < 0 || b > t) return; const age = (t - b) / 3, [x, y] = q.at(b); p.dust.push({ x: x + 30 * age, y: y - 20 * age, r: r0 * (0.7 + 1.2 * age), id: j * 5 + a, alpha: alpha * (1 - age) * cl(age * 6) }); };
  for (let j = 0; j < foes.length; j++) if (foes[j]!.kind === "horse") { if (t > 11.5 && t < 21) for (let a = 0; a < 3; a++) puff(j, a, 85, 0.42); } else if (t > 13 && j % 5 === 0) for (let a = 0; a < 2; a++) puff(j, a, 60, 0.16);
  kit.set(l); draw(p, ...rest);
};
const set = r.light.set.bind(r.light); r.light.set = (...a: any[]) => { const o = set(...a), q = 0.5 * sm(now, 9, 19); r.light.sun.color.multiplyScalar(1 - q); r.light.sky.color.multiplyScalar(1 - 0.55 * q); return o; };
const cam = (t: number) => t < 22 ? camera([{ at: 0.5, look: [0, 760], km: 6.6 }, { at: 13, look: [0, 420], km: 5.2 }], t) : camera([{ at: 23, look: [0, 420], km: 5.2 }, { at: END, look: [0, 260], km: 4.1 }], t);
/** The glow in the air: a soft light over the hot blocks. */
function bloom(c: CanvasRenderingContext2D, mpu: number): void { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "lighter"; for (const [x, y, k] of hot) { const [X, Y] = r.px(x, y, g(x, y) + S * 0.8) as [number, number], R = (S * 1.9 * u) / mpu, G = c.createRadialGradient(X, Y, 0, X, Y, R); G.addColorStop(0, `rgba(255,120,30,${0.13 * k * k})`); G.addColorStop(0.5, `rgba(255,70,10,${0.045 * k * k})`); G.addColorStop(1, "rgba(255,40,0,0)"); c.fillStyle = G; c.fillRect(X - R, Y - R, 2 * R, 2 * R); } c.restore(); }
(window as any).draw = async (t: number) => {
  now = t; const v = cam(t); frame(s, t, v); const c = s.ctx; bloom(c, v.mpu);
  words(c, "Glut = Druck im Gedränge, von uns berechnet", 640, 694, 14, sm(t, 6, 7.5) * (1 - sm(t, 16, 18)), { font: "700", colour: "#f2d9b4", space: 0 });
  fadeEnds(c, Math.max(1 - sm(t, 0, 0.7), sm(t, END - 1.2, END - 0.1))); return jpg(s.canvas);
};
