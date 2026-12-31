/** Draws one page of the war book on the graphics card: what lies on it (relief.ts) and the map behind its windows (shader.ts). */
import * as T from "three";
import { CARDS } from "../../scene/settings.ts";
import { PAGE_SIZE, Relief } from "./relief.ts";
import { type Way, WAYS } from "./index.ts";
import { PAGE, PASSAGE, VERTEX } from "./shader.ts";

/** A window in the page at one second, in units of the layout. */
export interface Window {
  /** Its middle and half its size. */
  box: readonly [number, number, number, number];
  /** Where the picture lies behind it: its middle and its width, and its height where that is not 9 to 16. */
  map: readonly [number, number, number, number?];
  /** Another picture than the map: which of those given to `draw`. */
  shows?: number;
  /** Drawn in ink, this strongly; 0 is the map in its colours. */
  ink?: number;
  /** How far the colours have run into the ink, 0 to 1, from the window's middle on. */
  colour?: number;
  /** How far it is torn open or its drawing done, 0 to 1. */
  open?: number;
  /** By how much it is larger than its box: the page closes in. */
  wider?: number;
}
/** One way from picture to picture: how far it is, 0 to 1, and where a fire began. */
export interface Passage {
  way: Way;
  k: number;
  at: readonly [number, number];
}
export interface PageLook {
  black: boolean;
  /** Where the candle stands, and which piece of skin this is. */
  lamp: readonly [number, number];
  seed: number;
  lay(r: Relief): void;
}
export type Picture = HTMLCanvasElement | HTMLImageElement;

const plain = (source: Picture, mip = false): T.Texture => {
  const q = new T.Texture(source);
  q.colorSpace = T.NoColorSpace;
  q.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter;
  q.generateMipmaps = mip;
  q.needsUpdate = true;
  return q;
};
const size = { value: new T.Vector2(...PAGE_SIZE) };

/** Draws passages, and with a look its page. */
export class Page {
  private readonly r = new T.WebGLRenderer({ preserveDrawingBuffer: true });
  private readonly scene = new T.Scene();
  private readonly eye = new T.Camera();
  private readonly quad: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>;
  private readonly page: T.ShaderMaterial | null;
  private readonly passage: T.ShaderMaterial;
  private readonly held: T.WebGLRenderTarget;
  /** The other pictures its windows show. */
  private readonly pictures: T.Texture[];

  constructor(look: PageLook | null, W: number, H: number, pictures: readonly Picture[] = []) {
    this.r.setSize(W, H, false);
    this.r.outputColorSpace = T.LinearSRGBColorSpace;
    this.pictures = pictures.map((p) => plain(p, true));
    this.page = look && this.made(look, Math.max(1.5, W / PAGE_SIZE[0]));
    const passage = (this.passage = new T.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: PASSAGE, uniforms: { a: { value: null }, b: { value: null }, size, heart: { value: new T.Vector2() }, k: { value: 0 }, t: { value: 0 }, kind: { value: 0 }, black: { value: look?.black ? 1 : 0 } } }));
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), passage);
    this.scene.add(this.quad);
    this.held = new T.WebGLRenderTarget(W, H, { depthBuffer: false });
  }
  private made(look: PageLook, z: number): T.ShaderMaterial {
    const relief = new Relief(look.black, z);
    look.lay(relief);
    // The height is softened, so that edges are round and catch the light.
    const soft = Object.assign(document.createElement("canvas"), { width: relief.sheets[1]!.width, height: relief.sheets[1]!.height });
    const x = soft.getContext("2d")!;
    x.filter = `blur(${1.5 * z}px)`;
    x.drawImage(relief.sheets[1]!, 0, 0);
    const paint = plain(relief.sheets[0]!);
    paint.premultiplyAlpha = true;
    const [two4, two2] = [() => [new T.Vector4(), new T.Vector4()], () => [new T.Vector2(), new T.Vector2()]];
    return new T.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: PAGE, uniforms: { size, seed: { value: new T.Vector2(look.seed * 733.1, look.seed * 391.7) }, lamp: { value: new T.Vector2(...look.lamp) }, map: { value: [null, null] }, paint: { value: paint }, relief: { value: plain(soft) }, arrival: { value: plain(relief.sheets[2]!) }, t: { value: 0 }, black: { value: look.black ? 1 : 0 }, pixel: { value: 1 / 1.5 }, laurel: { value: CARDS?.motif === "laurel" ? 1 : 0 }, box: { value: two4() }, lie: { value: two4() }, how: { value: two4() }, from: { value: two2() } } });
  }

  /** The page at second t, with `map` (a picture as large as the film) behind it, on its way from the map (`leaves` false) or to it. */
  draw(ctx: CanvasRenderingContext2D, map: HTMLCanvasElement, windows: readonly Window[], t: number, passage?: Passage & { leaves: boolean }): void {
    const u = this.page!.uniforms, land = plain(map, true), [, H] = PAGE_SIZE;
    u.t!.value = t;
    for (const i of [0, 1]) {
      const w = windows[i];
      u.map!.value[i] = w?.shows === undefined ? land : this.pictures[w.shows]!;
      if (!w) { u.box!.value[i].set(0, 0, 0, 0); continue; }
      const [mx, my, mw, mh = (mw * H) / PAGE_SIZE[0]] = w.map;
      u.box!.value[i].set(...w.box);
      u.lie!.value[i].set(mx - mw / 2, my - mh / 2, mw, mh);
      u.how!.value[i].set(w.ink ?? 0, w.open ?? 1, w.colour ?? 0, w.wider ?? 0);
      u.from!.value[i].set(w.box[0], w.box[1]);
    }
    this.render(this.page!, passage ? this.held : null);
    if (passage) this.pass(passage.leaves ? this.held.texture : land, passage.leaves ? land : this.held.texture, passage, t);
    ctx.drawImage(this.r.domElement, 0, 0);
    land.dispose();
  }
  /** Straight from one picture to another. */
  turn(ctx: CanvasRenderingContext2D, before: HTMLCanvasElement, now: HTMLCanvasElement, passage: Passage, t: number): void {
    const [a, b] = [plain(before, true), plain(now, true)];
    this.pass(a, b, passage, t);
    ctx.drawImage(this.r.domElement, 0, 0);
    a.dispose();
    b.dispose();
  }
  private pass(a: T.Texture, b: T.Texture, { way, k, at }: Passage, t: number): void {
    const u = this.passage.uniforms;
    [u.a!.value, u.b!.value, u.k!.value, u.t!.value, u.kind!.value] = [a, b, k, t, WAYS.indexOf(way)];
    u.heart!.value.set(...at);
    this.render(this.passage, null);
  }
  private render(m: T.ShaderMaterial, to: T.WebGLRenderTarget | null): void {
    this.quad.material = m;
    this.r.setRenderTarget(to);
    this.r.render(this.scene, this.eye);
  }
  /** Gives the graphics card its memory back: a browser holds only a few of these. */
  drop(): void {
    this.held.dispose();
    this.r.dispose();
    this.r.forceContextLoss();
  }
}
