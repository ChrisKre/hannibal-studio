/**
 * The campaign map over time (`npm run studio`, /?map; #553): a slider over the story's events, and the map as it stands
 * after each. Land and cities change only as the events say (src/map/world.ts), and commanders stand where the last event
 * has them; a city appears when the story first reaches
 * it. A click says who holds a thing, since when and by which fact. The owner sets here what the viewer sees of a city, and
 * leaves notes for the agent; who holds what stays with the facts. Rules: docs/features/campaign-map/README.md.
 */
import style from "../../data/block-style.json" with { type: "json" };
import { forward, type Projection } from "../geo/projection.ts";
import { type Army, armiesAt, type Held, historyOf, introducedAt, looksAt, seenAt, standsAt, type State, stateAfter, type Step, type World } from "../geo/world.ts";
import type { RealmFile } from "../geo/realms.ts";
import { held } from "../scene/block-ground.ts";
import { type Then } from "../scene/block-map.ts";
import { BANNER, COMMANDERS, leaderWide } from "../kits/banner/index.ts";
import { numberOf } from "../scene/host.ts";
import { CITY_SHOWS, type CityLook, type Moment, momentOf, type View } from "../scene/model.ts";
import { CAMPAIGN, CAPITALS, CITIES, COLOURS, GERMAN, MAP_OVER_TIME, REALMS } from "../scene/settings.ts";
import type { Note, Notebook, NoteStep } from "../studio/note-format.ts";
import { drawFrame } from "./frame.ts";
import { zoomed } from "./free-view.ts";
import { type Stage, UNITS } from "./ground.ts";
import { loadSceneFile, quiet } from "./scene-load.ts";
import { serverStore, type Store } from "./world-store.ts";

const CSS = `
body{margin:0;background:#1c140f;color:#eadcc0;font:14px/1.45 system-ui,sans-serif;display:grid;grid-template:minmax(0,1fr) auto/minmax(0,1fr) 370px;height:100dvh;overflow:hidden}
#pane{display:grid;place-items:center;overflow:hidden;min-width:0;min-height:0;container-type:size}
#map{position:relative;overflow:hidden;width:min(100cqw,100cqh*2.1);aspect-ratio:2.1}
#map canvas{position:absolute;inset:0;width:100%;height:100%;cursor:grab;touch-action:none}
#map canvas.dragging{cursor:grabbing}
#now{position:absolute;left:14px;top:12px;padding:8px 14px;background:#08080dc7;border-top:2px solid #8a6a3a;pointer-events:none;max-width:min(520px,70%)}
#now b{display:block;font:700 24px/1.2 Cinzel,serif;color:#f1d79a}
#tools{position:absolute;left:12px;bottom:12px;display:flex;gap:6px}
#wait{position:absolute;inset:0;display:grid;place-items:center;background:#1c140f;font:16px Georgia,serif}
.pin{position:absolute;width:22px;height:22px;margin:-26px 0 0 -11px;padding:0;border-radius:11px 11px 11px 2px;transform:rotate(-45deg);background:#e08a2c;border:1px solid #24160c}
.pin.done{background:#6f8f4a}
.pin.on{outline:2px solid #fbf6e8}
#time{grid-column:1;background:#2a1d15;border-top:1px solid #4a3426;padding:8px 14px 10px}
#ticks{position:relative;height:42px;margin:0 8px}
#ticks i{position:absolute;bottom:0;width:2px;height:7px;margin-left:-1px;background:#6b4c38}
#ticks i.has{background:#a8977a;height:11px}
#ticks button{position:absolute;bottom:0;width:10px;height:22px;margin-left:-5px;padding:0;border:0;border-radius:2px 2px 0 0;background-clip:content-box;box-shadow:inset 0 0 0 1px #eadcc0aa}
#ticks span{position:absolute;top:0;font-size:11px;color:#a8977a;transform:translateX(-50%)}
#slide{width:100%;margin:2px 0 6px;accent-color:#e0b070}
#play{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
#play output{color:#a8977a;font-size:13px}
#side{grid-column:2;grid-row:1/3;overflow:auto;background:#24190f;border-left:1px solid #4a3426;padding:12px 16px 30px}
#side h1{font:700 17px/1.3 Georgia,serif;margin:4px 0 6px;color:#f0d8a8}
#side h2{font-size:12px;letter-spacing:.04em;margin:16px 0 4px;color:#c8a878}
#side p{margin:4px 0}
#side ul{margin:4px 0;padding:0;list-style:none}
#side li{padding:5px 0;border-top:1px solid #3b2a1e}
.dim{color:#a8977a;font-size:13px}
.bad{color:#ff9a7a}
.good{color:#c8e0a0}
.dot{display:inline-block;width:11px;height:11px;border-radius:2px;margin-right:6px;vertical-align:-1px;border:1px solid #eadcc066}
button,select,textarea{background:#4a3426;color:#eadcc0;border:1px solid #6b4c38;border-radius:3px;padding:5px 10px;font:inherit}
button{cursor:pointer}
button:disabled{opacity:.4;cursor:default}
button.main{background:#8a5a2b}
button.link{background:none;border:0;padding:0;color:#e0b070;text-align:left;text-decoration:underline dotted}
textarea{box-sizing:border-box;width:100%;min-height:74px;background:#1c140f;resize:vertical}
:focus-visible{outline:2px solid #e0b070;outline-offset:1px}
.row{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0;align-items:center}
a{color:#e0b070}
@media(max-width:800px){body{grid-template:min(47.6vw,46dvh) auto minmax(0,1fr)/minmax(0,1fr)}#side{grid-column:1;grid-row:3;border-left:0;border-top:1px solid #4a3426}#now b{font-size:16px}#now{font-size:12px;left:0;top:0;padding:4px 8px;max-width:60%}#tools{bottom:8px;left:8px}#tools button{padding:3px 8px;font-size:12px}#ticks span.tight{display:none}#ticks i{width:1px}#ticks button{width:6px;margin-left:-3px}}
`;

type Kid = Node | string | null | false | undefined;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, ...kids: Kid[]) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  e.append(...kids.filter((k): k is Node | string => !!k));
  return e;
};
const button = (text: string, run: () => void, attrs: Record<string, string> = {}) => {
  const b = el("button", { type: "button", ...attrs }, text);
  b.addEventListener("click", run);
  return b;
};
const json = async <T>(url: string): Promise<T> => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return (await r.json()) as T;
};

const MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
/** "216-08" as "August 216", "217" as "217". */
const day = (d: string) => {
  const [y, m, t] = d.split("-");
  return `${t ? `${Number(t)}. ` : ""}${m ? `${MONTHS[Number(m) - 1]} ` : ""}${y}`;
};
export function when(s: Step | undefined): string {
  if (!s) return "Vor dem Krieg";
  if (!s.date) return "Tag unbekannt";
  const { from, to } = s.date;
  return `${day(from)}${to && to !== from ? ` bis ${day(to)}` : ""} v. Chr.`;
}
const LOOK_NAMES: Record<(typeof CITY_SHOWS)[number], string> = { hidden: "unsichtbar", visible: "sichtbar, ohne Namen", named: "mit Namen", lit: "im Licht", large: "groß und im Licht" };
const lookOf = (how: string): CityLook => [0, 1, 2, 3].map((i) => (CITY_SHOWS.indexOf(how as "lit") > i ? 1 : 0)) as CityLook;
const KIND = { ruled: "", allied: ", als Verbündeter" };
const STATES: Record<Note["state"], string> = { draft: "Entwurf", sent: "geschickt", answered: "beantwortet", kept: "übernommen", refused: "verworfen" };
const [CROSSING, STEP, HOLD] = [900, 900, 2400];

export async function main(store: Store = serverStore()): Promise<void> {
  if (!MAP_OVER_TIME) throw new Error("data/series.json names no map_over_time: this series has no map over time");
  const { stage: ground, year, near: closer } = MAP_OVER_TIME;
  document.head.append(el("style", {}, CSS));
  document.title = "Karte im Lauf des Krieges";
  const canvas = el("canvas");
  const wait = el("div", { id: "wait" }, "Die Karte wird geladen …");
  const nowBox = el("div", { id: "now" });
  const pins = el("div");
  const map = el("div", { id: "map" }, canvas, pins, nowBox, el("div", { id: "tools" }, button("Ganze Karte", () => ((view = whole()), draw())), button("+", () => near(-400), { "aria-label": "Näher heran" }), button("−", () => near(400), { "aria-label": "Weiter weg" }), button(closer.label, () => ((view = { x: closer.x, y: closer.y, mpu: closer.mpu }), draw()))), wait);
  const ticks = el("div", { id: "ticks" });
  const slide = el("input", { id: "slide", type: "range", min: "-1", step: "1", "aria-label": "Zeit" });
  const count = el("output");
  const playing = button("Abspielen", () => (timer ? stop() : play()), { class: "main" });
  const side = el("aside", { id: "side" });
  const before = button("◀◀ Änderung", () => jump(-1), { title: "Zur vorigen Änderung auf der Karte" });
  const after = button("Änderung ▶▶", () => jump(1), { title: "Zur nächsten Änderung auf der Karte" });
  const time = el("div", { id: "time" }, ticks, slide, el("div", { id: "play" }, before, button("◀", () => go(at - 1), { "aria-label": "Ein Ereignis zurück" }), playing, button("▶", () => go(at + 1), { "aria-label": "Ein Ereignis weiter" }), after, count));
  document.body.append(el("div", { id: "pane" }, map), side, time);
  // Nothing answers before the map is there.
  map.inert = time.inert = true;

  const shot = { x: 0, y: 0, width: 2400000 };
  const { file, script } = quiet(ground, "karte", shot, year);
  const [{ scene, assets }, world, realms, facts, begun] = await Promise.all([
    loadSceneFile(file, script, null, { light: "day" }, { still: 1 }),
    json<World>("/world.json"),
    json<RealmFile>(`/data/realms/${CAMPAIGN}.json`),
    json<Record<string, { claim: string; supported: boolean }>>("/facts.json"),
    store.read(),
  ]);
  const { blocks } = assets;
  await blocks.leaders(Object.keys(COMMANDERS));
  const stage = assets.stage as Stage & { projection: Projection };
  const base = momentOf(scene, 0);
  let book: Notebook = begun;
  const steps = world.steps;
  const ids = CITIES.map((c) => c.id);
  const labels = new Map([...(stage.places ?? []), ...(realms.towns ?? [])].map((p) => [p.id, p.label]));
  const founding = new Set(realms.towns?.map((t) => t.after));
  const areas = new Map(realms.areas.map((a) => [a.id, a]));
  const nameOf = (id: string) => GERMAN.on_the_map[id] ?? labels.get(id) ?? areas.get(id)?.name ?? world.places[id]?.name ?? COMMANDERS[id]?.name ?? world.people?.[id] ?? id;
  const colourOf = (holder: string) => COLOURS[realms.sides[holder]!]?.top ?? style.campaign.city_free;
  // A little more than fits, so that the camera's own limit (`held`) shows the stage from edge to edge.
  const whole = (): View => ({ x: shot.x, y: shot.y, mpu: 1990 });
  /** The view as the camera has it, kept inside the stage. */
  const hold = (v: View) => held({ west: stage.box.west, north: stage.box.north, cell: stage.box.cell, w: stage.width, h: stage.height }, v, canvas.width, canvas.height);
  /** What the picture really shows: the plan holds the view once and the camera again, which near the whole stage is a little nearer still. */
  const seen = () => hold(hold(view));

  let view = whole();
  /** The event the map stands after; -1 before the first. */
  let at = Math.max(-1, steps.findIndex((s) => s.id === new URLSearchParams(location.search).get("map")));
  /** What is chosen: "places/ID", "areas/ID", "people/ID", a free "map" with its spot, or nothing. */
  let chosen: { on: string; spot?: [number, number] } | null = null;
  /** The text being written, kept while the panel is drawn anew. */
  let writing = { id: "", text: "" };
  let said: { text: string; bad?: boolean } | null = null;
  let timer = 0;
  let moving: { from: Then; at: number; looks: Record<string, CityLook>; began: number } | null = null;

  /** The last event up to `i` that changes the map: the map after the events between two changes is one and the same. */
  const mapAt = (i: number): Then => ({ after: steps.slice(0, i + 1).findLast((s) => s.changes?.length || founding.has(s.id))?.id ?? null });
  const stateNow = (): State => stateAfter(world, realms.areas, steps[at]?.id ?? null);
  const showsNow = () => looksAt(world, ids, book.shows ?? [], at);
  /** How each city stands on the screen now. */
  const looksNow = () => Object.fromEntries(Object.entries(showsNow()).map(([c, how]) => [c, lookOf(how)]));
  /** Whether an event changes the map or brings a city into it: a stop worth jumping to. */
  const news = steps.map((s, i) => !!s.changes?.length || ids.some((c) => !CAPITALS.includes(c) && introducedAt(world, c) === i));
  const spotOf = (place: string): [number, number] | null => {
    const p = stage.places?.find((q) => q.id === place);
    const site = world.places[place]?.at;
    return p ? [p.x, p.y] : site ? forward(stage.projection, ...site) : null;
  };

  /** The commanders on the map after event `i`: where the last event has them that says so, large while it is that event. */
  const standing = (i: number) => {
    const seen = standsAt(world, i);
    const men = armiesAt(world, i);
    return new Map(Object.keys(COMMANDERS).flatMap((who) => {
      const s = seen[who];
      const spot = s && spotOf(s.place);
      return s && spot ? [[who, { spot, city: s.place in looksShown, large: s.index === i ? 1 : 0, men: men[who] }] as const] : [];
    }));
  };
  type Leaders = NonNullable<Moment["leaders"]>;
  /**
   * The commanders of this moment. Nobody walks: no fact says by which way, so the banner is gone from one place and then there at the
   * next. Behind a city it stands a little back, so that the city stays in sight. Banners that would cover each other step aside to the left and right.
   */
  function leadersNow(f: number, v: View): Leaders {
    const wide = 1280 * v.mpu;
    const [was, now] = [standing(moving ? moving.at : at), standing(at)];
    const out: Leaders = [];
    const edges = [-1, 1].map((k) => v.x + (k * (UNITS / 2) * canvas.width * v.mpu) / canvas.height) as [number, number];
    /** An army stands on its commander's side, but not beyond the picture's edge. */
    const sideFor = (who: string, x: number): -1 | 1 => {
      const [off, most] = [(x - v.x) / v.mpu, ((UNITS / 2) * canvas.width) / canvas.height - 150];
      return off > most ? -1 : off < -most ? 1 : COMMANDERS[who]!.side === REALMS[1] ? -1 : 1;
    };
    for (const who of Object.keys(COMMANDERS)) {
      const [a, b] = [was.get(who), now.get(who)];
      const put = (s: { spot: [number, number]; city: boolean; men?: Army | undefined }, alpha: number, large: number) => void (alpha > 0.02 && out.push({ of: who, person: who, name: COMMANDERS[who]!.name, number: s.men ? numberOf(s.men) : "", ...(s.men ? { men: { ...s.men, at: s.spot, side: sideFor(who, s.spot[0]), seen: edges } } : {}), x: s.spot[0], y: s.spot[1] + (s.city ? 24 * v.mpu * blocks.lean : 0), alpha, large, go: 0 }));
      if (a && b && a.spot[0] === b.spot[0] && a.spot[1] === b.spot[1] && a.men === b.men) put(b, 1, a.large + (b.large - a.large) * f);
      else {
        if (a) put(a, Math.max(0, 1 - 2 * f), a.large);
        if (b) put(b, Math.max(0, 2 * f - 1), b.large);
      }
    }
    // Near the picture's upper edge a banner would be cut off: it is drawn small there, and steps down as far as it must.
    for (const q of out) {
      const room = UNITS / 2 - (q.y - v.y) / (v.mpu * blocks.lean) - 40;
      const tall = (large: number) => 1280 * leaderWide(large) * BANNER.tall;
      if (room < -20 || room >= tall(q.large)) continue;
      q.large = Math.min(q.large, Math.max(0, (room / (1280 * BANNER.tall) - leaderWide(0)) / (leaderWide(1) - leaderWide(0))));
      q.y -= Math.max(0, tall(q.large) - room) * v.mpu * blocks.lean;
    }
    // Nor does the edge at the side cut it.
    const side = ((UNITS / 2) * canvas.width) / canvas.height - 24;
    const span = (q: Leaders[number]) => blocks.bannerSpan(q);
    /** The room for its pole, in layout units from the picture's middle. */
    const least = (q: Leaders[number]) => 1280 * span(q).left - side;
    const most = (q: Leaders[number]) => Math.max(least(q), side - 1280 * span(q).right);
    const near = new Set(out.filter((q) => Math.abs(q.x - v.x) / v.mpu < side + 640 * (span(q).left + span(q).right)));
    const edge = (q: Leaders[number]) => {
      if (near.has(q)) q.x = v.x + Math.min(most(q), Math.max(least(q), (q.x - v.x) / v.mpu)) * v.mpu;
    };
    const home = new Map(out.map((q) => [q, q.x]));
    // Several at one place by the edge have to share what room there is.
    for (const q of out) if (near.has(q) && ((home.get(q)! - v.x) / v.mpu > most(q) || (home.get(q)! - v.x) / v.mpu < least(q)) && out.some((o) => o.person !== q.person && home.get(o) === home.get(q))) q.large = 0;
    /** Banners that would cover each other step aside. Rome stands to the left where two share a place. */
    const settle = (list: Leaders): Leaders => {
      for (const q of list) q.x = home.get(q)!;
      const row = list.sort((a, b) => a.x - b.x || +(COMMANDERS[a.person]!.side !== REALMS[1]) - +(COMMANDERS[b.person]!.side !== REALMS[1]) || (a.person < b.person ? 1 : -1));
      row.forEach(edge);
      for (let n = 0; n < 24; n++, row.forEach(edge)) for (const [i, a] of row.entries()) for (const b of row.slice(i + 1)) {
        if (a.person === b.person) continue;
        const need = (span(a).right + span(b).left) * wide;
        const [dx, dy] = [b.x - a.x, Math.abs(b.y - a.y)];
        if (dx >= need || dy > BANNER.tall * leaderWide(Math.max(a.large, b.large)) * wide * blocks.lean) continue;
        a.x -= (need - dx) / 2;
        b.x += (need - dx) / 2;
      }
      return row;
    };
    const row = settle(out);
    // Who is not part of the event and would be pushed off to another place waits until the picture is nearer; the panel names him.
    const here = new Set(steps[at]?.there?.map((t) => t.who));
    const lost = row.filter((q) => !here.has(q.person) && Math.abs(q.x - home.get(q)!) > (span(q).left + span(q).right) * wide);
    return lost.length ? settle(row.filter((q) => !lost.includes(q))) : row;
  }

  // ---------- the picture
  let looksShown = looksNow();
  let due = false;
  const draw = () => {
    if (due) return;
    due = true;
    requestAnimationFrame(() => {
      due = false;
      paint();
    });
  };
  function paint(): void {
    const box = map.getBoundingClientRect();
    const k = Math.min(devicePixelRatio, 1920 / Math.max(1, box.width));
    const [w, h] = [Math.round(box.width * k), Math.round(box.height * k)];
    if (w < 2 || h < 2) return;
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
    const ctx = canvas.getContext("2d")!;
    const u = Math.min(w, h) / UNITS;
    const then = mapAt(at);
    const to = looksNow();
    const f = moving ? Math.min(1, (performance.now() - moving.began) / CROSSING) : 1;
    const soft = f * f * (3 - 2 * f);
    looksShown = moving ? Object.fromEntries(ids.map((c) => [c, to[c]!.map((v, i) => moving!.looks[c]![i]! + (v - moving!.looks[c]![i]!) * soft) as CityLook])) : to;
    const from = moving && JSON.stringify(moving.from) !== JSON.stringify(then) ? { then: moving.from, u: soft } : undefined;
    const m: Moment = { ...base, view, realms: { campaign: CAMPAIGN, then, alpha: 1, ...(from ? { from } : {}) }, cities: looksShown, leaders: leadersNow(soft, seen()) };
    drawFrame(ctx, assets, scene, m, u);
    for (const q of document.querySelectorAll<HTMLElement>("[data-stands]")) q.textContent = manFor(q.dataset.stands!);
    marks(ctx, u);
    setPins(k);
    if (f < 1) draw();
    else moving = null;
  }
  /** Rings that are the preview's, not the film's: where the event happens, a siege (dashed), what is chosen (blue). */
  function marks(ctx: CanvasRenderingContext2D, u: number): void {
    const ring = (p: [number, number], r: number, colour: string, dash: number[] = []) => {
      const [x, y] = blocks.px(p);
      ctx.save();
      ctx.setLineDash(dash.map((d) => d * u));
      for (const [w, c] of [[5, "rgba(8, 8, 13, 0.75)"], [2.2, colour]] as const) {
        ctx.lineWidth = w * u;
        ctx.strokeStyle = c;
        ctx.beginPath();
        ctx.arc(x, y, r * u, 0, 7);
        ctx.stroke();
      }
      ctx.restore();
      return [x, y] as const;
    };
    const write = (text: string, x: number, y: number, size: number) => {
      ctx.font = `700 ${size * u}px Cinzel`;
      ctx.textAlign = "center";
      ctx.lineWidth = 3.4 * u;
      ctx.strokeStyle = "rgba(12, 9, 10, 0.86)";
      ctx.fillStyle = "#fbf6e8";
      ctx.strokeText(text, x, y);
      ctx.fillText(text, x, y);
    };
    const s = stateNow();
    const place = steps[at]?.place;
    const small = blocks.townsShown.filter((t) => t.shown > 0.5);
    for (const t of small) {
      if (s.places[t.id]?.besieged) ring([t.x, t.y], 15, "#ff9a5a", [5, 4]);
      else if (t.id === place || steps[at]?.changes?.some((c) => c.place === t.id)) ring([t.x, t.y], 15, "#f1d79a");
    }
    for (const id of ids) {
      if (looksShown[id]![0] < 0.5) continue;
      if (s.places[id]?.besieged) ring(spotOf(id)!, 34, "#ff9a5a", [7, 5]);
      else if (id === place || steps[at]?.changes?.some((c) => c.place === id)) ring(spotOf(id)!, 34, "#f1d79a");
    }
    const p = place && !ids.includes(place) ? spotOf(place) : null;
    if (p) {
      const town = small.find((t) => t.id === place);
      const [x, y] = town ? blocks.px(p) : ring(p, 9, "#f1d79a");
      if (!town || town.named < 0.5) write(nameOf(place!), x, y + 25 * u, 13);
    }
    const spot = chosen?.spot ?? (chosen?.on.startsWith("places/") ? spotOf(chosen.on.slice(7)) : null);
    if (spot) ring(spot, chosen!.on === "map" ? 7 : 27, "#4aa0f0");
  }
  function setPins(k: number): void {
    pins.replaceChildren(...book.notes.filter((n) => n.spot).map((n) => {
      const [x, y] = blocks.px(n.spot!.at);
      const b = button("", () => open(n), { class: `pin${n.state === "draft" || n.state === "sent" ? "" : " done"}${writing.id === n.id ? " on" : ""}`, title: n.text, "aria-label": `Notiz: ${n.text}` });
      [b.style.left, b.style.top] = [`${x / k}px`, `${y / k}px`];
      return b;
    }));
  }

  // ---------- time
  function go(i: number): void {
    const to = Math.min(steps.length - 1, Math.max(-1, i));
    if (to === at) return;
    moving = matchMedia("(prefers-reduced-motion: reduce)").matches ? null : { from: mapAt(at), at, looks: looksShown, began: performance.now() };
    at = to;
    said = null;
    draw();
    show();
  }
  function jump(d: 1 | -1): void {
    stop();
    let i = at + d;
    while (i >= 0 && i < steps.length && !news[i]) i += d;
    if (i < steps.length) go(i);
  }
  function stop(): void {
    clearTimeout(timer);
    timer = 0;
    playing.textContent = "Abspielen";
  }
  function play(): void {
    if (at >= steps.length - 1) go(-1);
    playing.textContent = "Anhalten";
    const next = () => {
      go(at + 1);
      if (at >= steps.length - 1) return stop();
      timer = window.setTimeout(next, news[at] ? HOLD : STEP);
    };
    timer = window.setTimeout(next, 300);
  }
  slide.max = String(steps.length - 1);
  slide.addEventListener("input", () => (stop(), go(Number(slide.value))));
  const share = (i: number) => `${((i + 1) / steps.length) * 100}%`;
  let [written, roomy] = [-99, -99];
  steps.forEach((s, i) => {
    const year = Number.parseInt(s.date?.from ?? "");
    if (year && !steps.slice(0, i).some((x) => Number.parseInt(x.date?.from ?? "") === year) && ((i - written) / steps.length) * 100 > 3.4) {
      // On a narrow screen only the labels with room to spare stay.
      const tight = ((i - roomy) / steps.length) * 100 < 11;
      const y = el("span", tight ? { class: "tight" } : {}, String(year));
      if (!tight) roomy = i;
      y.style.left = share(i);
      ticks.append(y);
      written = i;
    }
    const holder = s.changes?.find((c) => c.holder)?.holder;
    const t = news[i] ? button("", () => (stop(), go(i)), { title: `${when(s)}: ${s.title}`, "aria-label": s.title, tabindex: "-1" }) : el("i", s.episodes.length ? { class: "has" } : {});
    if (news[i]) t.style.backgroundColor = holder ? colourOf(holder) : "#e0b070";
    t.style.left = share(i);
    ticks.append(t);
  });

  // ---------- the panel
  const choose = (to: typeof chosen) => {
    chosen = to;
    writing = { id: "", text: "" };
    said = null;
    draw();
    show();
  };
  const open = (n: Note) => {
    const i = steps.findIndex((s) => s.id === n.when);
    if (i !== at) go(i);
    chosen = { on: n.on, ...(n.spot ? { spot: n.spot.at } : {}) };
    writing = n.state === "draft" ? { id: n.id, text: n.text } : { id: "", text: "" };
    draw();
    show();
  };
  async function step(s: NoteStep, done?: string): Promise<void> {
    try {
      const r = await store.step(s);
      book = r.book;
      said = r.said ?? done ? { text: r.said ?? done! } : null;
      if ("put" in s || "drop" in s) writing = { id: "", text: "" };
    } catch (e) {
      said = { text: `Nicht gespeichert: ${(e as Error).message}`, bad: true };
    }
    draw();
    show();
  }
  const eventLink = (s: Step) => button(`${when(s)}: ${s.title}`, () => (stop(), go(steps.indexOf(s))), { class: "link" });
  const holderLine = (h: Pick<Held, "holder" | "kind">) => {
    const d = el("span", { class: "dot" });
    d.style.background = colourOf(h.holder);
    return el("span", {}, d, nameOf(h.holder) + KIND[h.kind]);
  };
  const factList = (list: readonly string[]) => el("ul", {}, ...list.map((f) => el("li", { title: f }, facts[f]?.claim ?? f, " ", facts[f]?.supported ? el("span", { class: "good" }, "✓ geprüft") : el("span", { class: "bad" }, "noch nicht geprüft"))));
  const changeText = (c: NonNullable<Step["changes"]>[number]) => {
    const id = (c.place ?? c.area)!;
    return el("li", {}, button(nameOf(id), () => choose({ on: `${c.place ? "places" : "areas"}/${id}` }), { class: "link" }), ": ", c.holder ? holderLine({ holder: c.holder, kind: c.kind ?? "ruled" }) : "", c.besieged === true ? " wird belagert" : c.besieged === false ? " nicht mehr belagert" : "");
  };

  /** One line per commander: where he was last seen, or that his spot is not known. */
  /** For how many soldiers one man of the picture stands: more where the land is tight, so it follows the view. */
  const manFor = (who: string): string => {
    const a = blocks.armies.find((q) => q.person === who);
    return a?.why ? "In diesem Ausschnitt ist neben dem Ort kein Platz für seine Männer; näher heran stehen sie da." : `Ein Mann auf der Karte steht für ${(a?.per ?? 1000).toLocaleString("de-DE")}.`;
  };
  const stands = (who: string) => el("span", { "data-stands": who }, manFor(who));
  /** The men with him, in words. */
  const menOf = (who: string): string => {
    const a = armiesAt(world, at)[who];
    return [a?.foot && `${a.foot.toLocaleString("de-DE")} zu Fuß`, a?.horse && `${a.horse.toLocaleString("de-DE")} Reiter`].filter(Boolean).join(", ");
  };
  const seenLine = (who: string, s: ReturnType<typeof seenAt>[string]) => el("li", {}, button(nameOf(who), () => choose({ on: `people/${who}` }), { class: "link" }), `: ${nameOf(s.place)}`,
    !spotOf(s.place) ? el("span", { class: "dim" }, ", keine genaue Stelle, darum nicht auf der Karte") : world.places[s.place]?.guess ? el("span", { class: "dim", title: world.places[s.place]!.guess! }, ", Stelle ungefähr") : "",
    menOf(who) ? `, ${menOf(who)}` : "",
    s.index === at ? "" : el("span", { class: "dim" }, `, zuletzt ${when(steps[s.index])}`));
  function whoIsWhere(): Kid[] {
    const all = Object.entries(seenAt(world, at)).sort((a, b) => b[1].index - a[1].index);
    const on = standing(at);
    const near = all.filter(([who, s]) => s.index === at || on.has(who));
    const rest = all.filter((x) => !near.includes(x));
    return all.length ? [el("h2", {}, "Wer wo steht"), el("ul", {}, ...near.map(([who, s]) => seenLine(who, s))), rest.length > 0 && el("details", {}, el("summary", {}, `${rest.length} weitere, wo sie zuletzt waren`), el("ul", {}, ...rest.map(([who, s]) => seenLine(who, s))))] : [];
  }
  function aboutPerson(who: string): Kid[] {
    const s = seenAt(world, at)[who];
    const army = armiesAt(world, at)[who];
    const stops = steps.filter((e) => e.place && e.there?.some((t) => t.who === who));
    return [
      el("h1", {}, nameOf(who)),
      s ? el("ul", {}, seenLine(who, s)) : el("p", { class: "dim" }, "Bis hierher sagt kein Ereignis, wo er stand."),
      el("p", { class: "dim" }, "Er steht am Ort des letzten Ereignisses, bei dem er selbst dabei war. Den Weg dazwischen zeigt die Karte nicht. Schweigt die Geschichte länger als drei Jahre über ihn oder ganz, verschwindet er."),
      s && world.places[s.place]?.guess && el("details", {}, el("summary", {}, "Warum die Stelle ungefähr ist (englisch)"), el("p", { class: "dim" }, world.places[s.place]!.guess!)),
      s && el("h2", {}, "Fakten"),
      s && factList(s.facts),
      army && el("h2", {}, "Seine Männer"),
      army && el("p", {}, `Rund ${menOf(who)}. `, stands(who), ` Auf welcher Seite des Ortes sie stehen, sagt nichts über ihre wirkliche Stellung.`),
      army && factList(army.facts),
      stops.length > 0 && el("div", {}, el("h2", {}, "Verlauf"), el("ul", {}, ...stops.map((e) => el("li", {}, eventLink(e), el("div", { class: "dim" }, nameOf(e.place!)))))),
    ];
  }

  function aboutEvent(): Kid[] {
    const s = steps[at];
    if (!s) return [el("h1", {}, "Vor dem ersten Ereignis"), el("p", {}, "So beginnt die Geschichte. Zieh den Regler oder drück auf Abspielen. Ein Klick auf eine Stadt, ein Gebiet oder eine freie Stelle zeigt, was dahinter steht.")];
    return [
      el("h1", {}, s.title),
      el("p", { class: "dim" }, `${when(s)} · ${s.episodes.length ? s.episodes.map((e) => `Folge ${e.number}, ${e.title}`).join(" · ") : "noch in keiner Folge"}`),
      el("h2", {}, "Auf der Karte ändert sich"),
      s.changes?.length ? el("ul", {}, ...s.changes.map(changeText)) : el("p", { class: "dim" }, "Nichts."),
      s.place && !ids.includes(s.place) && !spotOf(s.place) && el("p", { class: "dim" }, `Ort: ${nameOf(s.place)}, seine Lage ist noch nicht eingetragen.`),
      ...whoIsWhere(),
      el("h2", {}, "Fakten"),
      s.facts.length ? factList(s.facts) : el("p", { class: "dim" }, "Keiner."),
    ];
  }
  function aboutThing(on: string): Kid[] {
    const [kind, id] = on.split("/") as ["places" | "areas", string];
    const h = stateNow()[kind][id];
    const past = historyOf(world, kind === "places" ? { place: id } : { area: id });
    const begins = kind === "places" ? world.places[id]?.begins : areas.get(id)?.begins;
    const area = areas.get(id);
    const since = h?.since && steps.find((s) => s.id === h.since);
    const own = (book.shows ?? []).find((s) => s.after === steps[at]?.id && id in s.show);
    const pick = el("select", { "aria-label": "Was der Zuschauer sieht" }, ...CITY_SHOWS.map((s) => el("option", { value: s }, LOOK_NAMES[s])));
    pick.value = showsNow()[id] ?? "hidden";
    pick.addEventListener("change", () => void step({ show: { after: steps[at]!.id, show: { [id]: pick.value as "lit" }, saved: new Date().toISOString() } }));
    return [
      el("h1", {}, nameOf(id)),
      h ? el("p", {}, "Gehört: ", holderLine(h), h.besieged ? el("b", {}, ", belagert") : "") : el("p", { class: "dim" }, "Kein Faktum sagt bisher, wem es gehört."),
      h && el("p", { class: "dim" }, "Seit: ", since ? eventLink(since) : "Beginn der Geschichte"),
      kind === "places" && ids.includes(id) && el("div", {},
        el("h2", {}, "Was der Zuschauer ab hier sieht"),
        at < 0 ? el("p", { class: "dim" }, "Wähl zuerst ein Ereignis.") : el("div", { class: "row" }, pick, own && button("Zurück zum Vorschlag", () => void step({ unshow: { after: steps[at]!.id, city: id } }))),
        el("p", { class: "dim" }, "Gilt ab diesem Ereignis, bis du es änderst. Wem die Stadt gehört, ändern nur Fakten.")),
      past.length > 0 && el("div", {}, el("h2", {}, "Verlauf"), el("ul", {}, ...past.map(({ step: s, change: c }) => el("li", {}, eventLink(s), el("br"), c.holder ? holderLine({ holder: c.holder, kind: c.kind ?? "ruled" }) : "", c.besieged ? " Belagerung" : "")))),
      el("h2", {}, "Fakten"),
      (h?.facts.length ?? 0) > 0 ? factList(h!.facts) : el("p", { class: "dim" }, begins?.assume ? `Annahme (englisch): ${begins.assume}` : "Noch keiner."),
      area?.open && el("div", {}, el("h2", {}, "Fehlt noch"), el("p", {}, area.open)),
      area && el("details", {}, el("summary", {}, "Warum die Fläche so aussieht (englisch)"), el("p", { class: "dim" }, area.why)),
    ];
  }
  function noteBox(): Kid[] {
    const area = el("textarea", { placeholder: chosen ? "Was soll hier anders sein?" : "Was soll an diesem Punkt der Geschichte anders sein?", "aria-label": "Notiz an den Agenten" });
    area.value = writing.text;
    const save = button("Notiz speichern", () => {
      const was = book.notes.find((n) => n.id === writing.id);
      const saved = new Date().toISOString();
      const spot = chosen?.spot ?? (chosen?.on.startsWith("places/") ? spotOf(chosen.on.slice(7)) : null);
      void step({ put: { id: was?.id ?? `n${Date.now().toString(36)}`, on: chosen?.on ?? "map", when: was?.when ?? steps[at]?.id ?? "beginn", ...(spot ? { spot: { stage: ground, at: [Math.round(spot[0]), Math.round(spot[1])] } } : {}), text: area.value.trim(), state: "draft", saved } }, "Gespeichert als Entwurf.");
    }, { class: "main" });
    const ready = () => (save.disabled = !area.value.trim());
    area.addEventListener("input", () => ((writing.text = area.value), ready()));
    ready();
    const h = chosen && chosen.on !== "map" && !chosen.on.startsWith("people/") ? stateNow()[chosen.on.split("/")[0] as "places"][chosen.on.split("/")[1]!] : null;
    return [
      el("h2", {}, chosen?.on === "map" ? "Notiz an dieser Stelle" : chosen ? `Notiz zu ${nameOf(chosen.on.split("/")[1]!)}` : "Notiz zu diesem Ereignis"),
      area,
      el("div", { class: "row" }, save, h && button("Das stimmt nicht", () => {
        area.value = writing.text = `${nameOf(chosen!.on.split("/")[1]!)} gehört hier nicht ${nameOf(h.holder)}, sondern `;
        ready();
        area.focus();
      }), writing.id !== "" && button("Löschen", () => void step({ drop: writing.id }))),
      said && el("p", { class: said.bad ? "bad" : "good", role: "status" }, ...(/^(.*?)(https:\S+)$/.exec(said.text)?.slice(1).map((t) => (t.startsWith("https:") ? el("a", { href: t, target: "_blank", rel: "noopener" }, t) : t)) ?? [said.text])),
    ];
  }
  function overview(): Kid[] {
    const drafts = book.notes.filter((n) => n.state === "draft").length;
    const looks = showsNow();
    const shows = (book.shows ?? []).length;
    return [
      el("h2", {}, `Deine Notizen (${book.notes.length})`),
      book.notes.length ? el("ul", {}, ...book.notes.map((n) => el("li", {}, button(n.text.length > 90 ? `${n.text.slice(0, 90)} …` : n.text, () => open(n), { class: "link" }), el("div", { class: "dim" }, `${STATES[n.state]} · ${steps.find((s) => s.id === n.when)?.title ?? "Beginn"}`), n.answer && el("div", {}, n.answer.text)))) : el("p", { class: "dim" }, "Noch keine."),
      (drafts > 0 || shows > 0) && el("div", { class: "row" }, button(drafts ? `${drafts} ${drafts === 1 ? "Entwurf" : "Entwürfe"} an den Agenten schicken` : "Sichtbarkeit an den Agenten schicken", () => void step({ send: true }), { class: "main" })),
      el("h2", {}, "Städte"),
      el("ul", {}, ...ids.map((c) => el("li", {}, button(nameOf(c), () => choose({ on: `places/${c}` }), { class: "link" }), el("span", { class: "dim" }, ` · ${LOOK_NAMES[looks[c]!]}`)))),
      el("details", {}, el("summary", {}, "Was die Karte noch nicht weiß"), el("ul", {}, ...realms.areas.filter((a) => a.open).map((a) => el("li", {}, button(a.name ?? a.id, () => choose({ on: `areas/${a.id}` }), { class: "link" }), el("div", { class: "dim" }, a.open!))))),
      el("p", { class: "dim" }, "Lage der Orte: Pleiades (pleiades.stoa.org), CC BY 3.0."),
    ];
  }
  function show(): void {
    const s = steps[at];
    slide.value = String(at);
    slide.setAttribute("aria-valuetext", s ? `${when(s)}: ${s.title}` : "Vor dem ersten Ereignis");
    // Back leads to the beginning at last; forward to nothing where no later event changes the map.
    before.disabled = at < 0;
    after.disabled = !news.some((n, i) => n && i > at);
    count.textContent = `Ereignis ${at + 1} von ${steps.length}`;
    nowBox.replaceChildren(el("b", {}, when(s)), s?.title ?? "Die Karte, bevor die Geschichte beginnt");
    const thing = chosen && chosen.on !== "map";
    side.replaceChildren(...[
      chosen && button("← Zum Ereignis", () => choose(null), { class: "link" }),
      ...(thing ? (chosen!.on.startsWith("people/") ? aboutPerson(chosen!.on.slice(7)) : aboutThing(chosen!.on)) : chosen ? [el("h1", {}, "Freie Stelle auf der Karte")] : aboutEvent()),
      ...noteBox(),
      ...(chosen ? [] : overview()),
    ].filter((k): k is Node => !!k));
  }

  // ---------- pointer and keys
  const pixel = (e: { clientX: number; clientY: number }) => {
    const r = canvas.getBoundingClientRect();
    const k = canvas.width / r.width;
    return [(e.clientX - r.left) * k, (e.clientY - r.top) * k] as const;
  };
  function pickAt(x: number, y: number): typeof chosen {
    const u = Math.min(canvas.width, canvas.height) / UNITS;
    // The nearest of the banners under the pointer: they stand in front of everything.
    const face = blocks.headsShown.filter((q) => q.l.alpha > 0.5 && x > q.box[0] && x < q.box[2] && y < q.box[3] && y > q.box[1]).sort((a, b) => b.box[3] - a.box[3])[0];
    if (face) return { on: `people/${face.l.person}` };
    const near = (stage.places ?? []).filter((p) => (looksShown[p.id]?.[0] ?? 0) > 0.5).map((p) => ({ id: p.id, d: Math.hypot(blocks.px([p.x, p.y])[0] - x, blocks.px([p.x, p.y])[1] - y) })).sort((a, b) => a.d - b.d)[0];
    if (near && near.d < 32 * u) return { on: `places/${near.id}` };
    const town = blocks.townsShown.filter((t) => t.shown > 0.5).map((t) => ({ id: t.id, d: Math.hypot(blocks.px([t.x, t.y])[0] - x, blocks.px([t.x, t.y])[1] - y) })).sort((a, b) => a.d - b.d)[0];
    if (town && town.d < 13 * u) return { on: `places/${town.id}` };
    const spot = blocks.ground(x, y);
    const area = blocks.areaAt(CAMPAIGN, mapAt(at), ...spot);
    return { on: area ? `areas/${area}` : "map", spot };
  }
  let drag: { x: number; y: number; far: boolean } | null = null;
  canvas.addEventListener("pointerdown", (e) => {
    drag = { x: e.clientX, y: e.clientY, far: false };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag || (!drag.far && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4)) return;
    const unit = Math.min(canvas.clientWidth, canvas.clientHeight) / UNITS;
    const now = seen();
    view = { ...view, x: now.x - ((e.clientX - drag.x) / unit) * now.mpu, y: now.y + ((e.clientY - drag.y) / unit) * now.mpu * blocks.lean };
    drag = { x: e.clientX, y: e.clientY, far: true };
    canvas.classList.add("dragging");
    draw();
  });
  canvas.addEventListener("pointerup", (e) => {
    if (drag && !drag.far) choose(pickAt(...pixel(e)));
    drag = null;
    canvas.classList.remove("dragging");
  });
  canvas.addEventListener("pointercancel", () => (drag = null));
  const near = (by: number) => {
    view = zoomed({ ...seen(), mpu: view.mpu }, stage.box, by, 0, 0, 0);
    draw();
  };
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const r = canvas.getBoundingClientRect();
    const unit = Math.min(r.width, r.height) / UNITS;
    view = zoomed({ ...seen(), mpu: view.mpu }, stage.box, e.deltaY, e.deltaMode, (e.clientX - r.left - r.width / 2) / unit, ((e.clientY - r.top - r.height / 2) / unit) * blocks.lean);
    draw();
  }, { passive: false });
  addEventListener("keydown", (e) => {
    if ((e.target as HTMLElement).closest("input,textarea,select,button")) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      stop();
      const d = e.key === "ArrowRight" ? 1 : -1;
      if (e.shiftKey) jump(d);
      else go(at + d);
    } else if (e.key === " ") {
      e.preventDefault();
      if (timer) stop();
      else play();
    } else if (e.key === "Escape") choose(null);
  });
  new ResizeObserver(draw).observe(map);
  show();
  paint();
  wait.remove();
  map.inert = time.inert = false;
}
