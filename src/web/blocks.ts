/**
 * The block style drawn by WebGL2 through three.js (#435): what the drawing plan (src/scene/blocks.ts) lists for a second,
 * the camera, and the order in which one picture comes together. Colours, light and sizes come from data/block-style.json.
 * A picture follows from the plan, the size and the stage alone: no clock, no random numbers.
 *
 * Here stand the troops: blocks, boats, portraits, banners. Everything else has a file of its own: the land and the water
 * (block-land.ts), the woods (block-woods.ts), camps, fire, smoke and dust (block-effects.ts), the light (block-light.ts),
 * hollows, ink and grade (block-finish.ts), and what all of them draw with (block-material.ts).
 *
 * three.js draws in the order in which materials were made. So the order in the constructor is part of the picture.
 */
import * as T from "three";
import style from "../../data/block-style.json" with { type: "json" };
import { type BlockGround, type Footing, footing, held, TILT } from "../scene/block-ground.ts";
import type { Block, Plan, Portrait, Prop } from "../scene/blocks.ts";
import { brightAt, type Country } from "../scene/country.ts";
import { Banners } from "../kits/banner/draw.ts";
import { raisedOn } from "../kits/rampart/ground.ts";
import type { CityStand, Realms } from "../scene/block-map.ts";
import type { CityModels } from "../kits/cities/draw.ts";
import type { Troops, View } from "../scene/model.ts";
import { TroopFigures } from "./troops.ts";
import { Effects } from "./block-effects.ts";
import { Finish, fineness } from "./block-finish.ts";
import { Land } from "./block-land.ts";
import { type Hour, Light } from "./block-light.ts";
import { F, fades, many, noiseSheet, shade, two } from "./block-material.ts";
import { Pages, type PageShown } from "./block-page.ts";
import { setWeather } from "./block-weather.ts";
import { Woods } from "./block-woods.ts";
import { Pieces } from "./block-pieces.ts";
import { boatShape, markAt, markSheet, PLAIN, raftShape, shipShape, sideColour, tuskShape } from "./block-shapes.ts";

/** A block's top: its sign as far as it carries one, and one edge that is smoothed and equally wide everywhere (own: sign, gold rim). */
const TOP_FS = `vec3 mk=vec3(0.);if(top>.5){vec3 plain=texture2D(at,vec2((${F(PLAIN[0])}+cell.x)/${F(PLAIN[1])},tuv.y)).rgb;mk=mix(plain,texture2D(at,tuv).rgb,own.x);
vec2 one=max(fwidth(cell),vec2(1e-5)),d=min(cell,1.-cell)/one;float e=1.-smoothstep(ew-.8,ew+.8,min(d.x,d.y));e*=ew>0.?smoothstep(4.,9.,min(1./one.x,1./one.y)/ew):0.;
mk=mix(mk,mix(plain*${F(style.blocks.edge.tone)},rim,own.y),e*.85)*lit;diffuseColor.rgb=mk;}`;

/** From the side: how much higher a metre farther off stands, and the sky behind the hills. */
const LEAN = 0.16;
const SIDE_SKY = [0.045, 0.05, 0.075] as const;

const MAX_BLOCKS = 6000;
/** Points along one side of the shadows' sheet: the low sun draws every man's shadow long, so its edges must hold. */
const SHADOW = 6144;

/** What draws WebGL here, as the browser names it: the graphics card, or a program on the processor. */
function drawerOf(gl: WebGL2RenderingContext): string {
  const e = gl.getExtension("WEBGL_debug_renderer_info");
  return String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
}

/** True when the browser draws WebGL with the processor: slow, and said on the page. */
export function drawsOnProcessor(gl: WebGL2RenderingContext): boolean {
  return /swiftshader|llvmpipe|software|basic render/i.test(drawerOf(gl));
}

export class BlockRenderer {
  readonly canvas: HTMLCanvasElement;
  readonly on: Footing;
  /** Whether the graphics card draws. */
  readonly card: boolean;
  private readonly g: BlockGround;
  private readonly R: T.WebGLRenderer;
  private readonly scene = new T.Scene();
  private readonly land: Land;
  private readonly woods: Woods;
  private readonly effects: Effects;
  private readonly light: Light;
  private readonly finish: Finish;
  private readonly props: Record<Prop["kind"], T.InstancedMesh>;
  private readonly blocks: T.InstancedMesh;
  private readonly marks: T.InstancedBufferAttribute;
  /** How far each block has fallen: its top darkens with its sides. */
  private readonly fallen: T.InstancedBufferAttribute;
  /** How much of its sign each block carries, and whether its edge is gold. */
  private readonly own: T.InstancedBufferAttribute;
  /** How wide a block's edge is, in pixels of the finer picture. */
  private readonly edge = { value: 1 };
  /** Each main character's two pictures, loaded before the first picture that shows them. */
  private readonly faces = new Map<string, Promise<T.Texture>>();
  private readonly plates = new Map<string, T.Group>();
  /** Who leads an army on the campaign map; the page writes names round them. */
  readonly banners: Banners;
  private readonly cities: CityModels | null = null;
  private readonly pages = new Pages();
  private readonly cam = new T.OrthographicCamera(-1, 1, 1, -1, 10, 1);
  readonly drawer: string;
  private readonly level = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  /** Finishes the view from the side, in a size of its own; made when a scene first cuts the land open. */
  private sideFinish: Finish | null = null;
  private hour: Hour | null = null;
  private size = [1, 1];
  private trial = false;
  private readonly noise: T.Texture;
  /** The marks and tops of all blocks; the second is made when a scene on trial first asks (src/scene/troop-views.ts). */
  private readonly sheet: { value: T.Texture };
  private readonly sheets: [T.Texture, T.Texture | null];

  constructor(g: BlockGround) {
    this.g = g;
    this.on = footing(g);
    this.canvas = document.createElement("canvas");
    this.R = new T.WebGLRenderer({ canvas: this.canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    const gl = this.R.getContext() as WebGL2RenderingContext;
    this.card = !drawsOnProcessor(gl);
    this.drawer = drawerOf(gl);
    this.banners = new Banners(this.scene, (map?: T.Texture) => two(new T.MeshBasicMaterial({ ...(map ? { map } : {}), vertexColors: true, side: T.DoubleSide, alphaTest: 0.5 }), undefined, true, true));
    this.R.shadowMap.enabled = true;
    this.R.shadowMap.type = T.PCFShadowMap;
    this.R.shadowMap.autoUpdate = false;
    this.R.toneMapping = T.NoToneMapping;
    this.R.outputColorSpace = T.LinearSRGBColorSpace;
    this.scene.background = new T.Color(0x05060a);

    const nz = (this.noise = noiseSheet());
    this.land = new Land(this.scene, g, this.on, nz);
    this.light = new Light(this.scene, this.land.fill, nz, !!g.map);

    const wood = two(new T.MeshToonMaterial({ vertexColors: true, gradientMap: shade }), fades, true, true);
    this.woods = new Woods(this.scene, g, this.on, nz);
    this.props = { canoe: many(this.scene, boatShape(), wood, 400, true), raft: many(this.scene, raftShape(), wood, 200, true), ship: many(this.scene, shipShape(), wood, 100, true), tusk: many(this.scene, tuskShape(), wood, 400, true) };
    this.effects = new Effects(this.scene, this.on, nz);
    if (g.map) this.cities = this.land.cities();

    // One cube for every block; its top shows its part of the mark sheet, its sides the side's dark colour.
    const cube = new T.BoxGeometry(1, 1, 1);
    const uv = cube.attributes.uv;
    for (let i = 0; i < 24; i++) i >= 8 && i < 12 ? uv.setXY(i, uv.getX(i), 1 - uv.getY(i)) : uv.setXY(i, -1, -1);
    this.marks = new T.InstancedBufferAttribute(new Float32Array(MAX_BLOCKS * 4), 4);
    cube.setAttribute("rect", this.marks);
    this.fallen = new T.InstancedBufferAttribute(new Float32Array(MAX_BLOCKS), 1);
    cube.setAttribute("low", this.fallen);
    this.own = new T.InstancedBufferAttribute(new Float32Array(MAX_BLOCKS * 2), 2);
    cube.setAttribute("carries", this.own);
    const sheet = markSheet(!!g.map);
    this.sheets = [sheet, null];
    this.sheet = { value: sheet };
    const mat = two(new T.MeshToonMaterial({ gradientMap: shade, color: 0xffffff }), (q) => {
      Object.assign(q.uniforms, { at: this.sheet, ew: this.edge, rim: { value: new T.Color(style.pieces["block.commander"].guard_rim) } });
      q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 rect;attribute float low;attribute vec2 carries;varying vec2 tuv,cell,own;varying float top;varying float lit;").replace("#include <begin_vertex>", "#include <begin_vertex>\ntop=step(0.,uv.x);tuv=rect.xy+uv*rect.zw;lit=1.-.68*low;cell=uv;own=carries;");
      q.fragmentShader = q.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform sampler2D at;uniform float ew;uniform vec3 rim;varying vec2 tuv,cell,own;varying float top;varying float lit;")
        .replace("#include <map_fragment>", TOP_FS)
        .replace("#include <color_fragment>", "if(top<.5){\n#include <color_fragment>\n}")
        .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance+=mk*.16;");
      fades(q);
    }, !!g.map, true);
    this.blocks = many(this.scene, cube, mat, MAX_BLOCKS, true);
    this.blocks.setColorAt(0, new T.Color());

    this.finish = new Finish(nz);
  }

  /** Blocks as cut pieces, made when a close picture first shows troops as blocks. */
  private pieces: Pieces | null = null;
  /** The figures of each look, made when a picture first asks for them. */
  private readonly figures = new Map<Troops, TroopFigures>();
  /** Draws the troops in the plan's look and gives back what stays a block. */
  private troops(p: Plan): Block[] {
    if (p.troops !== "blocks" && !this.figures.has(p.troops)) {
      this.figures.set(p.troops, new TroopFigures(p.troops, (g, n) => many(this.scene, g, two(new T.MeshToonMaterial({ vertexColors: true, gradientMap: shade, side: T.DoubleSide }), fades, false), n, true)));
    }
    let rest = p.blocks;
    for (const [look, f] of this.figures) {
      if (look === p.troops) rest = f.draw(p.blocks, p.raised ? raisedOn(this.on, p.raised.list, p.raised.u) : this.on, p.t, p.camps.bare, p.camps.busy);
      else f.clear();
    }
    return rest;
  }

  /** Trees keep clear of these places (src/scene/blocks.ts `clearings`). */
  plant(clear: readonly (readonly [number, number])[]): void {
    this.woods.plant(clear);
    // The ground under the woods is worked out again: it is bare where the troops of this scene pass.
    if (this.landShown) this.landShown = "other troops";
  }
  /** The land of a closer campaign view as a scene asks for it, or null: the land as ever. */
  country(c: Country | null): void {
    const key = c?.key ?? "";
    if (key === this.landShown) return;
    this.landShown = key;
    this.woods.country(c, this.land.country(c, (x, y) => this.woods.passed(x, y)));
  }
  private landShown = "";
  /** The realms the ground is coloured by, and how strongly. */
  realms(r: Realms | null, alpha = 1): void {
    this.land.realms(r, alpha);
  }
  /** The land the small towns stand on. */
  townGround(list: Parameters<Land["townGround"]>[0]): void {
    this.land.townGround(list);
  }

  // ---------- the camera
  /** Points the camera at a view for a picture of w × h; `px` and `ground` answer for the last one. */
  aim(view: View, w: number, h: number): void {
    const v = held(this.g, view, w, h);
    const wide = v.mpu * 720 * Math.max(1, w / h);
    const tall = (wide * h) / w;
    const back = (this.g.map ? 60000 : 12000) + tall;
    const y0 = this.land.floor(v.x, v.y);
    Object.assign(this.cam, { left: -wide / 2, right: wide / 2, top: tall / 2, bottom: -tall / 2, near: 100, far: 2 * back });
    this.cam.position.set(v.x, y0 + Math.sin(TILT) * back, -v.y + Math.cos(TILT) * back);
    this.cam.lookAt(v.x, y0, -v.y);
    this.cam.updateProjectionMatrix();
    this.cam.updateMatrixWorld();
    this.size = [w, h];
  }
  /** Picture pixels of a place in stage metres, on the ground or at a height. */
  px(x: number, y: number, z = this.on.height(x, y)): [number, number] {
    const p = new T.Vector3(x, z, -y).project(this.cam);
    return [((p.x + 1) / 2) * this.size[0]!, ((1 - p.y) / 2) * this.size[1]!];
  }
  /** The place on the ground a pixel shows: down the line of sight until the land is met. */
  ground(px: number, py: number): [number, number] {
    const p = new T.Vector3((px / this.size[0]!) * 2 - 1, 1 - (py / this.size[1]!) * 2, -1).unproject(this.cam);
    const [dy, dz] = [-Math.sin(TILT), -Math.cos(TILT)];
    let s = 0;
    for (let k = 0; k < 60; k++) s += (p.y + dy * s - this.on.height(p.x, -(p.z + dz * s))) * 0.8;
    return [p.x, -(p.z + dz * s)];
  }

  // ---------- the main characters
  /** Loads the portraits a scene shows, both cuts; `draw` refuses a person it has no picture of. */
  async load(people: readonly string[]): Promise<void> {
    const p = style.portraits.plate;
    await Promise.all(people.flatMap((who) => ["near", "far"].map((cut) => [who, cut] as const)).map(async ([who, cut]) => {
      const key = `${who} ${cut}`;
      let face = this.faces.get(key);
      if (!face) {
        this.faces.set(key, (face = new T.TextureLoader().loadAsync(`/portraits/${who}-${cut}.jpg`).catch(() => {
          this.faces.delete(key);
          throw new Error(`the portrait data/portraits/${who}-${cut}.jpg does not load`);
        })));
      }
      const map = await face;
      if (this.plates.has(key)) return;
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 8;
      const toon = (color: string) => two(new T.MeshToonMaterial({ color, gradientMap: shade }), undefined, true, true);
      const gold = toon(p.gold);
      // One unit wide. The plate leans back round its lower edge, so that the slanted camera looks at it nearly straight.
      const plate = new T.Mesh(new T.BoxGeometry(1, 1, p.thick).translate(0, 0.5, 0), [gold, gold, gold, gold, two(new T.MeshBasicMaterial({ map }), undefined, true, true), gold]);
      plate.position.set(0, p.lift, p.forward);
      plate.rotation.x = (-p.tilt_degrees * Math.PI) / 180;
      const [w, h, d] = p.foot as [number, number, number];
      const foot = new T.Mesh(new T.BoxGeometry(w, h, d).translate(0, h / 2, 0), toon(p.foot_colour));
      const g = new T.Group();
      for (const o of [plate, foot]) o.castShadow = true, (o.frustumCulled = false), g.add(o);
      g.visible = false;
      this.scene.add(g);
      this.plates.set(key, g);
    }));
  }
  private showPortraits(list: Portrait[]): void {
    for (const o of this.plates.values()) o.visible = false;
    for (const q of list) {
      const o = this.plates.get(`${q.person} ${q.cut}`);
      if (!o) throw new Error(`the portrait of ${q.person} is not loaded`);
      o.visible = true;
      o.position.set(q.x, q.z, -q.y);
      o.scale.setScalar(q.side);
    }
  }

  // ---------- a picture
  /** Gives the graphics memory back; nothing can be drawn afterwards. */
  close(): void {
    this.finish.close();
    this.sideFinish?.close();
    this.pages.close();
    this.R.dispose();
    this.R.forceContextLoss();
  }
  /** Draws the plan into this.canvas, w × h pixels. `ss`: how many times finer it is drawn before it is made smaller. */
  draw(p: Plan, w: number, h: number, o: { ss?: number; shadow?: number; cities?: CityStand[]; clear?: [number, number, number][]; page?: { plan: Plan; shown: PageShown } | null } = {}): void {
    const [ss, sub] = fineness(p.trial ? "men" : p.troops, o.ss ?? 1.5, h);
    const rt = this.finish.open(w, h, ss);
    this.aim(p.view, w, h);
    const { x, y, mpu } = held(this.g, p.view, w, h);
    const { cam } = this;
    const [wide, tall] = [cam.right - cam.left, cam.top - cam.bottom];
    const y0 = this.land.floor(x, y);

    const towards = this.land.countryNow(p.country, mpu);
    this.light.towards = this.g.map ? 0 : towards;
    this.light.campaign = this.landShown ? brightAt(mpu, !!this.g.map) : null;
    const hour = (this.hour = this.light.set(p.light, p.air));
    const { dir } = hour;
    this.land.look(p.t, mpu, p.air.rain, hour.night);
    this.light.air(cam, rt.width, rt.height, wide, p.t, p.air, hour.night);

    // Raised land leans in from below the picture, and shadows fall in from outside it.
    const reach = tall / 2 / Math.sin(TILT);
    const box = [x - wide / 2 - 300, y - reach - 500 - 0.1 * tall, x + wide / 2 + 300, y + reach + 300];
    if (!this.g.map) {
      const up = this.land.above(box, y0);
      const d = up / Math.max(0.2, dir.y);
      box[0] = Math.min(box[0]!, x - wide / 2 + Math.min(0, d * dir.x));
      box[1] = Math.min(box[1]!, y - reach - Math.max(up / Math.tan(TILT), d * dir.z));
    }
    this.land.show(box, mpu);
    if (this.g.map) this.woods.showMap(p, o.cities ?? [], o.clear ?? [], box, wide);
    else this.woods.show(box, mpu, p.country ? [...p.country.camps.map((c) => [c.x, c.y, 1.12 * c.r] as const), ...p.country.villages.map((c) => [c.x, c.y, 0.95 * c.r] as const)] : []);
    this.cities?.draw(o.cities ?? [], dir, p.light.night, box);

    this.light.shadows(dir, [x, y, y0], wide, reach, o.shadow ?? SHADOW, !!this.g.map);
    this.R.shadowMap.needsUpdate = true;

    this.edge.value = this.g.map ? 0 : (style.blocks.edge.width * rt.height) / 1080;
    this.trial = !!p.trial;
    this.sheet.value = p.trial ? (this.sheets[1] ??= markSheet(!!this.g.map, true)) : this.sheets[0];
    this.place(this.troops(p), p.props, (p.troops === "blocks" || !!p.trial) && !this.g.map);
    this.effects.dust(p.dust);
    this.effects.foam(p.flat.foam ?? [], hour);
    this.land.trodden(p.trodden);
    this.effects.draw(p.camps, hour, this.light.fires(p.camps.glows, p.t, hour.night));
    this.land.soil(p.camps.soil);
    this.showPortraits(p.portraits);
    this.banners.draw(p.leaders, p.t, p.air.wind, hour.night);
    this.R.setSize(w, h, false);
    this.R.setRenderTarget(rt);
    this.R.render(this.scene, cam);
    const low = p.air.mist > 0 ? this.land.lowest(box) : 0;
    setWeather(this.finish.post.uniforms, p.air, hour.haze, cam, { x, y, mpu, low, deep: this.g.map ? 9000 : 90 }, p.t, !!this.g.map);
    if (o.page) this.drawAlone(o.page.plan, hour, rt.width, rt.height);
    this.pages.set(this.finish.post.uniforms, o.page?.shown ?? null, hour.night, h, ss);
    this.finish.draw(this.R, cam, w, h, sub, hour);
  }

  /**
   * The picture `draw` drew last, seen from the side (block-cut.ts): a strip of w × `tall` pixels at the lower edge of this.canvas,
   * `mpp` metres a pixel, `low` the height at its lower edge. All south of the line `y` is left out. The camera looks north and
   * level, and what lies farther stands a little higher, so that men in many ranks can be told apart while the heights at the
   * line itself stay true.
   */
  side(p: Plan, s: { x: number; y: number; mpp: number; low: number }, w: number, tall: number, h: number, o: { ss?: number } = {}): void {
    const { level: cam } = this;
    const [ss, sub] = fineness(p.trial ? "men" : p.troops, o.ss ?? 1.5, h);
    const finish = (this.sideFinish ??= new Finish(this.noise));
    const rt = finish.open(w, tall, ss);
    const [wide, up] = [w * s.mpp, tall * s.mpp];
    Object.assign(cam, { left: -wide / 2, right: wide / 2, top: up, bottom: 0, near: 0, far: 16000 });
    cam.position.set(s.x, s.low, -s.y);
    cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[9] = -LEAN * cam.projectionMatrix.elements[5]!;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.updateMatrixWorld();
    const { scene } = this;
    const sky = scene.background;
    scene.background = new T.Color(...SIDE_SKY).multiplyScalar(1 - 0.6 * this.hour!.night);
    this.light.air(cam, rt.width, rt.height, wide, p.t, p.air, this.hour!.night);
    this.R.setRenderTarget(rt);
    this.R.render(scene, cam);
    scene.background = sky;
    setWeather(finish.post.uniforms, p.air, this.hour!.haze, cam, { x: s.x, y: s.y, mpu: p.view.mpu, low: s.low, deep: 90 }, p.t, false);
    // Drops leave no rings on what is seen from the side.
    finish.post.uniforms.wx!.value.w = 1;
    this.R.setRenderTarget(null);
    this.R.setViewport(0, 0, w, tall);
    finish.draw(this.R, cam, w, tall, sub, this.hour!);
    this.R.setViewport(0, 0, w, h);
  }

  /** Who is on a page, alone and seen by the same camera, into a picture of its own. */
  private drawAlone(p: Plan, hour: Hour, w: number, h: number): void {
    this.place(this.troops(p), p.props, (p.troops === "blocks" || !!p.trial) && !this.g.map);
    this.effects.draw(p.camps, hour, []);
    this.showPortraits(p.portraits);
    const keep = new Set<T.Object3D>([this.blocks, ...(this.pieces?.things ?? []), ...Object.values(this.props), ...[...this.figures.values()].flatMap((f) => f.meshes), ...this.effects.things, ...this.plates.values()]);
    this.pages.draw(this.R, this.scene, this.cam, keep, w, h);
  }

  private place(list: Block[], props: Prop[], cut: boolean): void {
    const [M, P, S, Y, X, Z, up] = [new T.Matrix4(), new T.Vector3(), new T.Vector3(), new T.Vector3(0, 1, 0), new T.Vector3(1, 0, 0), new T.Vector3(0, 0, 1), new T.Vector3()];
    const [qa, qb, col] = [new T.Quaternion(), new T.Quaternion(), new T.Color()];
    const turn = (o: Block | Prop) => {
      if (o.up) qa.setFromUnitVectors(Y, up.set(...o.up));
      else qa.identity();
      qa.multiply(qb.setFromAxisAngle(Y, -o.h));
      if (o.pitch) qa.multiply(qb.setFromAxisAngle(Z, o.pitch));
      if (o.roll) qa.multiply(qb.setFromAxisAngle(X, o.roll));
      return qa;
    };
    const n: Record<string, number> = { canoe: 0, raft: 0, ship: 0, tusk: 0 };
    const seen = (o: T.InstancedMesh, i: number, q: Block | Prop) => ((o.geometry.attributes.there!.array as Float32Array)[i] = (q.there ?? 1) * ("act" in q ? (q.act?.shown ?? 1) : 1));
    for (const q of props) {
      seen(this.props[q.kind], n[q.kind]!, q);
      this.props[q.kind].setMatrixAt(n[q.kind]!++, M.compose(P.set(q.x, q.z, -q.y), turn(q), S.setScalar(q.s)));
    }
    for (const [k, o] of Object.entries(this.props)) {
      o.count = n[k]!;
      o.instanceMatrix.needsUpdate = o.geometry.attributes.there!.needsUpdate = true;
    }
    if (cut) (this.pieces ??= new Pieces(this.scene, this.noise)).draw(list, turn);
    else this.pieces?.draw([], turn);
    if (cut) list = [];
    const shown = Math.min(list.length, MAX_BLOCKS);
    for (let i = 0; i < shown; i++) {
      const q = list[i]!;
      seen(this.blocks, i, q);
      this.blocks.setMatrixAt(i, M.compose(P.set(q.x, q.z, -q.y), turn(q), S.set(q.L, q.H, q.W)));
      this.blocks.setColorAt(i, q.guard ? col.set(style.pieces["block.commander"].guard_rim) : col.set(sideColour(q.side, this.trial)).multiplyScalar(1.5 * (1 - 0.45 * (q.fallen ?? 0))));
      this.marks.array.set(markAt(q.side, q.mark, q.part), i * 4);
      this.fallen.array[i] = q.fallen ?? 0;
      this.own.array.set([q.front ?? 1, q.guard ? 1 : 0], i * 2);
    }
    this.blocks.count = shown;
    this.blocks.instanceMatrix.needsUpdate = true;
    this.blocks.instanceColor!.needsUpdate = true;
    this.blocks.geometry.attributes.there!.needsUpdate = this.marks.needsUpdate = this.fallen.needsUpdate = this.own.needsUpdate = true;
  }
}
