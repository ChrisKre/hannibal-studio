/**
 * The commander's banner on the campaign map (#417, decided 29 Dec 2026): a cloth with a portrait or a letter hangs from a
 * bar on a pole, and a plate over it carries the name and the number of men. It stands at the head of the army and faces
 * the camera; the cloth waves and the pole sways as the army goes. Everything follows from the stand and the second.
 */
import * as T from "three";
import style from "../../data/block-style.json" with { type: "json" };
import { TILT } from "../scene/block-ground.ts";
import { BANNER, type LeaderStand } from "../scene/host.ts";

const B = style.banner;
/** How far the banner leans back, and how much taller it is made so that the slanted camera sees its true shape. */
const LEAN = (B.lean_degrees * Math.PI) / 180;
const UP = 1 / Math.cos(TILT - LEAN);
/** Lengths in widths of the cloth, from the foot of the pole: the bar, and the lower edge of the plate. */
const [BAR, PLATE] = [1.6, 1.7];
const CLOTH = B.size[1]! / B.size[0]!;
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
        const file = `${who}-banner.jpg`;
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
      this.made.set(who, this.make(map));
    }));
  }

  private make(map: T.Texture): Banner {
    const [wood, gold] = [this.paints.toon(B.wood), this.paints.toon(B.gold)];
    const o = new T.Group();
    const add = (g: T.BufferGeometry, m: T.Material | T.Material[]) => {
      const e = new T.Mesh(g, m);
      e.frustumCulled = false;
      o.add(e);
      return e;
    };
    // Nothing here casts a shadow: at this size it would lie over a whole coast, and the pole's would read as a route.
    // The pole with its iron foot and spear tip, the bar with its knobs, and three loops that hold the cloth.
    add(new T.CylinderGeometry(0.028, 0.034, 2.1, 8).translate(0, 1.05, 0), wood);
    add(new T.ConeGeometry(0.05, 0.16, 8).rotateX(Math.PI).translate(0, 0.04, 0), gold);
    add(new T.SphereGeometry(0.05, 8, 6).translate(0, 2.2, 0), gold);
    add(new T.ConeGeometry(0.075, 0.3, 4).scale(1, 1, 0.45).translate(0, 2.36, 0), gold);
    add(new T.CylinderGeometry(0.026, 0.026, 1.2, 8).rotateZ(Math.PI / 2).translate(0, BAR, 0.04), wood);
    for (const x of [-0.61, 0.61]) add(new T.SphereGeometry(0.048, 10, 8).translate(x, BAR, 0.04), gold);
    for (const x of [-0.4, 0, 0.4]) add(new T.BoxGeometry(0.08, 0.12, 0.09).translate(x, BAR, 0.05), gold);
    const g = new T.PlaneGeometry(1, CLOTH, 14, 14).translate(0, BAR + 0.02 - CLOTH / 2, 0.08);
    add(g, this.paints.flat(map));
    const cloth = g.attributes.position as T.BufferAttribute;
    const plate = add(new T.BoxGeometry(1, 1, 0.06).translate(0, 0.5, 0), Array(6).fill(this.paints.toon(B.plate)));
    plate.position.set(0, PLATE, 0.05);
    o.visible = false;
    this.scene.add(o);
    return { o, cloth, rest: Float32Array.from(cloth.array), plate };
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

  draw(list: readonly LeaderStand[], t: number): void {
    for (const b of this.made.values()) b.o.visible = false;
    for (const l of list) {
      const b = this.made.get(l.person);
      if (!b) throw new Error(`the banner of ${l.person} is not loaded`);
      const p = this.words(l.name, l.number);
      const k = Banners.plateScale(l);
      (b.plate.material as T.Material[])[4] = p.mat;
      b.plate.scale.set(p.wide * k, p.tall * k, 1);
      // The cloth hangs from its bar and moves more towards its lower edge.
      const wind = B.wind.still + (B.wind.march - B.wind.still) * l.go;
      const [a, r] = [b.cloth.array as Float32Array, b.rest];
      for (let i = 0; i < a.length; i += 3) {
        const [x, y] = [r[i]!, r[i + 1]!];
        const d = Math.max(0, BAR + 0.02 - y);
        a[i] = x + 0.06 * d * wind * Math.sin(3.1 * t);
        a[i + 1] = y + 0.05 * d * wind * Math.sin(7 * x - 5 * t);
        a[i + 2] = r[i + 2]! + d * (0.09 + 0.1 * wind * Math.sin(6 * x + 2 * y - 5.5 * t));
      }
      b.cloth.needsUpdate = true;
      b.o.visible = true;
      b.o.position.set(l.x, l.z, -l.y);
      // It is set up out of the ground and taken down into it: a thing on the land does not fade.
      const s = l.side * l.alpha;
      b.o.scale.set(s, s * UP, s);
      b.o.rotation.set(-LEAN, 0, B.sway * l.go * Math.sin(5.5 * t));
    }
  }
}
