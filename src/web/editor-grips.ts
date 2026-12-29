/**
 * What all handles over the picture have in common (#456): round grips that are pulled, the line of a way, the yellow
 * shapes that show how it will be while a pull lasts, and the question whether a place is water. What a pull means is
 * said by who mounts them: the units of a fight (editor-units.ts), the armies of the campaign map (editor-army.ts).
 */
import type { Pair, Scene } from "../scene/model.ts";
import { el } from "./dom.ts";

export interface GripHooks {
  scene(): Scene;
  /** From the stage to the picture's CSS pixels, and back. */
  px(p: Pair): Pair;
  ground(p: Pair): Pair;
  mpu(): number;
  say(what: string | null): void;
}
/** Where a way ends, in words of the compass. */
const COMPASS = ["Osten", "Südosten", "Süden", "Südwesten", "Westen", "Nordwesten", "Norden", "Nordosten"];
export const towards = (h: number) => COMPASS[((Math.round((h * 4) / Math.PI) % 8) + 8) % 8]!;
/** Clockwise from east, in radians. */
export const headingOf = (from: Pair, to: Pair) => Math.atan2(-(to[1] - from[1]), to[0] - from[0]);

const CSS = `
.hand{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}
.hand .ghost{fill:#ffd27a55;stroke:#ffd27a;stroke-width:1}
.hand .ghost.foe{fill:#ff6a4a66;stroke:#ff6a4a;stroke-width:2}
.hand .way{fill:none;stroke:#1b120acc;stroke-width:7;stroke-linejoin:round;stroke-linecap:round}
.hand .way.top{stroke:#ffd23a;stroke-width:3}
.hand .way.top.later{stroke-dasharray:7 6}
.hand .stem{fill:none;stroke:#ffd27a;stroke-width:1.5;stroke-dasharray:3 3}
.grips button{position:absolute;width:20px;height:20px;margin:-10px 0 0 -10px;padding:0;border-radius:50%;border:2px solid #1b120a;background:#ffd27a;color:#1b120a;font:700 11px/16px system-ui;cursor:grab;touch-action:none;display:grid;place-items:center}
.grips button:active{cursor:grabbing}
.grips .turn{background:#fff2c0}
.grips .wide{border-radius:4px;background:#8fd0ff}
.grips .go{background:#ffd23a;width:26px;height:26px;margin:-13px 0 0 -13px;font-size:15px}
.grips .more{width:12px;height:12px;margin:-6px 0 0 -6px;opacity:.75}
.grips.on button{opacity:.3}
.grips output{position:absolute;transform:translate(16px,-28px);background:#1b120aee;border:1px solid #ffd27a;border-radius:6px;padding:3px 8px;white-space:nowrap;pointer-events:none}
`;

export function mountGrips(wrap: HTMLElement, name: string, hooks: GripHooks, paint: () => void) {
  if (!document.getElementById("hand-css")) document.head.append(el("style", { id: "hand-css" }, CSS));
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.id = name;
  svg.setAttribute("class", "hand");
  const grips = el("div", { class: "grips", id: `${name}-grips` });
  const words = el("output", { hidden: "" });
  wrap.append(svg, grips);
  let pulling = false;

  const shape = (tag: string, cls: string, points: Pair[]) => {
    const e = document.createElementNS(NS, tag);
    e.setAttribute("class", cls);
    e.setAttribute("points", points.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" "));
    svg.append(e);
  };
  return {
    pulling: () => pulling,
    /** Follows the pointer from a handle until it is let go; `on` gets the place on the stage under it. `after` runs once the change is made, or let go of. */
    pull: (e: PointerEvent, on: (to: Pair) => string, drop: (to: Pair) => Promise<void>, after: () => void) => {
      e.preventDefault();
      e.stopPropagation();
      const from: Pair = [e.clientX, e.clientY];
      let moved = false;
      pulling = true;
      const clear = () => {
        after();
        paint();
      };
      const place = (ev: PointerEvent): Pair => {
        const r = wrap.getBoundingClientRect();
        return hooks.ground([ev.clientX - r.left, ev.clientY - r.top]);
      };
      const move = (ev: PointerEvent) => {
        if (!moved && Math.hypot(ev.clientX - from[0], ev.clientY - from[1]) < 4) return;
        moved = true;
        grips.classList.add("on");
        const text = on(place(ev));
        const r = wrap.getBoundingClientRect();
        [words.hidden, words.textContent] = [!text, text];
        [words.style.left, words.style.top] = [`${ev.clientX - r.left}px`, `${ev.clientY - r.top}px`];
        paint();
      };
      const end = (ev: PointerEvent) => {
        for (const [k, f] of [["pointermove", move], ["pointerup", end], ["pointercancel", end]] as const) removeEventListener(k, f as EventListener);
        removeEventListener("keydown", stop, true);
        pulling = false;
        grips.classList.remove("on");
        words.hidden = true;
        if (!moved || ev.type === "pointercancel") return clear();
        void drop(place(ev)).finally(clear);
      };
      /** Esc lets go without a change. */
      const stop = (k: KeyboardEvent) => {
        if (k.key !== "Escape") return;
        k.preventDefault();
        k.stopPropagation();
        end(new PointerEvent("pointercancel"));
      };
      for (const [k, f] of [["pointermove", move], ["pointerup", end], ["pointercancel", end]] as const) addEventListener(k, f as EventListener);
      addEventListener("keydown", stop, true);
    },
    /** Is one of these places water? With `why`, the owner reads it; `sea` leaves rivers and lakes out. */
    wet: async (points: Pair[], why: string | null, sea = false): Promise<boolean> => {
      if (why) hooks.say(null);
      try {
        const r = await fetch("/water", { method: "POST", body: JSON.stringify({ stage: hooks.scene().file.stage, points, mpu: hooks.mpu(), ...(sea ? { sea } : {}) }) });
        const { at } = (await r.json()) as { at?: Pair | null };
        if (!at) return false;
        if (why) hooks.say(why);
        return true;
      } catch {
        // The checks look at it again after the change.
        return false;
      }
    },
    grip: (cls: string, text: string, title: string, at: Pair, down: (e: PointerEvent) => void) => {
      const b = el("button", { class: cls, title, "aria-label": title }, text);
      const [x, y] = hooks.px(at);
      [b.style.left, b.style.top] = [`${x}px`, `${y}px`];
      b.addEventListener("pointerdown", (e) => e.button === 0 && down(e));
      grips.append(b);
      return b;
    },
    line: (points: Pair[], cls = "") => {
      const q = points.map(hooks.px);
      if (cls === "stem") return shape("polyline", cls, q);
      shape("polyline", "way", q);
      shape("polyline", `way top ${cls}`, q);
    },
    polygons: (list: Pair[][], cls = "ghost") => {
      for (const p of list) shape("polygon", cls, p.map(hooks.px));
    },
    /** Takes the drawing away; the grips stay while one of them is pulled. */
    wipe: (keep = false) => {
      svg.replaceChildren();
      if (!keep) grips.replaceChildren(words);
    },
  };
}
