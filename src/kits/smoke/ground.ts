import { column } from "../../scene/block-camps.ts";
import { CLOSE } from "../../scene/block-ground.ts";
import type { Stand } from "../kit.ts";
import type { SmokeNow } from "./index.ts";

/** The column keeps its height on the picture, however wide that is. */
export const standSmoke: Stand<SmokeNow> = (out, { at: [x, y], age, fade }, { H, t, mpu, height, i }) => {
  const r = 1.5 * CLOSE.fire * mpu;
  column(out.smoke, H, t, x, y, height(x, y), r, 12 * r, 900 + i, fade, 1.7 * age);
};
