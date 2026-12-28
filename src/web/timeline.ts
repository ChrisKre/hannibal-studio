/**
 * The editor's timeline (#255): the beats as a ruler, a track per object (camera, light, moods and realms each one
 * track of keys; every group, word, arrow, fight … its own), the second as a line. Click the ruler to go to a second,
 * a track's name to select its object, a key to select it and go there; drag a key or a bar's end to retime it.
 * Zoom with the buttons or Ctrl and the wheel; scroll sideways. "ganz" shows the whole scene at any
 * length (#386). The page owns the scene; this only draws and reports.
 */
import type { BeatTime } from "../scene/model.ts";
import type { Obj } from "../studio/inspect.ts";

export interface TimelineHooks {
  seek(second: number): void;
  select(target: string): void;
  /** A key or a bar end dragged to another second. */
  retime(o: Obj, field: string, second: number): void;
}

const CSS = `
#timeline{height:190px;display:flex;flex-direction:column;background:#20160f;border-top:1px solid #4a3426;font:11px system-ui,sans-serif;color:#b8a789}
#timeline .head{display:flex;gap:8px;align-items:center;padding:4px 8px;border-bottom:1px solid #3b2a1e}
#timeline .head b{color:#eadcc0;font-weight:600}
#timeline .scroll{flex:1;overflow:auto;position:relative}
#timeline .row{display:flex;width:max-content;min-width:100%;height:18px;border-bottom:1px solid #2a1d15}
#timeline .row.sel{background:#3a2818}
#timeline .name{position:sticky;left:0;z-index:2;width:150px;min-width:150px;background:#24190f;padding:2px 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;box-sizing:border-box;border-right:1px solid #3b2a1e}
#timeline .row.sel .name{background:#5a3a22;color:#f0d8a8}
#timeline .lane{position:relative;flex:none;margin-left:8px}
#timeline .row.ruler{position:sticky;top:0;z-index:3;height:20px;background:#2a1d15}
#timeline .ruler .name{background:#2a1d15}
#timeline .beat{position:absolute;top:0;bottom:0;margin:0;border:0;border-left:1px solid #6b4c38;border-radius:0;padding:0 4px;line-height:20px;color:#c8a878;white-space:nowrap;overflow:hidden;box-sizing:border-box;cursor:pointer}
#timeline .bar{position:absolute;top:4px;height:10px;background:#7a5a36;border-radius:2px}
#timeline .bar.locked{background:#a07a3a}
#timeline .end{position:absolute;top:2px;width:6px;height:14px;margin-left:-3px;cursor:ew-resize;touch-action:none}
#timeline .key{position:absolute;top:4px;width:9px;height:9px;margin-left:-5px;background:#e0b070;transform:rotate(45deg);cursor:ew-resize;touch-action:none}
#timeline .key.locked{background:#ffd27a;outline:1px solid #fff2c0}
#timeline .key.sel{background:#fff;outline:1px solid #ffd27a}
#timeline .now{position:absolute;top:0;width:1px;background:#4a90e2;z-index:4;pointer-events:none}
`;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, ...kids: (Node | string)[]) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  e.append(...kids);
  return e;
};

/** Layers whose objects are keys of one list, drawn as one track. */
const ONE_TRACK: Record<string, string> = { camera: "Kamera", time: "Licht", moods: "Stimmungen", realms: "Reiche", cities: "Städte" };

export interface Track {
  name: string;
  /** The object the name selects (the first key of a keyed list). */
  target: string;
  marks: { o: Obj; field: string; second: number; locked: boolean }[];
  bars: { o: Obj; from: number; to: number; locked: boolean }[];
}

/** The tracks of a scene's objects, the camera first, then in the order of the layer list; pure, for the page and the tests. */
export function tracks(objs: Obj[]): Track[] {
  const out: Track[] = [];
  const shared = new Map<string, Track>();
  for (const o of objs) {
    if (o.layer === "places") continue;
    let tr: Track;
    if (ONE_TRACK[o.layer]) {
      tr = shared.get(o.layer) ?? { name: ONE_TRACK[o.layer]!, target: o.target, marks: [], bars: [] };
      if (!shared.has(o.layer)) {
        shared.set(o.layer, tr);
        out.push(tr);
      }
    } else {
      tr = { name: o.label, target: o.target, marks: [], bars: [] };
      out.push(tr);
    }
    const from = o.times.find((w) => w.field === "from");
    const to = o.times.find((w) => w.field === "to");
    if (from?.second != null && to?.second != null) tr.bars.push({ o, from: from.second, to: to.second, locked: !!o.locked });
    for (const w of o.times) if (w.second !== null && (w.field !== "from" && w.field !== "to" ? true : !(from?.second != null && to?.second != null))) tr.marks.push({ o, field: w.field, second: w.second, locked: !!o.locked });
  }
  return [...out.filter((x) => x.target.startsWith("camera/")), ...out.filter((x) => !x.target.startsWith("camera/"))];
}

/** Pixels left of second 0: a track's name and the gap after it. */
const LEFT = 158;
/** Pixels kept free after the last second. */
const RIGHT = 20;
/** Pixels a second that show the whole scene in a window this wide. */
export const fitting = (width: number, seconds: number) => Math.max(0.01, (width - LEFT - RIGHT) / Math.max(1, seconds));

export function mountTimeline(host: HTMLElement, hooks: TimelineHooks) {
  document.head.append(el("style", {}, CSS));
  let pps = 0; // pixels a second
  let whole = true; // the whole scene is shown, also after the window or the scene changes
  let seconds = 1;
  let beats: BeatTime[] = [];
  let objs: Obj[] = [];
  let selected: string | null = null;
  const scroll = el("div", { class: "scroll" });
  const now = el("div", { class: "now" });
  const zoomIn = el("button", { class: "mini", title: "Zeitleiste vergrößern (Strg+Mausrad)" }, "+");
  const zoomOut = el("button", { class: "mini", title: "Zeitleiste verkleinern" }, "−");
  const fit = el("button", { class: "mini", title: "Ganze Szene" }, "ganz");
  const extra = el("span", { style: "margin-left:auto;display:flex;gap:6px;align-items:center" });
  host.append(el("div", { class: "head" }, el("b", {}, "Zeitleiste"), zoomOut, zoomIn, fit, extra), scroll);
  let t = 0;
  const x = (s: number) => s * pps;
  const fitWidth = () => fitting(scroll.clientWidth, seconds);

  const drag = (h: HTMLElement, onDrop: (second: number) => void, onClick: () => void) => {
    h.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      h.setPointerCapture(e.pointerId);
      const left0 = parseFloat(h.style.left);
      const move = (ev: PointerEvent) => {
        h.style.left = `${Math.max(0, Math.min(x(seconds), left0 + ev.clientX - e.clientX))}px`;
      };
      const up = (ev: PointerEvent) => {
        h.removeEventListener("pointermove", move);
        h.removeEventListener("pointerup", up);
        if (Math.abs(ev.clientX - e.clientX) > 2) onDrop(Math.max(0, Math.min(seconds, parseFloat(h.style.left) / pps)));
        else onClick();
      };
      h.addEventListener("pointermove", move);
      h.addEventListener("pointerup", up);
    });
  };

  const draw = () => {
    if (whole) pps = fitWidth();
    const W = `${Math.floor(x(seconds)) + RIGHT}px`;
    const ruler = el("div", { class: "lane", style: `width:${W};height:20px` });
    for (const b of beats) {
      const d = el("div", { class: "beat", style: `left:${x(b.start)}px;width:${x(b.end - b.start)}px`, title: b.text }, b.id);
      d.addEventListener("click", () => hooks.seek(b.start + 0.01));
      ruler.append(d);
    }
    ruler.addEventListener("click", (e) => {
      if (e.target === ruler) hooks.seek((e.offsetX) / pps);
    });
    const rows: HTMLElement[] = [el("div", { class: "row ruler" }, el("div", { class: "name" }, `${seconds.toFixed(1)} s`), ruler)];
    for (const tr of tracks(objs)) {
      const lane = el("div", { class: "lane", style: `width:${W}` });
      for (const b of tr.bars) {
        lane.append(el("div", { class: `bar${b.locked ? " locked" : ""}`, style: `left:${x(b.from)}px;width:${Math.max(2, x(b.to - b.from))}px`, title: `${b.o.label}: ${b.o.times.map((w) => `${w.field} ${w.written}`).join(", ")}` }));
        for (const [field, s] of [["from", b.from], ["to", b.to]] as const) {
          const h = el("div", { class: "end", style: `left:${x(s)}px`, title: `${field}: ziehen zum Verschieben` });
          drag(h, (second) => hooks.retime(b.o, field, second), () => hooks.select(b.o.target));
          lane.append(h);
        }
      }
      for (const m of tr.marks) {
        const k = el("div", { class: `key${m.locked ? " locked" : ""}${m.o.target === selected ? " sel" : ""}`, style: `left:${x(m.second)}px`, title: `${m.o.label} · ${m.field} ${m.o.times.find((w) => w.field === m.field)?.written ?? ""}`, "data-target": m.o.target, "data-field": m.field });
        drag(k, (second) => hooks.retime(m.o, m.field, second), () => {
          hooks.select(m.o.target);
          hooks.seek(m.second);
        });
        lane.append(k);
      }
      const name = el("div", { class: "name", title: tr.name }, tr.name);
      name.addEventListener("click", () => hooks.select(tr.target));
      const sel = selected !== null && (tr.target === selected || tr.marks.some((m) => m.o.target === selected));
      rows.push(el("div", { class: `row${sel ? " sel" : ""}`, "data-track": tr.target }, name, lane));
    }
    scroll.replaceChildren(...rows, now);
    now.style.height = `${rows.reduce((h, r) => h + r.offsetHeight, 0)}px`;
    place();
  };
  const place = () => {
    now.style.left = `${LEFT + x(t)}px`;
  };
  const zoom = (f: number, around = t) => {
    const before = x(around) - scroll.scrollLeft;
    pps = Math.min(400, Math.max(fitWidth(), pps * f));
    whole = pps <= fitWidth();
    draw();
    scroll.scrollLeft = x(around) - before;
  };
  zoomIn.addEventListener("click", () => zoom(1.5));
  zoomOut.addEventListener("click", () => zoom(1 / 1.5));
  fit.addEventListener("click", () => {
    whole = true;
    draw();
  });
  new ResizeObserver(() => whole && Math.abs(pps - fitWidth()) > 1e-3 && draw()).observe(scroll);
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
    /** Room in the head for the page's own buttons (key here). */
    extra,
    update(s: { seconds: number; beats: BeatTime[] }, list: Obj[], sel: string | null) {
      [seconds, beats, objs, selected] = [s.seconds, s.beats, list, sel];
      draw();
    },
    setTime(second: number) {
      t = second;
      place();
      // Keep the line in sight while playing.
      const px = LEFT + x(t);
      if (!whole && (px < scroll.scrollLeft + LEFT || px > scroll.scrollLeft + scroll.clientWidth - RIGHT)) scroll.scrollLeft = Math.max(0, px - LEFT - scroll.clientWidth / 3);
    },
  };
}
