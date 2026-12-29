/**
 * The fixed views of the campaign map side by side, over the picture: each as it looks at this second. One click cuts to
 * it where the part of the script begins; the free view becomes a new one, or takes the place of an old one everywhere.
 */
import { type Moment, momentOf, type Pair, type Scene, type View } from "../scene/model.ts";
import { partAt, sameView, standsUntil, type StillView, VIEWS, viewsOf } from "../scene/views.ts";
import type { Op } from "../studio/ops.ts";
import { changeViewOps, pickViewOps } from "../studio/view-ops.ts";
import { button, el } from "./dom.ts";
import { type Assets, drawFrame } from "./frame.ts";
import { UNITS } from "./ground.ts";

export interface ViewHooks {
  name: string;
  scene(): Scene;
  assets(): Assets;
  time(): number;
  /** The free view, if the owner looks around. */
  free(): View | null;
  /** The picture's width by its height. */
  shape(): number;
  act(ops: Op[], note: string): Promise<{ refused?: string } | null | undefined>;
  /** Back to the film's camera, once a view is taken. */
  taken(): void;
  clock(s: number): string;
  redraw(): void;
}
const CSS = `
#views{position:absolute;inset:0;background:#120c08;display:grid;grid-auto-rows:calc(50% - 4px);gap:8px;padding:8px;z-index:4;overflow:auto}
#views[hidden]{display:none}
#views figure{margin:0;position:relative;min-width:0;min-height:0;overflow:hidden;border:2px solid #4a3a28;border-radius:6px;display:grid;place-items:start center;background:#1b120a}
#views figure.now{border-color:#ffd27a}
#views figure.free{border-color:#e39a3f}
#views canvas{max-width:100%;max-height:100%;display:block}
#views figcaption{position:absolute;left:6px;bottom:6px;right:6px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;background:#1b120acc;border-radius:6px;padding:4px 8px}
#views .about{padding:10px 14px;overflow:auto}
`;
type Shot = Pick<StillView, "look" | "width_km">;
const wide = (v: Pick<Shot, "width_km">) => `${Math.round(v.width_km).toLocaleString("de-DE")} km breit`;

export function mountViews(wrap: HTMLElement, hooks: ViewHooks) {
  if (!document.getElementById("views-css")) document.head.append(el("style", { id: "views-css" }, CSS));
  const box = el("div", { id: "views", hidden: "" });
  wrap.append(box);
  let list: { shot: Shot; canvas: HTMLCanvasElement }[] | null = null;
  /** Pictures side by side: two, or three where they are many. */
  let across = 2;

  const end = () => {
    if (!list) return;
    list = null;
    box.hidden = true;
    box.replaceChildren();
    hooks.redraw();
  };
  const shotOf = (v: View): Shot => ({ look: [v.x, v.y] as Pair, width_km: (v.mpu * 1280) / 1000 });
  const take = async (ops: Op[], note: string) => {
    end();
    const r = await hooks.act(ops, note);
    if (r && !r.refused) hooks.taken();
  };
  const show = () => {
    const [s, t] = [hooks.scene(), hooks.time()];
    const part = partAt(s.beats, t);
    const { views, dives } = viewsOf(s);
    const now = shotOf(momentOf(s, part.start + 0.001).view);
    const free = hooks.free();
    const mine = free && !views.some((v) => sameView(v, shotOf(free))) ? shotOf(free) : null;
    const until = hooks.clock(standsUntil(s, part.start));
    const pick = (v: Shot) => button(`Ab ${hooks.clock(part.start)} zeigen`, () => void take(pickViewOps(s, hooks.name, part.id, v), `Festes Bild, ${wide(v)}, ab ${hooks.clock(part.start)}`), { class: "mini go", title: `Schnitt auf dieses Bild, wo der Teil beginnt. Es steht bis ${until}` });
    const swap = (v: StillView) => mine && button("Durch die freie Ansicht ersetzen", () => void take(changeViewOps(s, hooks.name, v, mine), `Festes Bild geändert, jetzt ${wide(mine)}`), { class: "mini", title: `Ändert dieses Bild überall, wo es vorkommt (${v.from.map(hooks.clock).join(", ")})` });
    const figure = (v: Shot, cls: string, title: string, about: string, ...more: (HTMLElement | null)[]) => {
      const canvas = el("canvas");
      list!.push({ shot: v, canvas });
      return el("figure", { class: cls }, canvas, el("figcaption", {}, el("b", {}, title), el("span", {}, about), ...more.filter((x) => x !== null)));
    };
    list = [];
    // One more box says what they are for.
    across = views.length + (mine ? 1 : 0) > 3 ? 3 : 2;
    box.style.gridTemplateColumns = `repeat(${across}, 1fr)`;
    box.hidden = false;
    box.replaceChildren(
      ...views.map((v, i) => (sameView(v, now) ? figure(v, "now", `Bild ${i + 1}, steht hier`, `${wide(v)} · ab ${v.from.map(hooks.clock).join(", ")}`, swap(v)) : figure(v, "", `Bild ${i + 1}`, `${wide(v)} · ab ${v.from.map(hooks.clock).join(", ")}`, pick(v), swap(v)))),
      ...(mine ? [figure(mine, "free", "Deine freie Ansicht", wide(mine), pick(mine))] : []),
      el(
        "div",
        { class: "about" },
        el("h3", {}, "Die festen Bilder dieser Karte"),
        el("p", {}, `Du bist in dem Teil von ${hooks.clock(part.start)} bis ${hooks.clock(part.end)}. Das Bild, das du nimmst, kommt an seinem Anfang als Schnitt und steht bis ${until}.`),
        el("p", { class: "dim" }, mine ? (views.length >= VIEWS ? `Mit deiner freien Ansicht wären es ${views.length + 1} Bilder. Abgemacht sind zwei oder drei je Folge: Ersetze lieber eines.` : "") : "Für ein anderes Bild: schließen, die Karte ziehen und das Mausrad drehen, dann wieder hierher."),
        ...(dives.length ? [el("p", { class: "dim" }, `Dazu ${dives.length === 1 ? "eine Kamerafahrt" : `${dives.length} Kamerafahrten`}: ${dives.map((i) => `${wide(s.file.camera[i]!)}`).join(", ")}.`)] : []),
        el("div", { class: "row" }, button("Schließen (Esc)", end)),
      ),
    );
    hooks.redraw();
  };
  return {
    show,
    end,
    on: () => !!list,
    /** Draws every view at the page's second. */
    draw: () => {
      if (!list) return;
      const [s, a, dpr] = [hooks.scene(), hooks.assets(), window.devicePixelRatio || 1];
      const w = Math.round(((wrap.clientWidth - 16 - 8 * (across - 1)) / across) * dpr);
      const h = Math.round(((wrap.clientHeight - 24) / 2) * dpr);
      const long = Math.max(2, Math.min(w, Math.floor(h * hooks.shape())));
      const high = Math.round(long / hooks.shape());
      const m: Moment = momentOf(s, hooks.time());
      for (const { shot, canvas } of list) {
        if (canvas.width !== long || canvas.height !== high) [canvas.width, canvas.height, canvas.style.width] = [long, high, `${long / dpr}px`];
        const view: View = { x: shot.look[0], y: shot.look[1], mpu: (shot.width_km * 1000) / 1280 };
        drawFrame(canvas.getContext("2d")!, a, s, { ...m, view }, Math.min(long, high) / UNITS, view);
      }
    },
  };
}
