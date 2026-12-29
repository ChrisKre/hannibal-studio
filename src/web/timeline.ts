/**
 * The editor's timeline (#255, #391). A strip shows the whole scene, hatched where the film shows another scene, and
 * carries the slider. Below it, the part being worked on: the spoken sentences, the camera, and then everything else in
 * folds by whose it is, with bars for what the units of a fight do. Unless asked for everything, it shows what happens in
 * the sentence spoken now.
 *
 * Click a sentence or an empty spot to go there, a name to select the thing, a key to select it and go there; drag a key
 * or a bar's end to retime it, or the bar of a deed to have it earlier or later. Zoom with the buttons or Ctrl and the wheel; scroll sideways. "ganz" shows the whole scene
 * at any length (#386). The page owns the scene; this only draws and reports.
 */
import type { Deed } from "../scene/deeds.ts";
import type { BeatTime } from "../scene/model.ts";
import { OWNERS } from "../scene/settings.ts";
import { movable, type Obj } from "../studio/inspect.ts";
import { DEED, SIDES } from "../studio/names.ts";
import { button, el } from "./dom.ts";
import { KITS } from "../kits/index.ts";

export type Span = readonly [number, number];
export interface TimelineHooks {
  seek(second: number): void;
  select(target: string): void;
  /** A second in the owner's words. */
  clock(second: number): string;
  /** A key or a bar end dragged to another second. */
  retime(o: Obj, field: string, second: number): void;
  /** What of a bar of a fight can be pulled, and that it was: by so many seconds, the whole of it or one end. */
  hold(target: string, d: Deed): { move: boolean; start: boolean; end: boolean };
  pulled(target: string, d: Deed, part: "move" | "start" | "end", by: number): void;
  /** Which groups stand somewhere on the map between two seconds, as targets. */
  present(from: number, to: number): Set<string>;
}

const CSS = `
#film{position:relative;height:18px;margin:0 14px 7px 218px;border-radius:3px;background:repeating-linear-gradient(135deg,#1b130d 0 5px,#33251a 5px 10px)}
#film i{position:absolute;top:0;bottom:0;background:#6b4e37;border-radius:2px}
#film u{position:absolute;top:-2px;bottom:-2px;border:2px solid #e39b3d;border-radius:4px;box-sizing:border-box;pointer-events:none}
#film input{position:absolute;inset:0;width:calc(100% + 2px);left:-1px;height:100%;margin:0;appearance:none;background:none;cursor:pointer}
#film input::-webkit-slider-thumb{appearance:none;width:3px;height:26px;background:#6fb0ff;border-radius:1px}
#film input::-moz-range-thumb{width:3px;height:24px;border:0;background:#6fb0ff;border-radius:1px}
#timeline{height:clamp(150px,26vh,330px);display:flex;flex-direction:column;border-top:1px solid #4d3a2a;font-size:12px;color:#b7a486}
#timeline .head{display:flex;gap:6px;align-items:center;padding:4px 10px;border-bottom:1px solid #3b2a1e}
#timeline .head label{display:flex;gap:5px;align-items:center;margin-left:8px;cursor:pointer}
#timeline .scroll{flex:1;overflow:auto;position:relative}
#timeline .line{display:flex;width:max-content;min-width:100%;height:22px;border-bottom:1px solid #2e2218;position:relative}
#timeline .line.sel{background:#4a321c}
#timeline .name{position:sticky;left:0;z-index:2;width:210px;min-width:210px;background:#241a12;padding:2px 6px 0 10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;box-sizing:border-box;border-right:1px solid #3b2a1e;color:#d8c8a8}
#timeline .line.in .name{padding-left:22px}
#timeline .fold .name{color:#efe3ca;font-weight:600}
#timeline .line.sel .name{background:#5a3a22;color:#fff}
#timeline .lane{position:relative;flex:none;margin-left:8px}
#timeline .line.ruler{position:sticky;top:0;z-index:3;height:24px;background:#241a12}
#timeline .beat{position:absolute;top:2px;height:19px;border-radius:4px;background:#59432f;color:#f3e6cc;padding:0 7px;line-height:19px;white-space:nowrap;overflow:clip;box-sizing:border-box;border-right:1px solid #241a12;cursor:pointer}
/* A long bar that begins before the window keeps its words in sight. */
#timeline :is(.deed,.beat) span{position:sticky;left:224px}
#timeline .beat.now{background:#8a5a2b}
#timeline .bar{position:absolute;top:5px;height:12px;background:#7a5a36;border-radius:3px}
#timeline .bar.locked{background:#a07a3a}
#timeline .deed{position:absolute;top:2px;height:18px;border-radius:4px;box-sizing:border-box;padding:0 6px;line-height:18px;color:#fff;white-space:nowrap;overflow:clip;cursor:pointer;border-right:1px solid #1c140f}
.deed.stand{background:#6d5a35}.deed.land,.deed.march{background:#3a7a50}.deed.attack{background:#a85a2a}.deed.fight{background:#9c4030}.deed.push{background:#a85a2a}.deed.give{background:#44719a}.deed.flee{background:#6a5f96}
#timeline .deed.free{cursor:grab;touch-action:none}
#timeline .grip{position:absolute;top:0;bottom:0;width:7px;cursor:ew-resize;touch-action:none;background:#fff5}
#timeline .grip.first{left:0}#timeline .grip.last{right:0}
#timeline .end{position:absolute;top:3px;width:7px;height:16px;margin-left:-3px;cursor:ew-resize;touch-action:none}
#timeline .key{position:absolute;top:6px;width:9px;height:9px;margin-left:-5px;background:#e0b070;transform:rotate(45deg);cursor:ew-resize;touch-action:none}
#timeline .key.fixed{cursor:pointer}
#timeline .key.locked{background:#ffd27a;outline:1px solid #fff2c0}
#timeline .key.sel{background:#fff;outline:1px solid #ffd27a}
#timeline .now-line{position:absolute;top:0;width:2px;margin-left:-1px;background:#6fb0ff;z-index:1;pointer-events:none}
#timeline .off{position:absolute;top:0;pointer-events:none;background:repeating-linear-gradient(135deg,#0006 0 5px,#0000 5px 10px)}
`;

/** Layers whose objects are keys of one list, drawn as one track. */
const ONE_TRACK: Record<string, string> = { camera: "Kamera", time: "Licht", moods: "Stimmungen", realms: "Reiche", cities: "Städte", troops: "Aussehen der Truppen", places: "Orte" };
/** The folds that are not somebody's troops, in their order. */
const FOLDS: Record<string, string> = { battles: "Gefechte", texts: "Schrift", signs: "Zeichen", look: "Karte und Licht", sounds: "Töne" };
const FOLD_OF: Record<string, string> = { battles: "battles", fights: "battles", texts: "texts", signs: "signs", ...Object.fromEntries(KITS.map((k) => [k.list, k.of_a_fight ? "battles" : "signs"])), time: "look", moods: "look", realms: "look", cities: "look", troops: "look", grows: "look", spotlights: "look", sounds: "sounds" };
const foldName = (fold: string) => FOLDS[fold] ?? (fold === "neutral" ? "Ohne Seite" : (SIDES[fold] ?? fold));

export interface Track {
  name: string;
  /** Its id, for the tooltip. */
  id: string;
  /** The object the name selects (the first key of a keyed list). */
  target: string;
  /** Whose it is, or what kind: tracks of one fold stand together. "" for the camera. */
  fold: string;
  marks: { o: Obj; field: string; second: number; locked: boolean }[];
  bars: { o: Obj; from: number; to: number; locked: boolean }[];
  deeds: Deed[];
}

/** The tracks of a scene's objects: the camera first, then by fold, a unit of a fight below its group; pure, for the page and the tests. */
export function tracks(objs: Obj[]): Track[] {
  const out: Track[] = [];
  const shared = new Map<string, Track>();
  for (const o of objs) {
    if (o.layer === "places") continue;
    const fold = o.layer === "camera" ? "" : (FOLD_OF[o.layer] ?? o.side ?? "neutral");
    const one = ONE_TRACK[o.layer];
    let tr = one ? shared.get(o.layer) : undefined;
    if (!tr) {
      tr = { name: one ?? o.label, id: one ? "" : o.id, target: o.target, fold, marks: [], bars: [], deeds: o.deeds ?? [] };
      if (one) shared.set(o.layer, tr);
      // Units stand below the group they fight for.
      const at = o.of ? out.findLastIndex((x) => x.target === o.of || objs.find((q) => q.target === x.target)?.of === o.of) : -1;
      if (at >= 0) out.splice(at + 1, 0, tr);
      else out.push(tr);
    }
    const span = ["from", o.layer === "battles" ? "until" : "to"].map((f) => o.times.find((w) => w.field === f)?.second ?? null);
    const [from, to] = span;
    if (from != null && to != null) tr.bars.push({ o, from, to, locked: !!o.locked });
    for (const w of o.times) if (w.second !== null && !(from != null && to != null && (w.field === "from" || w.second === to))) tr.marks.push({ o, field: w.field, second: w.second, locked: !!o.locked });
  }
  const order = ["", ...[...OWNERS].sort(), ...new Set(out.map((x) => x.fold)), "neutral"].filter((x) => !(x in FOLDS)).concat(Object.keys(FOLDS));
  return out.map((x, i) => [x, order.indexOf(x.fold), i] as const).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(([x]) => x);
}

/** Pixels left of second 0: a track's name and the gap after it. */
const LEFT = 218;
/** Pixels kept free after the last second. */
const RIGHT = 14;
/** Pixels a second that show the whole scene in a window this wide. */
export const fitting = (width: number, seconds: number) => Math.max(0.01, (width - LEFT - RIGHT) / Math.max(1, seconds));
/** A longer scene opens with this many seconds in the window; a shorter one whole. */
const WINDOW = 80;

export function mountTimeline(host: HTMLElement, hooks: TimelineHooks) {
  document.head.append(el("style", {}, CSS));
  let pps = 0; // pixels a second
  let whole = true; // the whole scene is shown, also after the window or the scene changes
  let opened = false;
  let seconds = 1;
  let beats: BeatTime[] = [];
  let objs: Obj[] = [];
  let selected: string | null = null;
  let shown: Span[] = [];
  let t = 0;
  /** The sentence the rows were chosen for. */
  let sentence: BeatTime | undefined;
  /** Folds the owner opened or closed by hand. */
  const folds = new Map<string, boolean>();
  const scroll = el("div", { class: "scroll" });
  const now = el("div", { class: "now-line" });
  const film = el("div", { id: "film" });
  const slider = el("input", { type: "range", min: "0", step: "0.01", value: "0", "aria-label": "Stelle in der Szene" });
  const box = el("u", {});
  const all = el("input", { type: "checkbox" });
  const extra = el("span", { style: "margin-left:auto;display:flex;gap:6px;align-items:center" });
  host.append(
    el(
      "div",
      { class: "head" },
      button("−", () => zoom(1 / 1.5), { class: "mini", title: "Mehr von der Szene zeigen" }),
      button("+", () => zoom(1.5), { class: "mini", title: "Näher heran (Strg+Mausrad)" }),
      button("ganz", () => ((whole = true), draw()), { class: "mini", title: "Die ganze Szene" }),
      el("label", { title: "Sonst steht hier nur, was im gesprochenen Satz geschieht" }, all, "alles zeigen"),
      extra,
    ),
    scroll,
  );
  const x = (s: number) => s * pps;
  const fitWidth = () => fitting(scroll.clientWidth, seconds);
  const beatAt = (s: number) => beats.find((b) => s < b.end) ?? beats.at(-1);

  /** A handle is held: drawing anew would take it out of the hand and lose the pull, so that waits until it is let go. */
  let held = false;
  let late = false;
  const letGo = () => {
    held = false;
    if (late) draw();
  };

  const drag = (h: HTMLElement, onDrop: (second: number) => void, onClick: () => void) => {
    h.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      h.setPointerCapture(e.pointerId);
      held = true;
      const left0 = parseFloat(h.style.left);
      const move = (ev: PointerEvent) => {
        h.style.left = `${Math.max(0, Math.min(x(seconds), left0 + ev.clientX - e.clientX))}px`;
        says(ev, hooks.clock(parseFloat(h.style.left) / pps));
      };
      const up = (ev: PointerEvent) => {
        for (const [k, f] of [["pointermove", move], ["pointerup", up], ["pointercancel", up]] as const) h.removeEventListener(k, f);
        says(ev, null);
        if (ev.type === "pointercancel") late = true;
        else if (Math.abs(ev.clientX - e.clientX) > 2) onDrop(Math.max(0, Math.min(seconds, parseFloat(h.style.left) / pps)));
        else onClick();
        letGo();
      };
      for (const [k, f] of [["pointermove", move], ["pointerup", up], ["pointercancel", up]] as const) h.addEventListener(k, f);
    });
  };

  /** The click that follows a pull means nothing. The next press ends that, wherever it is: after a pull the bars are new, and no click comes. */
  let wasPulled = false;
  scroll.addEventListener("pointerdown", () => (wasPulled = false), true);
  /** The new second, beside the hand that pulls. */
  const badge = el("div", { class: "badge", hidden: "" });
  document.body.append(badge);
  const says = (e: PointerEvent, text: string | null) => {
    badge.hidden = text === null;
    badge.textContent = text ?? "";
    [badge.style.left, badge.style.top] = [`${Math.min(e.clientX + 12, innerWidth - badge.offsetWidth - 8)}px`, `${e.clientY - 34}px`];
  };
  /** Pulls a bar of a fight, or one of its ends; tells by how many seconds. */
  const pull = (h: HTMLElement, bar: HTMLElement, d: Deed, part: "move" | "start" | "end", onDrop: (by: number) => void) => {
    h.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      h.setPointerCapture(e.pointerId);
      held = true;
      const [left, width] = [parseFloat(bar.style.left), parseFloat(bar.style.width)];
      let by = 0;
      const move = (ev: PointerEvent) => {
        by = ev.clientX - e.clientX;
        if (Math.abs(by) < 3) by = 0;
        if (part !== "end") bar.style.left = `${left + by}px`;
        if (part !== "move") bar.style.width = `${Math.max(4, part === "end" ? width + by : width - by)}px`;
        const [from, to] = [d.from + by / pps, d.to + by / pps].map(hooks.clock) as [string, string];
        says(ev, by ? (part === "start" ? `ab ${from}` : part === "end" ? `bis ${to}` : `${from} bis ${to}`) : null);
      };
      const up = (ev: PointerEvent) => {
        for (const [k, f] of [["pointermove", move], ["pointerup", up], ["pointercancel", up]] as const) h.removeEventListener(k, f);
        says(ev, null);
        if (by) {
          wasPulled = true;
          if (ev.type === "pointerup") onDrop(by / pps);
          else late = true;
        }
        letGo();
      };
      for (const [k, f] of [["pointermove", move], ["pointerup", up], ["pointercancel", up]] as const) h.addEventListener(k, f);
    });
  };

  /** What happens in the sentence spoken now: something of the track lies in it, or its group stands on the map. */
  const inSentence = (tr: Track, there: Set<string>) => {
    if (all.checked || !sentence) return true;
    const [a, b] = [sentence.start, sentence.end];
    const isSelected = tr.target === selected || tr.marks.some((m) => m.o.target === selected);
    if (tr.fold === "look") return isSelected || tr.marks.some((m) => m.second >= a && m.second < b) || tr.bars.some((q) => q.from < b && q.to > a);
    return isSelected || there.has(tr.target) || tr.deeds.some((q) => q.from < b && q.to > a) || tr.bars.some((q) => q.from < b && q.to > a) || (!tr.target.startsWith("groups/") && tr.marks.some((m) => m.second >= a && m.second < b));
  };

  const lane = (W: string, ...kids: Node[]) => {
    const d = el("div", { class: "lane", style: `width:${W}` }, ...kids);
    d.addEventListener("click", (e) => e.target === d && hooks.seek(e.offsetX / pps));
    return d;
  };
  const rowOf = (tr: Track, W: string, inside: boolean) => {
    const things: HTMLElement[] = [];
    for (const d of tr.deeds) {
      const b = el("div", { class: `deed ${d.do}`, style: `left:${x(d.from)}px;width:${Math.max(2, x(d.to - d.from))}px`, title: `${tr.name}: ${DEED[d.do]}` }, el("span", {}, x(d.to - d.from) > 24 ? DEED[d.do] : ""));
      b.addEventListener("click", () => {
        if (wasPulled) return;
        hooks.select(tr.target);
        hooks.seek(d.from + 0.01);
      });
      const hold = hooks.hold(tr.target, d);
      if (hold.move) {
        b.classList.add("free");
        b.title += ": ziehen macht es früher oder später";
        pull(b, b, d, "move", (by) => hooks.pulled(tr.target, d, "move", by));
      }
      for (const part of ["start", "end"] as const) {
        if (!hold[part]) continue;
        const h = el("i", { class: `grip ${part === "start" ? "first" : "last"}`, title: part === "start" ? "Anfang ziehen" : d.do === "march" ? "Ankunft ziehen: Der Marsch verschiebt sich, das Tempo bleibt" : "Ende ziehen" });
        pull(h, b, d, part, (by) => hooks.pulled(tr.target, d, part, by));
        b.append(h);
      }
      things.push(b);
    }
    for (const b of tr.bars) {
      const bar = el("div", { class: `bar${b.locked ? " locked" : ""}`, style: `left:${x(b.from)}px;width:${Math.max(2, x(b.to - b.from))}px`, title: b.o.label });
      bar.addEventListener("click", () => hooks.select(b.o.target));
      things.push(bar);
      for (const [field, s] of [["from", b.from], [b.o.layer === "battles" ? "until" : "to", b.to]] as const) {
        if (!b.o.times.some((w) => w.field === field)) continue;
        const h = el("div", { class: "end", style: `left:${x(s)}px`, title: field === "from" ? "Anfang: ziehen zum Verschieben" : "Ende: ziehen zum Verschieben" });
        drag(h, (second) => hooks.retime(b.o, field, second), () => hooks.select(b.o.target));
        things.push(h);
      }
    }
    for (const m of tr.marks) {
      const free = movable(m.field);
      const k = el("div", { class: `key${free ? "" : " fixed"}${m.locked ? " locked" : ""}${m.o.target === selected ? " sel" : ""}`, style: `left:${x(m.second)}px`, title: `${m.o.label}${free ? ": ziehen zum Verschieben" : ""}`, "data-target": m.o.target, "data-field": m.field });
      const go = () => {
        hooks.select(m.o.target);
        hooks.seek(m.second);
      };
      if (free) drag(k, (second) => hooks.retime(m.o, m.field, second), go);
      else k.addEventListener("click", go);
      things.push(k);
    }
    const name = el("div", { class: "name", title: `${tr.name}${tr.id ? ` · ${tr.id}` : ""}` }, tr.name);
    name.addEventListener("click", () => hooks.select(tr.target));
    const sel = selected !== null && (tr.target === selected || tr.marks.some((m) => m.o.target === selected));
    return el("div", { class: `line${sel ? " sel" : ""}${inside ? " in" : ""}`, "data-track": tr.target }, name, lane(W, ...things));
  };

  const draw = () => {
    late = held;
    if (held) return;
    if (!opened && scroll.clientWidth && beats.length) {
      opened = true;
      if (seconds > 1.25 * WINDOW) [whole, pps] = [false, (scroll.clientWidth - LEFT - RIGHT) / WINDOW];
    }
    if (whole) pps = fitWidth();
    sentence = beatAt(t);
    const W = `${Math.floor(x(seconds)) + RIGHT}px`;
    const words = beats.map((b) => {
      const d = el("div", { class: `beat${b === sentence ? " now" : ""}`, style: `left:${x(b.start)}px;width:${x(b.end - b.start)}px`, title: b.text }, el("span", {}, b.text));
      d.addEventListener("click", () => hooks.seek(b.start + 0.01));
      return d;
    });
    const rows: HTMLElement[] = [el("div", { class: "line ruler" }, el("div", { class: "name" }, "Sprechertext"), lane(W, ...words))];
    const list = tracks(objs);
    const there = sentence && !all.checked ? hooks.present(sentence.start, sentence.end) : new Set<string>();
    for (const tr of list.filter((q) => !q.fold)) rows.push(rowOf(tr, W, false));
    for (const [fold, mine] of Map.groupBy(list.filter((q) => q.fold), (q) => q.fold)) {
      const fights = (q: Track) => q.deeds.some((d) => sentence && d.from < sentence.end && d.to > sentence.start);
      // Who fights now stands first.
      const seen = mine.filter((q) => inSentence(q, there)).sort((p, q) => (all.checked ? 0 : Number(fights(q)) - Number(fights(p))));
      if (!seen.length) continue;
      // Everything at once would be a wall: then a fold waits to be opened.
      const open = folds.get(fold) ?? (!all.checked || seen.some((q) => q.target === selected));
      const name = el("div", { class: "name", role: "button", title: open ? "Zuklappen" : "Aufklappen" }, `${open ? "▾" : "▸"} ${foldName(fold)} (${seen.length})`);
      name.addEventListener("click", () => {
        folds.set(fold, !open);
        draw();
      });
      rows.push(el("div", { class: "line fold", "data-fold": fold }, name, lane(W)));
      if (open) rows.push(...seen.map((q) => rowOf(q, W, true)));
    }
    const height = `${rows.length * 23 + 1}px`;
    const off = gaps().map(([a, b]) => el("div", { class: "off", title: "", style: `left:${LEFT + x(a)}px;width:${x(b - a)}px;height:${height}` }));
    const kept = scroll.scrollLeft;
    scroll.replaceChildren(...rows, ...off, now);
    scroll.scrollLeft = kept;
    now.style.height = height;
    slider.max = String(seconds);
    const share = (s: number) => `${(s / seconds) * 100}%`;
    film.replaceChildren(...shown.map(([a, b]) => el("i", { style: `left:${share(a)};width:${share(b - a)}` })), box, slider);
    place();
  };
  /** Where the film shows another scene. */
  const gaps = (): Span[] => {
    const out: Span[] = [];
    let at = 0;
    for (const [a, b] of shown) {
      if (a > at + 0.05) out.push([at, a]);
      at = Math.max(at, b);
    }
    if (at < seconds - 0.05) out.push([at, seconds]);
    return out;
  };
  const place = () => {
    now.style.left = `${LEFT + x(t)}px`;
    box.style.display = whole ? "none" : "";
    box.style.left = `${Math.min(100, (scroll.scrollLeft / x(seconds)) * 100)}%`;
    box.style.width = `${Math.min(100, ((scroll.clientWidth - LEFT) / x(seconds)) * 100)}%`;
  };
  const zoom = (f: number, around = t) => {
    if (held) return;
    const before = x(around) - scroll.scrollLeft;
    pps = Math.min(400, Math.max(fitWidth(), pps * f));
    whole = pps <= fitWidth();
    draw();
    scroll.scrollLeft = x(around) - before;
  };
  all.addEventListener("change", () => draw());
  scroll.addEventListener("scroll", place);
  let wide = 0;
  new ResizeObserver(() => {
    if (scroll.clientWidth === wide) return;
    wide = scroll.clientWidth;
    draw();
  }).observe(scroll);
  scroll.addEventListener(
    "wheel",
    (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      zoom(Math.exp(-e.deltaY * 0.002), (e.clientX - scroll.getBoundingClientRect().left + scroll.scrollLeft - LEFT) / pps);
    },
    { passive: false },
  );

  return {
    /** The strip of the whole scene, and the slider on it. */
    film,
    slider,
    /** Room in the head for the page's own buttons (key here). */
    extra,
    update(s: { seconds: number; beats: BeatTime[] }, list: Obj[], sel: string | null, onScreen: Span[]) {
      const other = sel !== selected;
      [seconds, beats, objs, selected, shown] = [s.seconds, s.beats, list, sel, onScreen];
      draw();
      // What was just chosen in the picture or the list is seen here too, below the sentences.
      const row = other ? scroll.querySelector<HTMLElement>(".line.sel") : null;
      if (row) {
        const [top, height] = [row.offsetTop, row.offsetHeight];
        if (top < scroll.scrollTop + height) scroll.scrollTop = top - height;
        else if (top + height > scroll.scrollTop + scroll.clientHeight) scroll.scrollTop = top + height - scroll.clientHeight;
      }
    },
    setTime(second: number) {
      t = second;
      slider.value = String(t);
      if (beatAt(t) !== sentence) draw();
      else place();
      // Keep the line in sight, with some of what came before it.
      const px = LEFT + x(t);
      if (!whole && (px < scroll.scrollLeft + LEFT || px > scroll.scrollLeft + scroll.clientWidth - RIGHT)) scroll.scrollLeft = Math.max(0, px - LEFT - scroll.clientWidth / 6);
    },
  };
}
