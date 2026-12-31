/**
 * A scene's picture in the block style (#435): the ground and what stands on it from WebGL (blocks.ts), and over it, flat,
 * what is ink and not a thing: wakes, rings on the water, lead lines, strikes, arrows, highlights, words.
 * Stills, the pages and the film call it the same way, through drawFrame (frame.ts).
 */
import { Color } from "three";
import style from "../../data/block-style.json" with { type: "json" };
import { type BlockGround, held, TILT } from "../scene/block-ground.ts";
import { cityScene } from "../kits/cities/index.ts";
import { cameraAt, clearings, H, sideOf, signsOnMen, type Plan, planAt, sizeAt } from "../scene/blocks.ts";
import { between, borderBlocks, citiesOf, citySides, type CityStand, cityStates, foundedLooks, landUnder, MAP, type Realms, type RealmsInput, realmsOf, stateOf, type Then, thenKey, townParts, townsBetween, townsOf, type TownStand } from "../scene/block-map.ts";
import type { Projection } from "../geo/projection.ts";
import type { Stage } from "./ground.ts";
import { type LeaderStand, leaderWide } from "../kits/banner/index.ts";
import { burnAt } from "../kits/fire/index.ts";
import { countryOf } from "../scene/country.ts";
import { type Moment, place, type Scene, type View } from "../scene/model.ts";
import { BlockRenderer } from "./blocks.ts";
import type { CutNow } from "../kits/cuts/index.ts";
import { drawCut, drawLine, drawNames, heightsSaid, type Room, roomFor, sideOf as cutSide, slid } from "./block-cut.ts";
import { drawKits } from "../kits/draw.ts";
import type { PageNow } from "../kits/pages/index.ts";
import type { PageShown } from "./block-page.ts";
import { credit } from "./ground.ts";
import { look, SIGN_FONTS } from "../kits/signs/look.ts";
import { strip } from "../kits/signs/told.ts";
import { drawSigns, type SignShown } from "../kits/signs/draw.ts";
import { drawWakes } from "../kits/wake/draw.ts";
import { CAMPAIGN, COLOURS } from "../scene/settings.ts";
import { onGroup } from "../kits/signs/index.ts";
import { wholeMap } from "../kits/signs/whole.ts";

type Ctx = CanvasRenderingContext2D;

/** Captions and names (docs/style.md: a dark plate with a bronze line and light text; names cream with a soft shadow). */
const INK = { plate: "rgba(8, 8, 13, 0.78)", line: "#8a6a3a", text: "#e6d6ac", name: "#fbf6e8", water: "205, 220, 228", rope: "216, 190, 140", halo: "rgba(12, 9, 14, 0.7)" };

async function letters(): Promise<void> {
  for (const [family, file, weight] of [["Cinzel", "Cinzel.ttf", "400 900"], ["Alegreya Sans", "AlegreyaSans-Medium.ttf", "500"], ["Alegreya Sans", "AlegreyaSans-Bold.ttf", "700"], ["Alegreya Sans", "AlegreyaSans-ExtraBold.ttf", "800"], ...Object.entries(SIGN_FONTS).map(([family, f]) => [family, f.file, f.weight] as const)] as const) document.fonts.add(await new FontFace(family, `url(/web/fonts/${file})`, { weight }).load());
}
let fonts: Promise<void> | null = null;

function ground(base: string): Promise<BlockGround> {
  return new Promise((ok, no) => {
    const w = new Worker("/web/block-worker.ts", { type: "module" });
    const end = (f: () => void) => (w.terminate(), f());
    w.onmessage = (e: MessageEvent<{ ground?: BlockGround; failed?: string }>) => end(() => (e.data.ground ? ok(e.data.ground) : no(new Error(`the ground of ${base}: ${e.data.failed}`))));
    w.onerror = (e) => end(() => no(new Error(`the ground of ${base}: ${e.message || "the worker did not start"}`)));
    w.postMessage(base);
  });
}

/** One stage's renderer for the page: kept from edit to edit; another stage takes its place. */
let kept: { base: string; view: Promise<BlockView> } | null = null;
export function blockView(base: string): Promise<BlockView> {
  if (kept?.base === base) return kept.view;
  const view = Promise.all([ground(base), (fonts ??= letters())]).then(([g]) => new BlockView(new BlockRenderer(g), g));
  kept = { base, view };
  // A failure is not kept: the next try starts again.
  view.catch(() => kept?.view === view && (kept = null));
  return view;
}

/** Lets the kept stage go with its graphics memory. For the film page, which draws one stage after the other. */
export async function dropBlocks(): Promise<void> {
  const old = kept;
  kept = null;
  (await old?.view)?.close();
}

export class BlockView {
  /** One layout unit up the picture is this many times the ground metres of one unit across: the camera looks down slanted. */
  readonly lean = 1 / Math.sin(TILT);
  readonly card: boolean;
  /** The campaign map, whose cities carry their names. */
  readonly map: boolean;
  readonly drawer: string;
  /** Whether the campaign map writes its cities' names: not behind a card's large letters. */
  named = true;
  /** Whether the picture carries the map data's credit: not where it becomes a part of another picture (spot.ts), which carries its own. */
  credited = true;
  /** How many times finer the picture is drawn before it is made smaller. */
  ss = 1.5;
  private readonly r: BlockRenderer;
  private planted = "";
  private last: Scene | null = null;
  /** The small towns in the last picture, for a page that lets them be clicked. */
  townsShown: TownStand[] = [];
  /** The armies of the last picture on the map over time, and for how many soldiers a man stands there. */
  armies: Plan["armies"] = [];
  /** The commanders' portraits of the last picture, for a click. */
  headsShown: ReturnType<BlockView["head"]>[] = [];
  /** The signs of the last picture and their boxes, for a click. */
  signsShown: SignShown[] = [];
  /** The style signs are drawn in instead of the scene's own, to try it on. */
  signs: string | undefined;
  private readonly g: BlockGround;
  /** The land of the last picture, where it was cut open: its halves have slid apart. */
  private apart: { now: CutNow; room: Room } | null = null;
  private readonly rooms = new Map<string, Room>();
  private world: { stage: Stage & { projection: Projection }; realms: Record<string, RealmsInput> } | null = null;
  private readonly years = new Map<string, Realms>();
  private readonly masks = new Map<string, HTMLCanvasElement>();

  constructor(r: BlockRenderer, g: BlockGround) {
    this.r = r;
    this.g = g;
    this.card = r.card;
    this.map = !!g.map;
    this.drawer = r.drawer;
  }

  /** What a campaign map shows besides its ground: the stage's places and the realm files a scene names. */
  campaign(stage: Stage, realms: Record<string, RealmsInput>): void {
    this.world = { stage: stage as Stage & { projection: Projection }, realms };
    this.years.clear();
    this.masks.clear();
  }
  /** The people whose portraits a scene shows: their pictures must be there before the first frame. */
  load(people: readonly string[]): Promise<void> {
    return this.r.load(people);
  }
  /** The people who lead an army on the campaign map: the cloths of their banners. */
  leaders(people: readonly string[]): Promise<void> {
    return this.r.banners.load(people);
  }
  private input(campaign: string): RealmsInput {
    const input = this.world?.realms[campaign];
    if (!input) throw new Error(`realms of ${campaign} are not loaded`);
    return input;
  }
  /** The realms of one moment, kept: a map goes back and forth between few of them. */
  private realmsAt(campaign: string, then: Then): Realms {
    const key = `${campaign}:${thenKey(then)}`;
    let r = this.years.get(key);
    if (!r) this.years.set(key, (r = realmsOf(this.g, this.world!.stage.projection, this.input(campaign), then)));
    return r;
  }
  private realms(m: Moment): Realms | null {
    if (!m.realms || !this.world) return null;
    const { campaign, then, from } = m.realms;
    const to = this.realmsAt(campaign, then);
    return from && from.u < 1 ? between(this.realmsAt(campaign, from.then), to, from.u) : to;
  }
  /** The land under a point of the map: the topmost area held then, or null at sea and on nobody's ground. */
  areaAt(campaign: string, then: Then, x: number, y: number): string | null {
    return this.r.on.shore(x, y) <= 0 ? null : this.under(this.realmsAt(campaign, then), x, y)?.area.id ?? null;
  }
  private under(r: Realms, x: number, y: number): Realms["areas"][number] | undefined {
    const inside = (p: readonly (readonly [number, number])[]) => p.reduce((c, a, i) => {
      const b = p[(i || p.length) - 1]!;
      return a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0] ? !c : c;
    }, false);
    return r.areas.findLast((a) => inside(a.ring));
  }

  /** Whose colours the cities carry then; a scene without realms shows them as in 218 BC, the year the series' map began with. */
  private sides(m: Moment): Record<string, string | null> {
    const input = this.world?.realms[m.realms?.campaign ?? CAMPAIGN];
    return input ? citySides(input, stateOf(input, m.realms?.then ?? { year: 218 })) : {};
  }

  /** The small towns as this moment has them, their ground in the holder's colour as far as the realms show. */
  private towns(m: Moment, view: View, cities: CityStand[]): TownStand[] {
    const input = this.world?.realms[m.realms?.campaign ?? CAMPAIGN];
    if (!input) return [];
    const at = (then: Then) => townsOf(input, this.world!.stage.projection, this.r.on, view, then, cities, m.realms?.alpha ?? 1);
    const now = at(m.realms?.then ?? { year: 218 });
    const from = m.realms?.from;
    return from && from.u < 1 ? townsBetween(at(from.then), now, from.u) : now;
  }

  /** The dark plate with its bronze line that words stand on, and their colour. */
  readonly ink = INK.text;
  plate(ctx: Ctx, x: number, y: number, w: number, h: number, u: number): void {
    ctx.fillStyle = INK.plate;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = INK.line;
    ctx.fillRect(x, y, w, 1.6 * u);
  }

  close(): void {
    this.r.close();
  }

  /** Points the camera without drawing, for `px` and `ground`. */
  aim(v: View, w: number, h: number): void {
    this.r.aim(v, w, h);
  }
  px(p: readonly [number, number]): [number, number] {
    const [x, y] = this.r.px(p[0], p[1]);
    return [x, y + (this.apart ? slid(this.apart.now, this.apart.room, p[1]) : 0)];
  }
  ground(x: number, y: number): [number, number] {
    if (!this.apart) return this.r.ground(x, y);
    // In the gap it is the line itself.
    const { now, room } = this.apart;
    const [north, south] = [now.y, now.y - 0.01].map((q) => slid(now, room, q)) as [number, number];
    const [a, b] = [this.r.ground(x, y - north), this.r.ground(x, y - south)];
    return a[1] >= now.y ? a : b[1] < now.y ? b : [a[0], now.y];
  }

  draw(ctx: Ctx, scene: Scene, m: Moment, u: number, asked: View = m.view): void {
    const [w, h] = [ctx.canvas.width, ctx.canvas.height];
    const view = held(this.g, asked, w, h);
    this.apart = null;
    if (scene !== this.last) {
      this.last = scene;
      this.rooms.clear();
      const clear = clearings(scene);
      const key = clear.map((p) => p.map((q) => Math.round(q / 60)).join()).sort().join(" ");
      if (key !== this.planted) this.r.plant(clear);
      this.planted = key;
      this.r.country(countryOf(scene, (p) => place(scene.route, p, scene.named)));
    }
    // Whoever is on a page is drawn alone, and on the land only as far as the page has not taken him yet.
    const onLand = m.marks.some((q) => q.page) ? { ...m, marks: m.marks.flatMap((q) => (!q.page ? [q] : q.page.land > 0.001 ? [{ ...q, alpha: q.alpha * q.page.land }] : [])) } : m;
    const plan = planAt(scene, this.r.on, m.t, view, onLand);
    const page = this.page(scene, m, view, w, h, u);
    const realms = this.realms(m);
    let cities: CityStand[] = [];
    let towns: TownStand[] = [];
    if (this.r.on.map) {
      const input = this.world?.realms[m.realms?.campaign ?? CAMPAIGN];
      const then = m.realms?.then ?? { year: 218 };
      cities = citiesOf(this.world?.stage.places ?? [], this.r.on, view, this.sides(m), input ? foundedLooks(input, m.cities, then, m.realms?.from) : m.cities);
      const states = input ? cityStates(input, then, m.realms?.from) : {};
      const top = (s: string) => COLOURS[s]!.top;
      for (const c of cities) {
        // A fire of the scene that stands in a city sets it alight, as it does a camp.
        Object.assign(c, states[c.id], { burn: burnAt(m.marks, c.x, c.y, c.reach) });
        cityScene(plan.camps, c, this.r.on, m.t, c.by ? top(c.by) : null);
      }
      towns = this.towns(m, view, cities);
      const earth = new Color(MAP.town.ground);
      this.r.townGround(towns.map((t) => ({ x: t.x, y: t.y, r: 0.52 * t.wide, shown: t.shown, colour: t.side ? earth.clone().lerp(new Color(top(t.side)), t.tint) : earth })));
      plan.camps.parts.push(...towns.flatMap((t) => townParts(this.r.on, t)));
      this.r.realms(realms, m.realms?.alpha);
      const up = m.realms?.alpha ?? 0;
      if (realms && up > 0.02) plan.blocks.push(...borderBlocks(realms, this.r.on, view, sideOf).map((b) => ({ ...b, H: b.H * up })));
    }
    this.r.draw(plan, w, h, { ss: this.ss, page, cities, clear: towns.map((t) => [t.x, t.y, 0.62 * t.wide * t.shown]) });
    this.townsShown = towns;
    this.armies = plan.armies;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.drawImage(this.r.canvas, 0, 0, w, h);
    const heads = (this.headsShown = plan.leaders.map((l) => this.head(l, view, u)));
    if (realms && m.spot) this.spot(ctx, realms, m.spot, u, [
      ...cities.filter((c) => c.side && m.spot!.on.includes(c.side)).map((c) => [...this.px([c.x, c.y]), (2.2 * c.reach * u) / view.mpu] as const),
      ...m.marks.filter((q) => q.alpha > 0.5 && m.spot!.on.includes(q.side)).map((q) => [...this.px([q.x, q.y]), (plan.leaders.some((l) => l.of === `${q.group}/${q.index}`) ? 100 : 22) * u] as const),
      ...heads.filter((h) => m.marks.some((q) => `${q.group}/${q.index}` === h.l.of && m.spot!.on.includes(q.side))).map(({ box: [a, b, c, d] }) => [(a + c) / 2, (b + d) / 2, 0.62 * Math.max(c - a, d - b)] as const),
    ]);
    this.moods(ctx, m, u, view);
    this.light(ctx, cities, u, view);
    // What a spotlight leaves dark does not call out its name either.
    if (realms && m.spot) for (const t of towns) {
      const land = this.under(realms, t.x, t.y);
      if (!land || !(m.spot.on.includes(land.side) || m.spot.on.includes(land.area.id))) t.named *= 1 - m.spot.strength;
    }
    const lamp = cities.reduce((k, c) => Math.max(k, c.lit), 0);
    if (lamp > 0.003) for (const t of towns) {
      const near = cities.reduce((k, c) => Math.max(k, c.lit * Math.min(1, Math.max(0, 1.2 - Math.hypot(t.x - c.x, t.y - c.y) / (5 * c.reach)))), 0);
      t.named *= 1 - 0.8 * Math.max(0, lamp - near);
    }
    if (this.r.on.map && this.named) this.names(ctx, cities, towns, u, heads.map((q) => q.box));
    this.water(ctx, plan, u);
    drawKits(ctx, m.effects, { px: (p) => this.px(p), u, t: m.t, ink: INK.name, halo: INK.halo, night: plan.light.night });
    const cut = (m.effects.cuts as CutNow[])[0];
    const said = cut ? this.cut(ctx, scene, m, plan, cut, view, asked === m.view, u) : [];
    this.over(ctx, said.length ? { ...m, texts: [...m.texts, ...said] } : m, u, this.signs ?? scene.file.sign_style);
    // A sign of a group with a commander stands beside his banner.
    const banners = heads.filter((h) => h.l.alpha > 0.3).map((h) => ({ of: h.l.of, x: h.box[0], y: h.box[1], w: h.box[2] - h.box[0], h: h.box[3] - h.box[1], top: h.top }));
    const bannerOf = (group: string | null) => banners.find((h) => h.of.startsWith(`${group}/`));
    const signs = m.signs?.length ? signsOnMen(scene, this.r.on, m, view, (g) => !!bannerOf(g)) : [];
    this.signsShown = drawSigns(ctx, signs, u, (p) => this.px(p), ({ sign, men }) => bannerOf(onGroup(sign.on)) ?? (men ? this.around(men, u) : null), m.spot?.strength, (of, kind) => look(of, this.signs ?? scene.file.sign_style, undefined, kind), banners, () => ({ ink: this.whole(), shows: [[0, 0], [w, 0], [w, h], [0, h]].map(([a, b]) => {
      const [x, y] = this.ground(a!, b!);
      return [(x - this.g.west) / (this.g.w * this.g.cell), (this.g.north - y) / (this.g.h * this.g.cell)];
    }) }));
    ctx.restore();
    if (this.credited) credit(ctx, u);
  }

  /** The page that is open, where it lies on this picture, and who is on it. */
  private page(scene: Scene, m: Moment, view: View, w: number, h: number, u: number): { plan: Plan; shown: PageShown } | null {
    const now = (m.effects.pages as PageNow[])[0];
    if (!now) return null;
    this.r.aim(view, w, h);
    const [x, y] = now.line[0]!;
    const drawnFor = cameraAt(scene, now.drawn).mpu;
    const none = Object.fromEntries(Object.keys(m.effects).map((k) => [k, []])) as Moment["effects"];
    return {
      plan: planAt(scene, this.r.on, m.t, view, { ...m, leaders: [], effects: none, marks: m.marks.filter((q) => q.page) }, "marks"),
      shown: { at: this.px([x, y]), line: now.line.map((p) => this.px(p)), r: (now.r / view.mpu) * u, unit: (drawnFor / view.mpu) * u, open: now.open, seed: [Math.abs(x / 97) % 900, Math.abs(y / 89) % 900] },
    };
  }

  /** Cuts the finished map open and shows the land from the side in the gap; gives back what the picture then has to say. */
  private cut(ctx: Ctx, scene: Scene, m: Moment, plan: Plan, now: CutNow, view: View, own: boolean, u: number): Moment["texts"] {
    const { width: w, height: h } = ctx.canvas;
    const high = (x: number, y: number) => this.r.on.height(x, y);
    // One gap for all the seconds it shows, whatever the scene's camera does; a free view has its own.
    const [a, b] = now.between;
    const views = own ? Array.from({ length: 25 }, (_, i) => held(this.g, cameraAt(scene, a + ((b - a) * i) / 24.001), w, h)) : [view];
    const key = `${w}x${h} ${own ? a : `${view.x} ${view.mpu}`} ${now.y}`;
    let room = this.rooms.get(key);
    if (!room) this.rooms.set(key, (room = roomFor(now, views, high, w, h, u)));
    const s = cutSide(now, room, view, (p) => this.px(p), high, w, h, u);
    if (now.open < 0.002) {
      drawLine(ctx, now, s.edge, u);
      return [];
    }
    const map = document.createElement("canvas");
    [map.width, map.height] = [w, h];
    map.getContext("2d")!.drawImage(ctx.canvas, 0, 0);
    const { tall } = s;
    this.r.side(plan, { x: view.x, y: now.y, mpp: s.mpp, low: s.low }, w, tall, h, { ss: this.ss });
    const strip = document.createElement("canvas");
    [strip.width, strip.height] = [w, tall];
    strip.getContext("2d")!.drawImage(this.r.canvas, 0, h - tall, w, tall, 0, 0, w, tall);
    drawCut(ctx, map, strip, now, room, s, plan.light.night, u);
    drawNames(ctx, now, s, view, high, u, INK.name);
    this.apart = { now, room };
    const text = heightsSaid(this.g.raise);
    return text ? [{ text, kind: "caption", screen: [(178 * u) / w, 1 - (52 * u) / h], alpha: now.open } as Moment["texts"][number]] : [];
  }

  /** The box of men on the picture who stand between two corners of the ground, for a sign to keep clear of. */
  private around([a, b]: readonly [readonly [number, number], readonly [number, number]], u: number): { x: number; y: number; w: number; h: number } {
    const [low, high] = [this.px([a[0], a[1]]), this.px([b[0], b[1]])];
    const man = style.campaign.men.tall * 1280 * u;
    return { x: low[0] - man / 2, y: high[1] - man, w: high[0] - low[0] + man, h: low[1] - high[1] + 1.3 * man };
  }

  private sheet: HTMLCanvasElement | null = null;
  /** The whole stage as ink for a small map. */
  private whole(): HTMLCanvasElement {
    if (this.sheet) return this.sheet;
    const c = (this.sheet = document.createElement("canvas"));
    const { w, h, ink } = wholeMap(this.r.on, this.g, 640);
    [c.width, c.height] = [w, h];
    const im = new ImageData(w, h);
    ink.forEach((k, i) => (im.data[4 * i + 3] = Math.round(255 * k)));
    c.getContext("2d")!.putImageData(im, 0, 0);
    return c;
  }

  /** The land of the realms the narrator speaks about stays lit, the rest goes dark and grey (docs/features/campaign-map/README.md). */
  private spot(ctx: Ctx, r: Realms, s: { on: string[]; strength: number }, u: number, own: (readonly [number, number, number])[]): void {
    const { width: w, height: h } = ctx.canvas;
    const c = document.createElement("canvas");
    [c.width, c.height] = [w, h];
    const x = c.getContext("2d")!;
    x.filter = `saturate(${1 - 0.85 * s.strength}) brightness(${1 - 0.62 * s.strength})`;
    x.drawImage(ctx.canvas, 0, 0);
    x.filter = `blur(${9 * u}px)`;
    x.globalCompositeOperation = "destination-out";
    // The camera sees level ground through a plain stretch and shift, so three corners place the whole sheet.
    const lit = this.lit(r, s.on);
    const { west, north, w: across, h: down, cell } = this.g;
    const at = (a: number, b: number) => this.r.px(west + a * across * cell, north - b * down * cell, 1500);
    const [o, e, d] = [at(0, 0), at(1, 0), at(0, 1)];
    x.setTransform((e[0] - o[0]) / lit.width, 0, 0, (d[1] - o[1]) / lit.height, o[0], o[1]);
    x.drawImage(lit, 0, 0);
    // Their cities and what is theirs on the map stay lit too, also at sea.
    x.resetTransform();
    x.beginPath();
    for (const [px, py, r] of own) x.moveTo(px + r, py), x.arc(px, py, r, 0, 7);
    x.fill();
    ctx.drawImage(c, 0, 0);
  }

  /** The land a spotlight leaves lit, as a mask over the whole stage. */
  private lit(r: Realms, on: string[]): HTMLCanvasElement {
    const key = `${r.key} ${on.join()}`;
    let c = this.masks.get(key);
    if (!c) {
      const cells = landUnder(this.g, r, on);
      c = document.createElement("canvas");
      [c.width, c.height] = [r.w, r.h];
      const im = new ImageData(r.w, r.h);
      for (let i = 0; i < cells.length; i++) im.data[4 * i + 3] = 255 * cells[i]!;
      c.getContext("2d")!.putImageData(im, 0, 0);
      this.masks.set(key, c);
    }
    return c;
  }

  /** A city the narrator speaks about stands in warm light, and the rest of the picture goes a little darker. */
  private light(ctx: Ctx, cities: CityStand[], u: number, view: View): void {
    const lit = cities.filter((c) => c.lit > 0.003);
    if (!lit.length) return;
    const { width: w, height: h } = ctx.canvas;
    const c = document.createElement("canvas");
    [c.width, c.height] = [w, h];
    const x = c.getContext("2d")!;
    x.fillStyle = `rgba(8, 6, 12, ${0.46 * Math.max(...lit.map((q) => q.lit))})`;
    x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = "destination-out";
    const pool = (to: CanvasRenderingContext2D | Ctx, q: CityStand, r: number, stops: [number, string][]) => {
      const [px, py] = this.px([q.x, q.y]);
      const g = to.createRadialGradient(px, py, 0, px, py, r);
      for (const [at, colour] of stops) g.addColorStop(at, colour);
      to.fillStyle = g;
      to.fillRect(px - r, py - r, 2 * r, 2 * r);
    };
    const r = (q: CityStand) => (q.reach * u) / view.mpu;
    for (const q of lit) pool(x, q, 5.5 * r(q), [[0.3, `rgba(0, 0, 0, ${q.lit})`], [1, "rgba(0, 0, 0, 0)"]]);
    ctx.drawImage(c, 0, 0);
    ctx.save();
    ctx.globalCompositeOperation = "soft-light";
    for (const q of lit) pool(ctx, q, 3 * r(q), [[0, `rgba(255, 214, 130, ${0.6 * q.lit})`], [1, "rgba(255, 214, 130, 0)"]]);
    ctx.restore();
  }

  /** The cities' names under them, then the towns' where there is room. Who holds a place shows in the ground around it. */
  private names(ctx: Ctx, cities: CityStand[], towns: TownStand[], u: number, heads: [number, number, number, number][]): void {
    const taken: [number, number, number, number][] = [...heads];
    /** How far a name is from what stands there already: it fades before it runs into it. */
    const room = (box: [number, number, number, number], from: typeof taken) => Math.min(1, Math.max(0, from.reduce((k, b) => Math.min(k, Math.max(b[0] - box[2], box[0] - b[2], b[1] - box[3], box[1] - b[3])), Infinity) / (4 * u)));
    const write = (text: string, x: number, y: number, size: number, colour: string, apart: number) => {
      ctx.font = `700 ${size}px Cinzel`;
      (ctx as Ctx & { letterSpacing: string }).letterSpacing = `${apart * size}px`;
      ctx.textAlign = "center";
      ctx.lineJoin = "round";
      ctx.lineWidth = 0.24 * size;
      ctx.strokeStyle = "rgba(12, 9, 10, 0.86)";
      ctx.strokeText(text, x, y);
      ctx.fillStyle = colour;
      ctx.fillText(text, x, y);
      return ctx.measureText(text).width;
    };
    for (const c of cities) {
      const [x, y] = this.px([c.x, c.y - 1.3 * c.reach]);
      const size = [16.5, 14, 12.5][c.rank - 1]! * u;
      // A city's name gives way only to who stands before it.
      const half = 0.36 * size * c.label.length;
      const up = c.shown * c.named * room([x - half, y, x + half, y + 1.1 * size], heads);
      if (up < 0.01) continue;
      ctx.save();
      ctx.globalAlpha = up;
      const wide = write(c.label, x, y + 0.9 * size, size, c.rank === 1 ? "#f1d79a" : INK.name, 0.06);
      ctx.restore();
      if (up > 0.5) taken.push([x - wide / 2, y, x + wide / 2, y + 1.1 * size]);
    }
    for (const t of towns) {
      if (t.named < 0.01) continue;
      const [x, y] = this.px([t.x, t.y - 0.62 * t.wide]);
      const size = 9.5 * u;
      ctx.font = `700 ${size}px Cinzel`;
      (ctx as Ctx & { letterSpacing: string }).letterSpacing = `${0.05 * size}px`;
      const half = ctx.measureText(t.label).width / 2;
      const box: [number, number, number, number] = [x - half, y, x + half, y + 1.1 * size];
      const alpha = t.named * room(box, taken);
      if (alpha < 0.01) continue;
      ctx.save();
      ctx.globalAlpha = alpha;
      write(t.label, x, y + 0.9 * size, size, INK.name, 0.05);
      ctx.restore();
      taken.push(box);
    }
  }

  /** How far a leader's banner reaches to the left and right of its pole, as shares of the picture's width. */
  bannerSpan(l: Pick<LeaderStand, "name" | "number" | "large">): { left: number; right: number } {
    return this.r.banners.size({ ...l, side: leaderWide(l.large), alpha: 1 });
  }
  /** Where a leader's banner stands on the picture: the box that names keep clear of, and the top of its pole, from where words can come. */
  private head(l: LeaderStand, view: View, u: number): { l: LeaderStand; box: [number, number, number, number]; top: [number, number] } {
    const [x, y] = this.r.px(l.x, l.y, l.z);
    const { left, right, low, tall, top } = this.r.banners.size(l);
    const k = u / view.mpu;
    // A pole that leans carries its top and its flag to that side.
    const over = (up: number) => x - Math.sin(l.tilt ?? 0) * up * k;
    return { l, box: [Math.min(x, over(tall)) - left * k, y - tall * k, Math.max(x, over(tall)) + right * k, y - low * k], top: [over(top), y - Math.cos(l.tilt ?? 0) * top * k] };
  }

  /** Danger darkens the picture's edges round its place, relief lights it; night is the renderer's own light. */
  private moods(ctx: Ctx, m: Moment, u: number, view: View): void {
    const [w, h] = [ctx.canvas.width, ctx.canvas.height];
    for (const q of m.moods) {
      if (q.mood === "night" || q.strength <= 0.003) continue;
      const [x, y] = this.px([q.x, q.y]);
      const r0 = Math.max((q.radius / view.mpu) * u, 0.2 * h);
      const g = ctx.createRadialGradient(x, y, r0 * 0.6, x, y, r0 + 0.8 * h);
      const danger = q.mood === "danger";
      const k = q.strength * (danger ? 0.72 + 0.03 * Math.sin(m.t * 4.2) : 0.3);
      g.addColorStop(0, danger ? "rgba(20, 4, 2, 0)" : `rgba(255, 200, 110, ${k.toFixed(4)})`);
      g.addColorStop(1, danger ? `rgba(20, 4, 2, ${k.toFixed(4)})` : "rgba(255, 200, 110, 0)");
      ctx.save();
      if (!danger) ctx.globalCompositeOperation = "soft-light";
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  /** Wakes, rings round swimmers, the lines horses are led by. */
  private water(x: Ctx, p: Plan, u: number): void {
    const t = p.t;
    const dim = 1 - 0.45 * p.light.night;
    // Ink does not get thinner than half on wide pictures, where the boats are smaller.
    const fine = u * sizeAt(p.view.mpu);
    drawWakes(x, p.flat.dashes, (...q) => this.r.px(...q), u, dim, INK.water);
    x.lineCap = "round";
    for (const o of p.flat.wakes) {
      if (o.alpha < 0.3) continue;
      const [cx, cy] = [Math.cos(o.h), -Math.sin(o.h)];
      const half = (o.raft ? 0.5 : 0.48) * o.s;
      for (const v of [-1, 1]) for (let k = 0; k < 2; k++) {
        const ph = (t * 0.55 + k * 0.5 + H(o.id, 3)) % 1;
        const [f, s] = [half * (0.75 - 1.5 * ph), (o.raft ? 0.3 : 0.17) * o.s + ph * 0.24 * o.s];
        const at = (q: number, r: number) => this.r.px(o.x + q * cx + v * r * cy, o.y + q * cy - v * r * cx, o.z + 1);
        const [a, b, e] = [at(f, s), at(f - 0.18 * o.s, s + 0.05 * o.s), at(f - 0.36 * o.s, s + 0.13 * o.s)];
        x.strokeStyle = `rgba(${INK.water}, ${(0.5 * (1 - ph) * dim * o.alpha).toFixed(4)})`;
        x.lineWidth = 1.5 * fine * (1 - 0.6 * ph);
        x.beginPath();
        x.moveTo(...a);
        x.quadraticCurveTo(...b, ...e);
        x.stroke();
      }
    }
    for (const o of p.flat.rings) for (let k = 0; k < 2; k++) {
      const ph = (t * 0.9 + k * 0.5 + H(o.id, 5)) % 1;
      const [X, Y] = this.r.px(o.x, o.y, o.z + 1);
      const r = ((o.r * (0.8 + ph)) / p.view.mpu) * u;
      x.strokeStyle = `rgba(${INK.water}, ${(0.5 * (1 - ph) * dim * o.alpha).toFixed(4)})`;
      x.lineWidth = 1.3 * fine * (1 - 0.6 * ph);
      x.beginPath();
      x.ellipse(X, Y, r * 1.2, r * 0.75, 0, 0.2 + H(o.id, k) * 2, 3.6 + H(o.id, k) * 2);
      x.stroke();
    }
    x.lineWidth = 1.1 * fine;
    for (const o of p.flat.ropes) {
      const [a, d] = [this.r.px(...o.from), this.r.px(...o.to)];
      x.strokeStyle = `rgba(${INK.rope}, ${(0.75 * dim * o.alpha).toFixed(4)})`;
      x.beginPath();
      x.moveTo(...a);
      x.quadraticCurveTo((a[0] + d[0]) / 2, (a[1] + d[1]) / 2 + 5 * fine, ...d);
      x.stroke();
    }
  }

  /** Words. */
  private over(ctx: Ctx, m: Moment, u: number, style?: string): void {
    const [w, h] = [ctx.canvas.width, ctx.canvas.height];
    const signs = look(undefined, style);
    const told = signs.told === "ribbon";
    for (const s of m.texts) {
      if (s.alpha <= 0) continue;
      ctx.save();
      ctx.globalAlpha = s.alpha;
      ctx.textBaseline = "middle";
      if (s.at) {
        const [x, y] = this.px(s.at);
        ctx.font = `700 ${14 * u}px Cinzel`;
        (ctx as Ctx & { letterSpacing: string }).letterSpacing = `${0.8 * u}px`;
        ctx.textAlign = "center";
        ctx.shadowColor = "rgba(5, 5, 9, 0.95)";
        ctx.shadowBlur = 5 * u;
        ctx.lineJoin = "round";
        ctx.strokeStyle = "rgba(8, 8, 13, 0.55)";
        ctx.lineWidth = 3 * u;
        ctx.strokeText(s.text.toUpperCase(), x, y);
        ctx.fillStyle = INK.name;
        ctx.fillText(s.text.toUpperCase(), x, y);
      } else if (s.screen && told) {
        ctx.globalAlpha = 1;
        strip(ctx, signs, s.text, s.kind === "counter", [s.screen[0] * w, s.screen[1] * h], u, s.alpha, m.t);
      } else if (s.screen) {
        const day = s.kind === "counter";
        ctx.font = day ? `700 ${20 * u}px Cinzel` : `500 ${25 * u}px "Alegreya Sans"`;
        ctx.textAlign = "center";
        const text = day ? s.text.toUpperCase() : s.text;
        const wide = ctx.measureText(text).width + 36 * u;
        const tall = (day ? 38 : 44) * u;
        // A day stands from its place to the right, a caption around its place.
        const [x, y] = [s.screen[0] * w + (day ? wide / 2 : 0), s.screen[1] * h];
        this.plate(ctx, x - wide / 2, y - tall / 2, wide, tall, u);
        ctx.fillStyle = INK.text;
        ctx.fillText(text, x, y + u);
      }
      ctx.restore();
    }
  }
}
