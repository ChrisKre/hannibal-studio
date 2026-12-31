import style from "../../../data/block-style.json" with { type: "json" };
import { CLOSE } from "../../scene/block-ground.ts";
import { column, flames } from "../fire/index.ts";
import type { Camps, Ground, Stand } from "../kit.ts";
import type { SmokeNow } from "./index.ts";

const S = style.fire.signal;

/** The column keeps its height on the picture, however wide that is. */
export const standSmoke: Stand<SmokeNow> = (out, now, on) => {
  const { at: [x, y], age, fade } = now;
  const r = 1.5 * CLOSE.fire * on.mpu;
  if (now.signal) signal(out, on, x, y, age, fade);
  else column(out.smoke, on.H, on.t, x, y, on.height(x, y), r, 12 * r, 900 + on.i, fade, 1.7 * age);
};

/** Pale puffs close behind one another: narrow at the fire, wider and thinner on top, bent a little by the wind. */
function signal(out: Camps, { H, t, mpu, height, i }: Ground, x: number, y: number, age: number, fade: number): void {
  const [tall, z] = [S.tall * mpu, height(x, y)];
  for (let q = 0; q < S.puffs; q++) {
    // Each puff was let go at its own moment since the fire was lit, so the head rises and nothing stands there before it.
    const u = (age / S.rises + 1 - q / S.puffs) % 1;
    if (u * S.rises > age) continue;
    const id = 4000 + 100 * i + q;
    const sway = 0.018 * Math.sin(5 * u + 0.6 * age) * u;
    out.smoke.push({ x: x + tall * (S.lean * u ** 1.6 + sway), y: y + 0.12 * tall * u, z: z + tall * u, s: mpu * (S.foot + (S.head - S.foot) * u ** 0.8) * (0.9 + 0.2 * H(q, 71)), id, alpha: fade * Math.min(1, 12 * u) * Math.min(1, 2.6 * (1 - u)), pale: true });
  }
  flames(out, H, t, x, y, z, S.fire * mpu, 950 + i, fade * Math.min(1, age));
}
