/** Draws one page of the war book on the graphics card: what lies on it (relief.ts) and the map behind its windows (shader.ts). */
import * as T from "three";
import { PAGE_SIZE, Relief } from "./relief.ts";
import { BURN, PAGE, VERTEX } from "./shader.ts";

/** A window in the page at one second, in units of the layout. */
export interface Window {
  /** Its middle and half its size. */
  box: readonly [number, number, number, number];
  /** Where the map lies behind it: its middle and its width. */
  map: readonly [number, number, number];
  /** Drawn in ink, this strongly; 0 is the map in its colours. */
  ink?: number;
  /** How far the colours have run into the ink, 0 to 1, from the window's middle on. */
  colour?: number;
  /** How far it is torn open or its drawing done, 0 to 1. */
  open?: number;
  /** By how much it is larger than its box: the page closes in. */
  wider?: number;
}
/** One second of a page. `burn` is how far the fire has come, 0 to 1, and where it began. */
export interface PageNow {
  windows: Window[];
  burn?: { k: number; at: readonly [number, number] };
}
export interface PageLook {
  black: boolean;
  /** Where the candle stands, and which piece of skin this is. */
  lamp: readonly [number, number];
  seed: number;
  lay(r: Relief): void;
}

const plain = (source: TexImageSource, mip = false): T.Texture => {
  const q = new T.Texture(source as HTMLCanvasElement);
  q.colorSpace = T.NoColorSpace;
  q.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter;
  q.generateMipmaps = mip;
  q.needsUpdate = true;
  return q;
};

export class Page {
  private readonly r = new T.WebGLRenderer({ preserveDrawingBuffer: true });
  private readonly scene = new T.Scene();
  private readonly eye = new T.Camera();
  private readonly quad: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>;
  private readonly page: T.ShaderMaterial;
  private readonly fire: T.ShaderMaterial;
  private readonly held: T.WebGLRenderTarget;

  constructor(look: PageLook, W: number, H: number) {
    this.r.setSize(W, H, false);
    this.r.outputColorSpace = T.LinearSRGBColorSpace;
    const z = Math.max(1.5, W / PAGE_SIZE[0]);
    const relief = new Relief(look.black, z);
    look.lay(relief);
    // The height is softened, so that edges are round and catch the light.
    const soft = Object.assign(document.createElement("canvas"), { width: relief.sheets[1]!.width, height: relief.sheets[1]!.height });
    const x = soft.getContext("2d")!;
    x.filter = `blur(${1.5 * z}px)`;
    x.drawImage(relief.sheets[1]!, 0, 0);
    const paint = plain(relief.sheets[0]!);
    paint.premultiplyAlpha = true;
    const [size, two4, two2] = [new T.Vector2(...PAGE_SIZE), () => [new T.Vector4(), new T.Vector4()], () => [new T.Vector2(), new T.Vector2()]];
    this.page = new T.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: PAGE, uniforms: { size: { value: size }, seed: { value: new T.Vector2(look.seed * 733.1, look.seed * 391.7) }, lamp: { value: new T.Vector2(...look.lamp) }, map: { value: null }, paint: { value: paint }, relief: { value: plain(soft) }, arrival: { value: plain(relief.sheets[2]!) }, t: { value: 0 }, black: { value: look.black ? 1 : 0 }, pixel: { value: 1 / 1.5 }, box: { value: two4() }, lie: { value: two4() }, how: { value: two4() }, from: { value: two2() } } });
    this.fire = new T.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: BURN, uniforms: { page: { value: null }, map: { value: null }, size: { value: size }, heart: { value: new T.Vector2() }, k: { value: 0 }, t: { value: 0 } } });
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.page);
    this.scene.add(this.quad);
    this.held = new T.WebGLRenderTarget(W, H, { depthBuffer: false });
  }

  /** The page at second t, with `map` (a picture as large as the film) behind it. */
  draw(ctx: CanvasRenderingContext2D, map: HTMLCanvasElement, now: PageNow, t: number): void {
    const u = this.page.uniforms, land = plain(map, true), [, H] = PAGE_SIZE;
    u.map!.value = land;
    u.t!.value = t;
    for (const i of [0, 1]) {
      const w = now.windows[i];
      if (!w) { u.box!.value[i].set(0, 0, 0, 0); continue; }
      const [mx, my, mw] = w.map, mh = (mw * H) / PAGE_SIZE[0];
      u.box!.value[i].set(...w.box);
      u.lie!.value[i].set(mx - mw / 2, my - mh / 2, mw, mh);
      u.how!.value[i].set(w.ink ?? 0, w.open ?? 1, w.colour ?? 0, w.wider ?? 0);
      u.from!.value[i].set(w.box[0], w.box[1]);
    }
    const burning = now.burn && now.burn.k > 0 ? now.burn : null;
    this.render(this.page, burning ? this.held : null);
    if (burning) {
      const f = this.fire.uniforms;
      f.page!.value = this.held.texture;
      f.map!.value = land;
      f.heart!.value.set(...burning.at);
      f.k!.value = burning.k;
      f.t!.value = t;
      this.render(this.fire, null);
    }
    ctx.drawImage(this.r.domElement, 0, 0);
    land.dispose();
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
