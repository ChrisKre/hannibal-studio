/**
 * The light of a block picture: the hour's sun and sky from data/block-style.json (`lights`), what the weather makes of them, the
 * shade of clouds, the shadows, and the lamps that stand in for fires. What the light does to the finished picture (tint, lift)
 * it hands to the finish.
 */
import * as T from "three";
import style from "../../data/block-style.json" with { type: "json" };
import type { Glow } from "../kits/kit.ts";
import type { Plan } from "../scene/blocks.ts";
import { brightAt } from "../scene/country.ts";
import { AIR, mix } from "./block-material.ts";

type Rung = { dir: number[]; sun: number[]; sky: number[]; earth: number[]; tint: number[]; lift: number };
type Three = [number, number, number];
const LIGHTS = style.lights as unknown as Record<string, Rung>;
const { shade: SHADE, closed: CLOSED, lamps: LAMPS, high_land: HIGH } = style.air;

/** What the others need of the hour. */
export interface Hour {
  /** Towards the sun. */
  dir: T.Vector3;
  tint: Three;
  lift: number;
  /** How much of the picture's dark edge is left, 1 all of it. */
  edge: number;
  /** How bright it is beside an evening, 1. */
  bright: number;
  night: number;
  /** The colour of rain, snow and mist in this light. */
  haze: Three;
}
/** One light for the fires that burn close together. */
export interface Lamp {
  x: number;
  y: number;
  z: number;
  /** How far its fires shine, in metres. */
  r: number;
  /** How strong it is beside one fire. */
  k: number;
}

/** The fires of a picture as a few lamps, the strongest first; a lamp flickers with its second alone. */
export function lampsOf(glows: readonly Glow[], t: number): Lamp[] {
  const heaps: { x: number; y: number; z: number; r: number; w: number; id: number }[] = [];
  for (const q of glows) {
    if (q.alpha < 0.01) continue;
    const h = heaps.find((e) => Math.hypot(e.x / e.w - q.x, e.y / e.w - q.y) < LAMPS.together * Math.max(e.r, q.r));
    const w = q.alpha;
    if (h) Object.assign(h, { x: h.x + q.x * w, y: h.y + q.y * w, z: h.z + q.z * w, r: Math.max(h.r, q.r), w: h.w + w });
    else heaps.push({ x: q.x * w, y: q.y * w, z: q.z * w, r: q.r, w, id: q.id });
  }
  return heaps.sort((a, b) => b.w * b.r - a.w * a.r).slice(0, LAMPS.most).map((h) => ({
    x: h.x / h.w, y: h.y / h.w, z: h.z / h.w, r: h.r,
    k: Math.min(1, h.w) * Math.min(2.2, Math.max(1, h.w) ** 0.4) * (1 + LAMPS.flicker * (Math.sin(t * 7.3 + h.id * 1.7) * Math.sin(t * 4.1 + h.id * 0.9) + 0.5 * Math.sin(t * 13.7 + h.id))),
  }));
}

export class Light {
  private readonly sun = new T.DirectionalLight(0xffffff, 1);
  private readonly sky = new T.HemisphereLight(0xffffff, 0xffffff, 1);
  private readonly lamps: T.PointLight[] = [];
  /** How strongly the sky lights the picture, times the light's own. */
  private readonly fill: number;
  private readonly nz: T.Texture;
  private readonly map: boolean;

  constructor(scene: T.Scene, fill: number, nz: T.Texture, map: boolean) {
    this.fill = fill;
    this.nz = nz;
    this.map = map;
    this.sun.castShadow = true;
    scene.add(this.sun, this.sun.target, this.sky);
    // A picture without fire is drawn without them: every lamp costs time in every pixel.
    for (let i = 0; i < LAMPS.most; i++) {
      const l = new T.PointLight(new T.Color().setRGB(...(LAMPS.colour as Three)), 0, 0, LAMPS.decay);
      l.visible = false;
      this.lamps.push(l);
      scene.add(l);
    }
  }

  /** How far close ground is on its way to the campaign map's light, 0 to 1 (src/scene/country.ts). */
  towards = 0;
  /** How the campaign views of a scene with a `land` are lit (src/scene/country.ts), else null. */
  campaign: ReturnType<typeof brightAt> | null = null;
  /** Two rungs mixed, night over them, then the weather. */
  set(light: Plan["light"], air: Plan["air"]): Hour {
    const { sun, sky } = this;
    const [a, b, n] = [LIGHTS[light.rung]!, LIGHTS[light.next]!, LIGHTS.night!];
    const m3 = (k: "dir" | "sun" | "sky" | "earth" | "tint") => a[k].map((q, i) => mix(mix(q, b[k][i]!, light.mix), n[k][i]!, light.night)) as Three;
    const dir = new T.Vector3(...m3("dir")).normalize();
    const high = this.map || this.fill > 1;
    const up = high ? 1 : this.towards;
    if (up > 0) dir.setY(dir.y + HIGH.sun_up * up).normalize();
    const { cloud, flash } = air;
    const grey = (c: Three, least = 0) => ((l) => c.map((v) => mix(v, l, Math.max(least, cloud * CLOSED.grey))) as Three)((c[0] + c[1] + c[2]) / 3);
    const s = grey(m3("sun")).map((v, i) => v * (1 - cloud * (1 - CLOSED.sun)) + flash * CLOSED.flash[i]!) as Three;
    const k = grey(m3("sky"), up * HIGH.grey).map((v, i) => v * (1 + cloud * (CLOSED.sky - 1)) + 0.12 * flash * CLOSED.flash[i]!) as Three;
    sun.color.setRGB(...s);
    sky.color.setRGB(...k);
    sky.groundColor.setRGB(...m3("earth"));
    sky.intensity = this.fill;
    // How bright the hour is, for what has no light of its own.
    const e = [...LIGHTS.evening!.sun, ...LIGHTS.evening!.sky].reduce((q, v) => q + v, 0);
    const haze = k.map((v, i) => (0.115 * v + 0.012 * s[i]!) * (1 - 0.45 * light.night)) as Three;
    // A night takes nothing from the day's light: it has its own.
    const [lit, dark] = [1 - light.night, this.campaign?.night];
    return { dir, tint: m3("tint").map((v, i) => v * mix(1, dark?.tint[i] ?? 1, light.night)) as Three, lift: mix(mix(a.lift, b.lift, light.mix), n.lift, light.night) * mix(1, this.campaign?.lift ?? 1, lit) * mix(1, dark?.lift ?? 1, light.night), edge: mix(this.campaign?.edge ?? 1, dark?.edge ?? 1, light.night), bright: [...s, ...k].reduce((q, v) => q + v, 0) / e, night: light.night, haze };
  }

  /** The clouds' shade and lying snow, for a picture of w × h pixels, `wide` metres across, seen by this camera. */
  air(cam: T.Camera, w: number, h: number, wide: number, t: number, air: Plan["air"], night: number): void {
    AIR.airN.value = this.nz;
    AIR.airM.value.copy(cam.matrixWorld);
    // Clouds keep a size on the picture without sliding over the land in a zoom: two sizes mixed, like the land's grain.
    const g = Math.max(0, Math.log2((SHADE.size * wide) / (this.map ? 64000 : 1000)));
    const one = (this.map ? 64000 : 1000) * 2 ** Math.floor(g);
    AIR.airP.value.set(one, 2 * one, g % 1, -SHADE.drift * t);
    AIR.airF.value.set(w, h, this.map ? SHADE.map_middle : mix(1, SHADE.map_middle, this.towards), 0);
    // Under a closed sky there is no bright patch and no dark one: the light itself is weak already.
    const c = this.campaign;
    const even = Math.max(air.cloud, c ? mix(c.shade, c.night.shade, night) : 0);
    const [q, r] = [mix(SHADE.sun, SHADE.map_sun, this.map ? 1 : this.towards), SHADE.sky.map((v, i) => mix(v, SHADE.map_sky[i]!, this.map ? 1 : this.towards))];
    AIR.airS.value.set(mix(q, 1, even), ...(r.map((v) => mix(v, 1, 0.75 * even)) as Three));
    AIR.airW.value = air.lies;
  }

  /** Fires light what stands round them. `night`: they are seen better in the dark. */
  fires(glows: readonly Glow[], t: number, night: number): Lamp[] {
    const list = lampsOf(glows, t);
    this.lamps.forEach((l, i) => {
      const q = list[i];
      l.visible = list.length > 0;
      l.intensity = q ? mix(LAMPS.day, LAMPS.night, night) * q.k * q.r ** LAMPS.decay : 0;
      if (q) l.position.set(q.x, q.z + LAMPS.high * q.r, -q.y);
    });
    return list;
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
