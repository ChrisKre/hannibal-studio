/**
 * The light of a block picture: the hour's sun and sky from data/block-style.json (`lights`), and the shadows. What the
 * light does to the finished picture (tint, lift) it hands to the finish.
 */
import * as T from "three";
import style from "../../data/block-style.json" with { type: "json" };
import type { Plan } from "../scene/blocks.ts";
import { mix } from "./block-material.ts";
import { DIR } from "./target.ts";

type Rung = { dir: number[]; sun: number[]; sky: number[]; earth: number[]; tint: number[]; lift: number };
const LIGHTS = style.lights as Record<string, Rung>;
const TARGET: (Rung | null)[] = [null,
  { dir: [-0.66, 0.56, 0.36], sun: [6.6, 5.6, 4.3], sky: [1.0, 1.2, 1.6], earth: [0.42, 0.4, 0.34], tint: [1, 1, 1], lift: 1 },
  { dir: [-0.86, 0.33, 0.24], sun: [9.0, 6.3, 3.5], sky: [0.72, 0.92, 1.45], earth: [0.3, 0.25, 0.33], tint: [1, 1, 1], lift: 1 },
  { dir: [-0.62, 0.62, 0.4], sun: [4.6, 4.3, 3.8], sky: [1.9, 1.9, 2.0], earth: [0.8, 0.75, 0.7], tint: [1, 1, 1], lift: 1 },
];
if (DIR) LIGHTS.day = TARGET[DIR]!;

/** What the others need of the hour. */
export interface Hour {
  /** Towards the sun. */
  dir: T.Vector3;
  tint: [number, number, number];
  lift: number;
  /** How bright it is beside an evening, 1. */
  bright: number;
}

export class Light {
  private readonly sun = new T.DirectionalLight(0xffffff, 1);
  private readonly sky = new T.HemisphereLight(0xffffff, 0xffffff, 1);
  /** How strongly the sky lights the picture, times the light's own. */
  private readonly fill: number;

  constructor(scene: T.Scene, fill: number) {
    this.fill = fill;
    this.sun.castShadow = true;
    scene.add(this.sun, this.sun.target, this.sky);
  }

  /** Two rungs mixed, night over them. */
  set(light: Plan["light"]): Hour {
    const { sun, sky } = this;
    const [a, b, n] = [LIGHTS[light.rung]!, LIGHTS[light.next]!, LIGHTS.night!];
    const m3 = (k: "dir" | "sun" | "sky" | "earth" | "tint") => a[k].map((q, i) => mix(mix(q, b[k][i]!, light.mix), n[k][i]!, light.night)) as [number, number, number];
    const dir = new T.Vector3(...m3("dir")).normalize();
    sun.color.setRGB(...m3("sun"));
    sky.color.setRGB(...m3("sky"));
    sky.groundColor.setRGB(...m3("earth"));
    sky.intensity = this.fill;
    // How bright the hour is, for what has no light of its own.
    const [q, e] = [[...m3("sun"), ...m3("sky")], [...LIGHTS.evening!.sun, ...LIGHTS.evening!.sky]].map((l) => l.reduce((s, v) => s + v, 0)) as [number, number];
    return { dir, tint: m3("tint"), lift: mix(mix(a.lift, b.lift, light.mix), n.lift, light.night), bright: q / e };
  }

  /**
   * Shadows cover the view round a place (x, y) at the height y0 and a margin. `sm`: points along one side of their sheet,
   * `map`: on the campaign map.
   */
  shadows(dir: T.Vector3, [x, y, y0]: [number, number, number], wide: number, reach: number, sm: number, map: boolean): void {
    const { sun } = this;
    if (sun.shadow.mapSize.x !== sm) {
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      sun.shadow.mapSize.set(sm, sm);
    }
    // The middle snaps to whole texels so that edges do not crawl.
    const r = Math.hypot(wide / 2, reach) + 150;
    const st = (2 * r) / sm;
    const right = new T.Vector3(0, 1, 0).cross(dir).normalize();
    const upv = dir.clone().cross(right);
    const c = new T.Vector3(x, y0, -y);
    const [cu, cv] = [c.dot(right), c.dot(upv)];
    c.addScaledVector(right, Math.round(cu / st) * st - cu).addScaledVector(upv, Math.round(cv / st) * st - cv);
    // The mountains of the campaign map are drawn up to 45 km high.
    const off = (map ? 60000 : 6000) + r;
    sun.target.position.copy(c);
    sun.position.copy(c).addScaledVector(dir, off);
    Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 100, far: 2 * off });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias = -6 / (2 * off);
    sun.shadow.normalBias = st * 1.5;
  }
}
