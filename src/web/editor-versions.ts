/**
 * Three versions of one fight side by side (#539): the same event, the same second, played three ways. They follow the
 * page's slider and its Play button, and nothing changes before one is taken. Each is worked out beside the page.
 */
import { filmsMissing } from "../scene/battle.ts";
import { momentOf, type Scene, timeOf, type View } from "../scene/model.ts";
import { button, el } from "./dom.ts";
import { filmWorker } from "./films.ts";
import { type Assets, drawFrame } from "./frame.ts";
import { UNITS } from "./ground.ts";

export interface VersionHooks {
  /** The scene with this fight played in that version. */
  scene(battle: number, version: number): Promise<Scene>;
  assets(): Assets;
  now(): Scene;
  time(): number;
  view(): View | null;
  /** The picture's width by its height. */
  shape(): number;
  /** Takes a version for the film. */
  take(battle: number, version: number): Promise<unknown>;
  seek(second: number): void;
  redraw(): void;
  reason(e: unknown): string;
}
const CSS = `
#versions{position:absolute;inset:0;background:#120c08;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:8px;padding:8px;z-index:4}
#versions[hidden]{display:none}
#versions figure{margin:0;position:relative;min-width:0;min-height:0;overflow:hidden;border:2px solid #4a3a28;border-radius:6px;display:grid;place-items:center;background:#1b120a}
#versions figure.now{border-color:#ffd27a}
#versions canvas{max-width:100%;max-height:100%;display:block}
#versions figcaption{position:absolute;left:6px;bottom:6px;right:6px;display:flex;gap:6px;align-items:center;background:#1b120acc;border-radius:6px;padding:4px 8px}
#versions .about{padding:10px 14px;overflow:auto}
`;
const COUNT = 3;

export function mountVersions(wrap: HTMLElement, hooks: VersionHooks) {
  if (!document.getElementById("versions-css")) document.head.append(el("style", { id: "versions-css" }, CSS));
  const box = el("div", { id: "versions", hidden: "" });
  wrap.append(box);
  /** Each version is worked out in threads of its own, so that they do not end one another's work. */
  const workers = Array.from({ length: COUNT }, filmWorker);
  type One = { version: number; scene: Scene | null; canvas: HTMLCanvasElement; words: HTMLElement };
  let open: { battle: number; list: One[] } | null = null;
  let asked = 0;

  const end = () => {
    if (!open) return;
    asked++;
    open = null;
    box.hidden = true;
    box.replaceChildren();
    hooks.redraw();
  };
  /** Shows the version that plays now beside the next two, or beside two others from `first` on. */
  const show = async (battle: number, first?: number) => {
    const mine = ++asked;
    const b = hooks.now().file.battles[battle]!;
    const now = b.version!;
    const from = first ?? now + 1;
    const list = [now, from, from + 1].map((version): One => ({ version, scene: null, canvas: el("canvas"), words: el("span", {}, "wird berechnet …") }));
    if (!open) {
      // To where it is worth looking: shortly before the first touch.
      const touch = Math.min(...(b.meet ?? []).map((m) => timeOf(m.contact, hooks.now().beats)));
      const until = b.until === undefined ? hooks.now().seconds : timeOf(b.until, hooks.now().beats);
      if (touch < Infinity && (hooks.time() < touch - 4 || hooks.time() > until)) hooks.seek(touch - 2);
    }
    open = { battle, list };
    box.hidden = false;
    box.replaceChildren(
      ...list.map((x) => el("figure", { class: x.version === now ? "now" : "", "data-version": String(x.version) }, x.canvas, el("figcaption", {}, el("b", {}, x.version === now ? `Fassung ${x.version}, jetzt im Film` : `Fassung ${x.version}`), x.words, ...(x.version === now ? [] : [button("Diese nehmen", () => (end(), void hooks.take(battle, x.version)), { class: "mini go" })])))),
      el("div", { class: "about" }, el("h3", {}, "Drei Fassungen desselben Gefechts"), el("p", { class: "dim" }, "Wer wen angreift, wann sie sich berühren, wer aufgibt und wie viele fallen, ist überall gleich. Verschieden ist, wo die Reihe sich biegt, wo Blöcke fallen und wohin sie fliehen. Abspielen und der Schieber gelten für alle drei."), el("div", { class: "row" }, button("Zwei andere", () => void show(battle, from + 2)), button("Schließen (Esc)", end))),
    );
    hooks.redraw();
    await Promise.all(list.map(async (x, i) => {
      try {
        const scene = x.version === now ? hooks.now() : await hooks.scene(battle, x.version);
        if (filmsMissing(scene).length && !(await workers[i]!(scene))) return;
        if (mine !== asked) return;
        [x.scene, x.words.textContent] = [scene, ""];
        hooks.redraw();
      } catch (e) {
        if (mine === asked) x.words.textContent = `geht nicht: ${hooks.reason(e)}`;
      }
    }));
  };
  return {
    show,
    end,
    on: () => !!open,
    /** Draws every version that is ready, at the page's second. */
    draw: () => {
      if (!open) return;
      const a = hooks.assets();
      const dpr = window.devicePixelRatio || 1;
      const w = Math.round(((wrap.clientWidth - 24) / 2) * dpr);
      const h = Math.round(((wrap.clientHeight - 24) / 2) * dpr);
      // The film's shape, as large as the room allows.
      const wide = Math.max(2, Math.min(w, Math.floor(h * hooks.shape())));
      const high = Math.round(wide / hooks.shape());
      for (const x of open.list) {
        if (!x.scene) continue;
        if (x.canvas.width !== wide || x.canvas.height !== high) [x.canvas.width, x.canvas.height, x.canvas.style.width] = [wide, high, `${wide / dpr}px`];
        const m = momentOf(x.scene, hooks.time());
        drawFrame(x.canvas.getContext("2d")!, a, x.scene, m, Math.min(wide, high) / UNITS, hooks.view() ?? m.view);
      }
    },
  };
}
