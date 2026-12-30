/**
 * The commander's banner on the campaign map (#417, decided 29 Dec 2026): a cloth with a portrait or a letter hangs from a
 * bar on a pole under the sign of its side, and a plate over its upper edge carries the name and the number of men. It stands
 * at the head of the army and faces the camera; the lower edge of the cloth waves and the pole sways as the army goes; the portrait keeps its shape. Everything follows from the stand and the second.
 */
import * as T from "three";
import style from "../../../data/block-style.json" with { type: "json" };
import { TILT } from "../../scene/block-ground.ts";
import { BANNER, clothAt, COMMANDERS, type LeaderStand } from "./index.ts";
import { lookOfSide } from "../../scene/settings.ts";

const B = style.banner;
/** How far the banner leans back, and how much taller it is made so that the slanted camera sees its true shape. */
const LEAN = (B.lean_degrees * Math.PI) / 180;
const UP = 1 / Math.cos(TILT - LEAN);
/** Lengths in widths of the cloth, from the foot of the pole: the bar, the lower edge of the plate, the upper end of the pole. */
const [BAR, PLATE, POLE] = [1.6, 1.5, 1.85];
/** The right wing of Rome's eagle with half its tail, from the neck down, and its head, which looks to the right; about its middle. */
const WING: [number, number][] = [[0.07, 0.3], [0.16, 0.26], [0.3, 0.38], [0.46, 0.52], [0.62, 0.6], [0.66, 0.44], [0.58, 0.43], [0.62, 0.28], [0.52, 0.29], [0.53, 0.15], [0.42, 0.18], [0.4, 0.05], [0.3, 0.1], [0.22, -0.02], [0.14, -0.12], [0.1, -0.24], [0.22, -0.5], [0.08, -0.46]];
const HEAD: [number, number][] = [[-0.06, 0.48], [0, 0.5], [0.08, 0.49], [0.12, 0.43], [0.21, 0.38], [0.11, 0.36]];
/** A boar on a pole, looking to the right, for peoples whose standard it is taken to be: a guess (docs/features/renderer/README.md). */
const BOAR: [number, number][] = [[-0.62, 0.12], [-0.55, 0.26], [-0.42, 0.3], [-0.36, 0.42], [-0.26, 0.33], [-0.16, 0.46], [-0.06, 0.35], [0.05, 0.47], [0.14, 0.34], [0.26, 0.4], [0.32, 0.26], [0.46, 0.18], [0.66, 0.02], [0.64, -0.08], [0.5, -0.08], [0.52, 0.02], [0.44, -0.04], [0.36, -0.14], [0.36, -0.42], [0.24, -0.42], [0.2, -0.18], [-0.18, -0.16], [-0.24, -0.42], [-0.37, -0.42], [-0.38, -0.2], [-0.5, -0.06], [-0.58, 0.02], [-0.72, 0.0], [-0.72, 0.08]];
/** Pixels of a plate's sheet: name, second line, height with both and with the name alone. */
const SHEET = { name: 92, line: 46, both: 176, one: 124, side: 38 };

interface Banner {
  o: T.Group;
  cloth: T.BufferAttribute;
  rest: Float32Array;
  plate: T.Mesh;
}
export interface Paints {
  /** A lit colour, and a picture that keeps its own light. */
  toon: (colour: string) => T.Material;
  flat: (map: T.Texture) => T.Material;
  /** A surface that brings its own light in its points' colours, with or without a picture. */
  painted: (map?: T.Texture) => T.Material;
}

/** The outline of a side's sign, about its middle. */
export function signShapes(side: string): T.Shape[] {
  const look = lookOfSide(side).sign;
  if (look === "eagle") return [new T.Shape([...[...HEAD, ...WING, [0, -0.52] as const].map(([x, y]) => new T.Vector2(x, y)), ...WING.map(([x, y]) => new T.Vector2(-x, y)).reverse(), new T.Vector2(-0.09, 0.4)])];
  if (look === "boar") return [new T.Shape(BOAR.map(([x, y]) => new T.Vector2(x, y)).reverse())];
  const [crescent, disc] = [new T.Shape(), new T.Shape()];
  crescent.absarc(0, 0, 0.27, Math.PI * 0.94, Math.PI * 2.06, false);
  crescent.absarc(0, 0.12, 0.235, Math.PI * 1.98, Math.PI * 1.02, true);
  disc.absarc(0, 0.12, 0.12, 0, 2 * Math.PI, false);
  return [crescent, disc];
}

export class Banners {
  private readonly scene: T.Scene;
  private readonly paints: Paints;
  private readonly faces = new Map<string, Promise<T.Texture>>();
  private readonly made = new Map<string, Banner>();
  /** Plates by their words; a film changes them seldom. */
  private readonly plates = new Map<string, { mat: T.Material; wide: number; tall: number }>();
  constructor(scene: T.Scene, paints: Paints) {
    this.scene = scene;
    this.paints = paints;
  }

  /** Loads the cloths a scene shows; `draw` refuses a person without one. */
  async load(people: readonly string[]): Promise<void> {
    await Promise.all(people.map(async (who) => {
      let face = this.faces.get(who);
      if (!face) {
        const file = `${who}-banner.webp`;
        face = new T.TextureLoader().loadAsync(`/portraits/${file}`).catch(() => {
          this.faces.delete(who);
          throw new Error(`the banner data/portraits/${file} does not load`);
        });
        this.faces.set(who, face);
      }
      const map = await face;
      if (this.made.has(who)) return;
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 8;
      this.made.set(who, this.make(map, COMMANDERS[who]!.side));
    }));
  }

  private make(map: T.Texture, side: string): Banner {
    const [wood, gold] = [this.paints.toon(B.wood), this.paints.toon(B.gold)];
    const o = new T.Group();
    const add = (g: T.BufferGeometry, m: T.Material | T.Material[]) => {
      const e = new T.Mesh(g, m);
      e.frustumCulled = false;
      o.add(e);
      return e;
    };
    // Nothing here casts a shadow: at this size it would lie over a whole coast, and the pole's would read as a route.
    // The pole with its iron foot and the sign of its side, the bar with its knobs, and three loops that hold the cloth.
    add(new T.CylinderGeometry(0.028, 0.034, POLE, 8).translate(0, POLE / 2, 0), wood);
    add(new T.ConeGeometry(0.05, 0.16, 8).rotateX(Math.PI).translate(0, 0.04, 0), gold);
    add(new T.BoxGeometry(0.26, 0.05, 0.1).translate(0, POLE, 0), gold);
    for (const g of Banners.sign(side)) add(g, gold);
    add(new T.CylinderGeometry(0.026, 0.026, 1.2, 8).rotateZ(Math.PI / 2).translate(0, BAR, 0.04), wood);
    for (const x of [-0.61, 0.61]) add(new T.SphereGeometry(0.048, 10, 8).translate(x, BAR, 0.04), gold);
    for (const x of [-0.4, 0, 0.4]) add(new T.BoxGeometry(0.08, 0.12, 0.09).translate(x, BAR, 0.05), gold);
    // The picture carries the shape of the cloth: its tongues or its fringe.
    const { width, height } = map.image as HTMLImageElement;
    const long = height / width;
    const g = new T.PlaneGeometry(1, long, 14, 14).translate(0, BAR + 0.02 - long / 2, 0.08);
    add(g, this.paints.flat(map));
    const cloth = g.attributes.position as T.BufferAttribute;
    const plate = add(new T.BoxGeometry(1, 1, 0.06).translate(0, 0.5, 0), Array(6).fill(this.paints.toon(B.plate)));
    plate.position.set(0, PLATE, 0.17);
    o.visible = false;
    this.scene.add(o);
    return { o, cloth, rest: Float32Array.from(cloth.array), plate };
  }

  /** What stands on the pole: an eagle, a boar, or a disc in a crescent, as the settings give the side. */
  private static sign(side: string): T.BufferGeometry[] {
    const solid = (s: T.Shape, y: number, k = 1) => new T.ExtrudeGeometry(s, { depth: 0.05, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 2, curveSegments: 20 }).scale(k, k, 1).translate(0, y, -0.02);
    const [one, two] = signShapes(side) as [T.Shape, T.Shape?];
    if (two) return [solid(one, POLE + 0.3), solid(two, POLE + 0.3)];
    return [solid(one, POLE + (lookOfSide(side).sign === "eagle" ? 0.32 : 0.3), lookOfSide(side).sign === "eagle" ? 0.6 : 0.62)];
  }

  /** The dark plate with its bronze edge: the name, and under it the number of men where there is one. */
  private words(name: string, line: string): { mat: T.Material; wide: number; tall: number } {
    const key = `${name}|${line}`;
    let p = this.plates.get(key);
    if (p) return p;
    const c = document.createElement("canvas");
    const x = c.getContext("2d")! as CanvasRenderingContext2D & { letterSpacing: string };
    const font = (size: number, weight: number) => {
      x.font = `${weight} ${size}px Cinzel`;
      x.letterSpacing = `${0.05 * size}px`;
    };
    font(SHEET.name, 800);
    let wide = x.measureText(name).width;
    font(SHEET.line, 700);
    if (line) wide = Math.max(wide, x.measureText(line).width);
    c.width = Math.ceil(wide + 2 * SHEET.side);
    c.height = line ? SHEET.both : SHEET.one;
    x.fillStyle = B.plate;
    x.fillRect(0, 0, c.width, c.height);
    x.strokeStyle = B.edge;
    x.lineWidth = 7;
    x.strokeRect(9, 9, c.width - 18, c.height - 18);
    x.textAlign = "center";
    font(SHEET.name, 800);
    x.fillStyle = B.name;
    x.fillText(name, c.width / 2, 92);
    font(SHEET.line, 700);
    x.fillStyle = B.line;
    if (line) x.fillText(line, c.width / 2, 147);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8;
    const tall = (B.plate_height * c.height) / SHEET.both;
    p = { mat: this.paints.flat(map), wide: (tall * c.width) / c.height, tall };
    this.plates.set(key, p);
    return p;
  }

  /** A small banner's plate is larger for its cloth, so that the name can still be read. */
  private static plateScale = (l: Pick<LeaderStand, "large">) => B.plate_small + (1 - B.plate_small) * l.large;

  /** Half the width of what stands on the picture and its height, in metres of the picture's width. */
  size(l: Pick<LeaderStand, "name" | "number" | "large" | "side" | "alpha">): { half: number; tall: number } {
    const p = this.words(l.name, l.number);
    const k = Banners.plateScale(l);
    return { half: l.side * l.alpha * Math.max(BANNER.half, (p.wide * k) / 2), tall: l.side * l.alpha * Math.max(BANNER.tall, PLATE + p.tall * k) };
  }

  draw(list: readonly LeaderStand[], t: number, _wind = 0): void {
    for (const b of this.made.values()) b.o.visible = false;
    for (const l of list) {
      const b = this.made.get(l.person);
      if (!b) throw new Error(`the banner of ${l.person} is not loaded`);
      const p = this.words(l.name, l.number);
      const k = Banners.plateScale(l);
      (b.plate.material as T.Material[])[4] = p.mat;
      b.plate.scale.set(p.wide * k, p.tall * k, 1);
      const wind = B.wind.still + (B.wind.march - B.wind.still) * l.go;
      const [a, r] = [b.cloth.array as Float32Array, b.rest];
      for (let i = 0; i < a.length; i += 3) {
        const [x, y] = [r[i]!, r[i + 1]!];
        const [dx, dz] = clothAt(x, BAR + 0.02 - y, wind, t);
        a[i] = x + dx;
        a[i + 2] = r[i + 2]! + dz;
      }
      b.cloth.needsUpdate = true;
      b.o.visible = true;
      b.o.position.set(l.x, l.z, -l.y);
      // It is set up out of the ground and taken down into it: a thing on the land does not fade.
      const s = l.side * l.alpha;
      b.o.scale.set(s, s * UP, s);
      b.o.rotation.set(-LEAN, 0, B.sway * l.go * Math.sin(2.6 * t));
    }
  }
}
