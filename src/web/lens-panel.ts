/**
 * The evidence lens in the preview (#307): a switch, the overlay over the frame, and a panel for the thing clicked,
 * with its facts and their passages (the supporting words marked), or its `assume` and `why`. The editor takes the
 * same piece when it exists. Never in the film.
 */
import { type LensItem, lensOf, SURE_COLOUR, SURE_WORD } from "../scene/lens.ts";
import type { Scene, View } from "../scene/model.ts";
import { drawLens, hitLens } from "./lens.ts";

interface LensFact {
  id: string;
  claim: string;
  status: string;
  rivals: string[];
  sources: { source: string; words: string; passage: string | null }[];
}

const CSS = `
#lens{display:none;font-family:system-ui,sans-serif;font-size:12px;border:1px solid #4a3426;border-radius:4px;padding:8px;margin:0 0 10px;background:#1f150d}
#lens.on{display:block}
#lens .sure{display:inline-block;padding:0 6px;border-radius:8px;color:#1c140f;font-weight:600;margin-right:6px}
#lens .fact{margin:8px 0;padding-top:6px;border-top:1px solid #3b2a1e}
#lens .claim{color:#eadcc0;font-family:Georgia,serif;font-size:13px}
#lens .meta{color:#8f7f66}
#lens .passage{white-space:pre-wrap;max-height:180px;overflow:auto;background:#160f09;padding:6px;margin-top:4px;color:#b8a789}
#lens mark{background:#5a4a1c;color:#fff3cf}
`;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** The passage with the supporting words marked, where they stand in it word for word. */
function marked(passage: string, words: string): string {
  const i = words ? passage.indexOf(words) : -1;
  return i < 0 ? esc(passage) : `${esc(passage.slice(0, i))}<mark>${esc(words)}</mark>${esc(passage.slice(i + words.length))}`;
}

export function lensPanel(scene: Scene, redraw: () => void) {
  document.head.append(Object.assign(document.createElement("style"), { textContent: CSS }));
  const panel = document.createElement("div");
  panel.id = "lens";
  let on = false;
  let items: LensItem[] = [];
  let selected: LensItem | undefined;
  let downAt: [number, number] | null = null;
  let shown = "";
  const cache = new Map<string, Promise<LensFact>>();
  const fact = (id: string) => {
    if (!cache.has(id)) cache.set(id, fetch(`/lens/fact?id=${encodeURIComponent(id)}`).then((r) => r.json() as Promise<LensFact>));
    return cache.get(id)!;
  };

  const show = async () => {
    if (!selected) {
      const count = (s: LensItem["sure"]) => items.filter((x) => x.sure === s).length;
      panel.innerHTML = `<b>Beleg-Linse</b><div class="meta">Klick auf ein Ding im Bild. Jetzt im Bild: ${(["fact", "reckoned", "assumed", "invented"] as const).map((s) => `<span class="sure" style="background:${SURE_COLOUR[s]}">${count(s)} ${SURE_WORD[s]}</span>`).join("")}</div>`
        + items.filter((x) => !x.shape).map((x) => `<div class="meta"><span class="sure" style="background:${SURE_COLOUR[x.sure]}">${SURE_WORD[x.sure]}</span>${esc(x.what)}</div>`).join("");
      return;
    }
    const it = selected;
    panel.innerHTML = `<div><span class="sure" style="background:${SURE_COLOUR[it.sure]}">${SURE_WORD[it.sure]}</span><b>${esc(it.what)}</b></div><div class="meta">${esc(it.id)}</div>${it.why ? `<div class="claim">${esc(it.why)}</div>` : ""}${it.facts.length ? "" : '<div class="meta">Kein Fakt genannt.</div>'}<div class="facts"></div>`;
    const host = panel.querySelector(".facts")!;
    for (const f of await Promise.all(it.facts.map(fact))) {
      if (selected !== it) return;
      const d = document.createElement("div");
      d.className = "fact";
      d.innerHTML = `<div class="claim">${esc(f.claim)}</div><div class="meta">${esc(f.id)} · ${esc(f.status)}${f.rivals.length ? ` · Rivalen: ${f.rivals.map(esc).join(", ")}` : ""}</div>`
        + f.sources.map((s) => `<div class="meta">${esc(s.source)}</div>${s.passage === null ? `<div class="passage">Text nicht in dieser Bibliothek. Belegworte: „${esc(s.words)}“</div>` : `<div class="passage">${marked(s.passage, s.words)}</div>`}`).join("");
      host.append(d);
    }
  };

  return {
    panel,
    /** Turns the lens on or off; says whether it is on. */
    toggle(): boolean {
      on = !on;
      selected = undefined;
      shown = "";
      panel.classList.toggle("on", on);
      redraw();
      return on;
    },
    /** After the frame: the lens over it, and the panel kept to what is in the picture now. */
    draw(ctx: CanvasRenderingContext2D, t: number, view: View, scale: number): void {
      if (!on) return;
      items = lensOf(scene, t);
      if (selected && !items.some((x) => x.id === selected!.id)) selected = undefined;
      drawLens(ctx, items, view, scale, selected?.id);
      // The panel changes only with what it shows, so a passage stays where it was scrolled while the film plays.
      const key = selected ? `sel:${selected.id}` : items.map((x) => x.id).join(",");
      if (key !== shown) {
        shown = key;
        void show();
      }
    },
    down(e: PointerEvent): void {
      downAt = [e.clientX, e.clientY];
    },
    /** A click (not a drag) on the canvas picks the thing under it. */
    up(e: PointerEvent, canvas: HTMLCanvasElement, _t: number, view: View, scale: number): void {
      if (!on || !downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 4) return;
      const r = canvas.getBoundingClientRect();
      const k = canvas.width / r.width;
      selected = hitLens(items, view, canvas.width, canvas.height, scale, (e.clientX - r.left) * k, (e.clientY - r.top) * k);
      redraw();
    },
  };
}
