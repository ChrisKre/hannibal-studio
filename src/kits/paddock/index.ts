/** A fenced meadow with horses that graze (an element a scene places as a group). How many, how large and how they stand is invented. */
import { type Camps, type GroupKit, PROP_SIZE } from "../kit.ts";

const [WOOD, COATS] = ["#6b4a2e", ["#5b3a24", "#8a5a34", "#3a2a22", "#a9825a", "#6e4428"]];
/** The fence's half sides in layout units, and where the horses stand in them, with their heading. */
const [WIDE, DEEP] = [140, 84];
const HERD = [[-92, 34, 0.4], [-52, -38, 2.7], [-14, 44, 5.9], [20, -10, 1.1], [62, 36, 3.6], [92, -40, 0.2], [-104, -44, 4.4]] as const;

export const paddock: GroupKit = {
  elements: [{ id: "paddock", family: "prop", what: "A meadow with a wooden fence, and horses in it that walk a little and graze", stands_for: "A stud farm or pasture the sources name; the number of horses, the fence and the exact place are invented", count_means: "nothing", sides: ["neutral"], params: [], verbs: ["appear", "fade"], layer: "props", scale: PROP_SIZE, status: "draft", version: 1, look: "docs/style.md, Ink plus depth" }],
  german: { paddock: ["Pferdekoppel", "Pferdekoppeln"] },
  open: 900,
  stand(out: Camps, n, { H, t, mpu, size, height, id }) {
    const u = mpu * size * n.alpha;
    // The studio places a box by its middle; `z` here is its foot.
    const box = (x: number, y: number, z: number, h: number, L: number, H: number, W: number, colour: string, shade = 1) => out.parts.push({ shape: "box", x, y, z: z + H / 2, h, L, H, W, colour, shade });
    // Posts, and two rails between each pair, from ground to ground.
    const corners = [[-WIDE, -DEEP], [WIDE, -DEEP], [WIDE, DEEP], [-WIDE, DEEP]] as const;
    corners.forEach(([ax, ay], k) => {
      const [bx, by] = corners[(k + 1) % 4]!;
      const many = Math.round(Math.hypot(bx - ax, by - ay) / 20);
      for (let i = 0; i < many; i++) {
        const at = (e: number) => [n.x + (ax + ((bx - ax) * e) / many) * u, n.y + (ay + ((by - ay) * e) / many) * u] as const;
        const [[x, y], [x2, y2]] = [at(i), at(i + 1)];
        const [z, z2] = [height(x, y), height(x2, y2)];
        box(x, y, z - 2 * u, 0, 2.6 * u, 18 * u, 2.6 * u, WOOD);
        const [long, h] = [Math.hypot(x2 - x, y2 - y), -Math.atan2(y2 - y, x2 - x)];
        for (const up of [6, 12]) box((x + x2) / 2, (y + y2) / 2, (z + z2) / 2 + up * u, h, long, 2 * u, 1.3 * u, WOOD, 1.15);
      }
    });
    for (const [i, [dx, dy, turn]] of HERD.entries()) {
      // A slow walk to and fro along the horse's own line; the head goes down to graze and up again.
      const w = t * (0.35 + 0.2 * H(i, id)) + 6 * H(i, id + 1);
      const h = turn + 0.25 * Math.sin(w * 0.7);
      const [c, s] = [Math.cos(h), -Math.sin(h)];
      const step = 9 * Math.sin(w);
      const [x, y] = [n.x + (dx + step * c) * u, n.y + (dy + step * s) * u];
      const z = height(x, y);
      const k = 2.4 * u;
      const coat = COATS[i % COATS.length]!;
      const part = (f: number, side: number, up: number, L: number, tall: number, W: number, shade = 1) => box(x + (f * c - side * s) * k, y + (f * s + side * c) * k, z + up * k, h, L * k, tall * k, W * k, coat, shade);
      part(0, 0, 5, 10, 4.4, 3.6);
      const down = 0.5 + 0.5 * Math.sin(w * 1.3 + i);
      part(5.6, 0, 7 - 3.5 * down, 2.4, 5, 2, 0.95);
      part(7.6, 0, 10 - 8 * down, 4, 2.2, 2, 0.9);
      part(-5.4, 0, 4, 1, 4.6, 1, 0.6);
      for (const [f, e] of [[3.8, 1.2], [3.8, -1.2], [-3.8, 1.2], [-3.8, -1.2]] as const) part(f + 0.8 * Math.sin(w * 6 + f + e) * Math.abs(Math.cos(w)), e, -0.5, 1.2, 6, 1.1, 0.75);
    }
  },
};
