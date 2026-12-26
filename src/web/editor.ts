/**
 * The editor's scene view (`npm run studio`, then a scene): grown out of the preview page (src/web/preview.ts), which
 * stays the read-only page. The stage with pan and zoom, play, the time slider, the beats, stills drawn by headless
 * Chrome; and the session (#248): undo, redo, discard and keep, every change through the server's journal.
 *
 * The film's camera is the normal one; the free view is an excursion the picture names (#384). The page asks the server
 * every second or two whether somebody else changed the scene (#388), and says what went wrong until it is read (#387).
 *
 * The page keeps state for the controls only (the second, the free view). Every picture is drawFrame of the scene's
 * moment at that second. After a change the scene is loaded again from its file, so the page shows what is on disk.
 */
import { momentOf, type Scene, type Script, type View } from "../scene/model.ts";
import { type Assets, drawFrame } from "./frame.ts";
import { zoomed } from "./free-view.ts";
import { UNITS } from "./ground.ts";
import { PaintStore } from "./paint-store.ts";
import { loadScene, lookOf } from "./scene-load.ts";
import { beatTimeOf, keyHere, whatMoves, withKey } from "../scene/keys.ts";
import { EASES, type Ease, timeOf } from "../scene/model.ts";
import { soundPlayer } from "./sound.ts";
import { mountTimeline } from "./timeline.ts";
import { backing } from "../studio/evidence.ts";
import { german } from "../studio/german.ts";
import { getThing, hit, type Obj, objects, retimeOp, spots } from "../studio/inspect.ts";

/** The scene's checks as the server sends them (src/studio/serve.ts `Checks`). */
interface Checks {
  errors: string[];
  warnings: string[];
  objects: Record<string, string[]>;
}
/** The object a problem names (as src/studio/serve.ts `problemTarget`). */
const problemTarget = (text: string): string | null => {
  const path = /^(places|groups|texts|arrows|flashes|smoke|fights|volleys)\/([\w-]+)/.exec(text);
  if (path) return `${path[1]}/${path[2]}`;
  const group = /^group ([\w-]+)/.exec(text);
  return group ? `groups/${group[1]}` : null;
};

const CSS = `
body{margin:0;background:#1c140f;color:#eadcc0;font:14px/1.4 Georgia,serif;display:flex;height:100vh;overflow:hidden}
#left{flex:1;display:flex;flex-direction:column;min-width:0}
#stage{flex:1;display:flex;align-items:center;justify-content:center;min-height:0;position:relative}
canvas{background:#4a2a1d;cursor:grab;max-width:100%;max-height:100%}
canvas.dragging{cursor:grabbing}
#stage.free canvas{outline:4px solid #e08a2c;outline-offset:-4px}
#view{position:absolute;top:28px;left:104px;right:10px;display:flex;gap:8px;align-items:center;font:13px system-ui,sans-serif;pointer-events:none}
#view .pill{padding:4px 12px;border-radius:14px;background:#24452fe6;color:#e4f2dc}
#stage.free #view .pill{background:#e08a2c;color:#24160c;font-weight:600}
#view button{pointer-events:auto;margin-left:auto}
#stage:not(.free) #view button{display:none}
#notices{position:absolute;left:10px;right:10px;bottom:10px;z-index:3;display:flex;flex-direction:column;gap:6px;align-items:center;font:13px/1.45 system-ui,sans-serif;pointer-events:none}
#notices .notice{pointer-events:auto;box-sizing:border-box;max-width:720px;max-height:150px;overflow:auto;display:flex;gap:10px;align-items:flex-start;padding:8px 12px;border-radius:4px;border:1px solid #6b4c38;background:#2a1d15f2;box-shadow:0 2px 8px #0008}
#notices .notice.bad{border-color:#d0603f;background:#4a2015f5;color:#ffe0d0}
#notices .notice.good{border-color:#6f8f4a}
#notices .row{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
#bar{display:flex;gap:10px;align-items:center;padding:8px 12px;background:#2a1d15;border-top:1px solid #4a3426}
#bar input[type=range]{flex:1}
#soundbar{display:flex;align-items:center;font:12px system-ui,sans-serif;padding:4px 12px;background:#2a1d15;border-top:1px solid #3b2a1e}
#soundbar select{background:#4a3426;color:#eadcc0;border:1px solid #6b4c38;border-radius:3px;font:inherit}
button{background:#4a3426;color:#eadcc0;border:1px solid #6b4c38;border-radius:3px;padding:4px 10px;font:inherit;cursor:pointer}
button:disabled{opacity:.4;cursor:default}
button.on{background:#8a5a2b}
button.warn{background:#6b2f22;border-color:#a0503a}
#time{font-variant-numeric:tabular-nums;min-width:120px}
#status{padding:4px 12px;font-size:12px;color:#b8a789;background:#22180f;min-height:18px}
#side{width:390px;overflow:auto;background:#24190f;border-left:1px solid #4a3426;padding:10px 14px}
h1{font-size:16px;margin:4px 0 10px 70px}
.beat{padding:8px;margin:0 0 8px;border:1px solid #3b2a1e;border-radius:4px;cursor:pointer}
.beat.now{border-color:#c88a3c;background:#33241a}
.beat .h{display:flex;justify-content:space-between;color:#c8a878;font-size:12px}
.beat .text{margin:4px 0}
.beat .see{font-size:12px;color:#a8977a;font-family:system-ui,sans-serif}
.beat .facts{font-size:11px;color:#8f7f66;font-family:system-ui,sans-serif;margin-top:3px}
#session{font:12px/1.5 system-ui,sans-serif;border:1px solid #4a3426;border-radius:4px;padding:8px;margin:0 0 12px;background:#2a1d15}
#session .row{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
#session .ask{margin-top:6px;padding:6px;border:1px solid #a0503a;border-radius:3px;background:#3a1f17}
#session .done{margin-top:6px;color:#c8e0a0}
#session ol{margin:4px 0 0 18px;padding:0;color:#b8a789}
#checks{font:12px/1.45 system-ui,sans-serif;border:1px solid #4a3426;border-radius:4px;padding:8px;margin:0 0 12px;background:#2a1d15;max-height:180px;overflow:auto}
#checks .err{color:#ff9a7a;margin-top:3px}
#checks .warn{color:#d8c48a;margin-top:3px}
#checks .link{cursor:pointer;text-decoration:underline dotted}
#inspector{font:12px/1.5 system-ui,sans-serif;border:1px solid #6b4c38;border-radius:4px;padding:8px;margin:0 0 12px;background:#2e2017}
#inspector h2{font:bold 13px system-ui,sans-serif;margin:0 0 4px;color:#f0d8a8}
#inspector dl{display:grid;grid-template-columns:90px 1fr;gap:2px 8px;margin:0}
#inspector dt{color:#a8977a}
#inspector dd{margin:0;word-break:break-word}
#inspector .lock{color:#e0b070}
#inspector .bad{color:#ff9a7a}
button.mini{padding:0 5px;font:11px system-ui,sans-serif;margin-left:3px}
.strip{position:relative;height:30px;margin:6px 0 8px;background:#1c140f;border:1px solid #4a3426;border-radius:3px}
.strip .seg{position:absolute;top:0;bottom:0;border-right:1px solid #4a3426;font:10px system-ui,sans-serif;color:#8f7f66;padding:2px 3px;overflow:hidden;white-space:nowrap;box-sizing:border-box}
.strip .now{position:absolute;top:0;bottom:0;width:1px;background:#4a90e2}
.strip .handle{position:absolute;top:14px;width:10px;height:14px;margin-left:-5px;background:#e0b070;border-radius:2px;cursor:ew-resize;touch-action:none}
#layers{font:12px/1.4 system-ui,sans-serif;margin:0 0 12px}
#layers summary{cursor:pointer;color:#c8a878}
#layers .o{padding:2px 6px;border-radius:3px;cursor:pointer;display:flex;justify-content:space-between;gap:6px}
#layers .o:hover{background:#33241a}
#layers .o.sel{background:#5a3a22}
#layers .o .k{color:#8f7f66}
#replace .o{padding:3px 6px;border-radius:3px;cursor:pointer;display:flex;justify-content:space-between;gap:8px;font-size:12px}
#replace .o:hover{background:#4a3426}
#replace .o.other{opacity:.7}
#replace .k{white-space:nowrap;color:#a8977a}
#replace .k.released{color:#c8e0a0}
`;

/** What a drag can move: a place, a group, a word, an arrow, a flash. */
const MOVABLE = /^(places|groups|texts|arrows|flashes)\//;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, ...kids: (Node | string)[]) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  e.append(...kids);
  return e;
};

/** The session as the server tells it (src/studio/serve.ts `sessionState`). */
export interface Session {
  open: boolean;
  started: string | null;
  steps: number;
  batches: number;
  redo: number;
  scenes: string[];
  outside: string[];
  /** How many batches are the agent's. */
  agent: number;
  last: Batch[];
  /** This scene's file now, by sha256. */
  sha: string | null;
}
/** A batch as the server names it (src/studio/serve.ts `batchLine`). */
interface Batch {
  batch: number;
  who: string;
  op: string;
  target: string | null;
  scene: string;
  note: string | null;
  operations: number;
}

/** Asks the server for a session action; a refusal comes back as `refused` with the session as it stands. */
export async function sessionCall(path: string, payload?: unknown): Promise<{ session: Session; refused?: string; stale?: boolean; theirs?: Batch; scenes?: string[]; checks?: Record<string, Checks>; notes?: string[]; kept?: { branch: string; url: string | null; pushed: boolean; corrections?: number; problems: string[] } }> {
  const r = await fetch(path, payload === undefined ? { method: "POST" } : { method: "POST", body: JSON.stringify(payload) });
  const text = await r.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${path}: ${r.status} ${text}`);
  }
}

const clock = (iso: string | null) => (iso ? new Date(iso).toLocaleString("de-DE", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" }) : "");

export async function main(): Promise<void> {
  const query = new URLSearchParams(location.search);
  const name = query.get("scene")!;
  const look = { ...lookOf(query), orPainted: true };
  document.head.append(el("style", {}, CSS));
  document.body.append(el("div", { id: "status" }, "Lade die Bühne …"));
  // The stage and its paintings stay from edit to edit; what is missing is painted by workers (#369, #370, #371).
  const store = new PaintStore((text) => (document.getElementById("status")!.textContent = text));
  let { scene, assets, script }: { scene: Scene; assets: Assets; script: Script } = await loadScene(name, look, store);
  document.body.textContent = "";

  // ---- What the page has to say (#387) -----------------------------------------------------------------------------
  // Each subject has one notice over the picture; it stays until it is read (×) or the subject has something newer.
  const said = new Map<string, HTMLElement>();
  const say = (subject: string, what: Node | string | null, kind: "" | "bad" | "good" = "", ...actions: HTMLElement[]) => {
    said.get(subject)?.remove();
    said.delete(subject);
    if (!what) return;
    const close = el("button", { class: "mini", title: "Gelesen", "aria-label": "Gelesen" }, "×");
    const n = el("div", { class: `notice ${kind}`, "data-subject": subject }, el("div", {}, what, ...(actions.length ? [el("div", { class: "row" }, ...actions)] : [])), close);
    for (const b of [close, ...actions]) b.addEventListener("click", () => said.get(subject) === n && say(subject, null));
    said.set(subject, n);
    notices.append(n);
  };
  /** Why something did not work, in the owner's words. */
  const reason = (e: unknown) => (e instanceof TypeError && /fetch/i.test(e.message) ? "Das Studio antwortet nicht. Läuft „npm run studio“ noch im Terminal?" : german((e as Error).message));

  const canvas = el("canvas");
  const slider = el("input", { type: "range", min: "0", max: String(scene.seconds), step: "0.01", value: "0" }) as HTMLInputElement;
  const time = el("span", { id: "time" });
  const play = el("button", {}, "▶ Abspielen");
  const undo = el("button", { title: "Den letzten Schritt zurücknehmen (Strg+Z)" }, "↶");
  const redo = el("button", { title: "Den zurückgenommenen Schritt wieder anwenden (Strg+Umschalt+Z)" }, "↷");
  const free = el("button", { title: "Zwischen der Filmkamera und der freien Ansicht wechseln (C). Karte ziehen oder Mausrad beginnt die freie Ansicht; der Film ändert sich dabei nicht" }, "Freie Ansicht");
  const pill = el("span", { class: "pill" });
  const toFilm = el("button", { title: "Zurück zu dem, was der Zuschauer sieht (C)" }, "Zurück zur Filmkamera (C)");
  const notices = el("div", { id: "notices", role: "status" });
  const still = el("button", { title: "Dieses Bild in Chrome ohne Grafikkarte zeichnen lassen, wie der Film" }, "Standbild speichern");
  const status = el("div", { id: "status" });
  const soundNote = el("span", { style: "margin-left:8px" });
  // Work under way is said beside the sound's buttons; a failure is a notice.
  const sound = soundPlayer(name, (text) => {
    const working = text.endsWith("…");
    soundNote.textContent = working ? text : "";
    say("sound", working ? null : text, "bad");
  });
  const title = el("h1", {}, scene.file.title);
  const beatList = el("div", {});
  const sessionBox = el("div", { id: "session" });
  const inspector = el("div", { id: "inspector" });
  const checkBox = el("div", { id: "checks" });
  const timelineHost = el("div", { id: "timeline" });
  const layerList = el("div", { id: "layers" });
  let beats: HTMLElement[] = [];
  const buildBeats = () => {
    beats = scene.beats.map((b, i) => {
      const facts = script.beats[i]?.facts ?? [];
      const d = el(
        "div",
        { class: "beat" },
        el("div", { class: "h" }, el("span", {}, `${i + 1}. ${b.id}`), el("span", {}, `${b.start.toFixed(1)}–${b.end.toFixed(1)} s · ${b.words} Wörter`)),
        el("div", { class: "text" }, b.text),
        el("div", { class: "see" }, b.see),
        el("div", { class: "facts" }, facts.length ? `Fakten: ${facts.join(", ")}` : `ohne Fakt: ${script.beats[i]?.without_fact ?? "?"}`),
      );
      d.addEventListener("click", () => seek(b.start + 0.01));
      return d;
    });
    beatList.replaceChildren(...beats);
  };
  buildBeats();
  document.body.append(
    el("div", { id: "left" }, el("div", { id: "stage" }, canvas, el("div", { id: "view" }, pill, toFilm), notices), el("div", { id: "bar" }, play, slider, time, undo, redo, free, still), el("div", { id: "soundbar" }, sound.bar, soundNote), timelineHost, status),
    el("div", { id: "side" }, title, sessionBox, checkBox, inspector, layerList, beatList),
  );

  const timeline = mountTimeline(timelineHost, { seek: (s) => seek(s), select: (target) => select(target), retime: (o, field, second) => void retime(o, field, second) });
  const ctx = canvas.getContext("2d")!;
  // The scene opens as the viewer sees it, where it is first on screen; before that its camera shows nothing useful.
  let t = scene.file.on_screen?.length ? Math.min(...scene.file.on_screen.map((x) => timeOf(x.from, scene.beats))) + 0.01 : 0;
  /** The free view, or null while the film's camera is shown (#384). */
  let view: View | null = null;
  let pending = false;

  const size = () => {
    const host = canvas.parentElement!.getBoundingClientRect();
    const w = Math.max(320, Math.floor(Math.min(host.width, (host.height * 16) / 9)));
    const h = Math.round((w * 9) / 16);
    const dpr = window.devicePixelRatio || 1;
    [canvas.width, canvas.height] = [Math.round(w * dpr), Math.round(h * dpr)];
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
  };
  // ---- Selection and the inspector (#249) ---------------------------------------------------------------------------
  let selected: string | null = null;
  let all: Obj[] = [];
  /** What the scene's checks say now (#253): errors, warnings and the object each names. */
  let checks: Checks = { errors: [], warnings: [], objects: {} };
  let checking = 0;
  /** Asks for the checks after the picture is there (#369); an answer that a later edit overtook is dropped. */
  const recheck = async () => {
    const mine = ++checking;
    checkBox.replaceChildren(el("div", {}, el("b", {}, "Prüfungen "), "laufen …"));
    let now: Checks | undefined;
    try {
      now = ((await (await fetch(`/checks?scene=${encodeURIComponent(name)}`)).json()) as { checks?: Record<string, Checks> }).checks?.[name];
    } catch {
      /* said below */
    }
    if (mine !== checking) return;
    checks = now ?? { errors: ["the checks could not run: no answer"], warnings: [], objects: {} };
    showChecks();
    showLayers();
    // A question the inspector asks stays open.
    if (!inspector.querySelector(".ask")) showInspector();
    if (session) showSession();
    redraw();
  };
  const showChecks = () => {
    const line = (text: string, cls: string) => {
      const d = el("div", { class: cls, title: text }, german(text));
      const target = problemTarget(text);
      if (target) {
        d.classList.add("link");
        d.addEventListener("click", () => select(target));
      }
      return d;
    };
    checkBox.replaceChildren(
      el("div", {}, el("b", {}, "Prüfungen "), checks.errors.length || checks.warnings.length ? `${checks.errors.length} Fehler, ${checks.warnings.length} Warnungen` : "alles in Ordnung"),
      ...checks.errors.map((x) => line(x, "err")),
      ...checks.warnings.map((x) => line(x, "warn")),
    );
  };
  /** A drag of the selected thing under way, in canvas pixels. */
  let moving: { dx: number; dy: number; alt: boolean } | null = null;
  const LAYER_NAMES: Record<string, string> = { places: "Orte", groups: "Gruppen", texts: "Texte", arrows: "Pfeile", flashes: "Blitze", smoke: "Rauch", fights: "Kämpfe", volleys: "Salven", highlights: "Hervorhebungen", camera: "Kamera", moods: "Stimmungen", time: "Licht", realms: "Reiche", grows: "Wachsen", spotlights: "Scheinwerfer" };
  const showLayers = () => {
    all = objects(scene);
    timeline.update(scene, all, selected);
    const byLayer = new Map<string, Obj[]>();
    for (const o of all) byLayer.set(o.layer, [...(byLayer.get(o.layer) ?? []), o]);
    layerList.replaceChildren(
      ...[...byLayer].map(([layer, list]) => {
        const d = el("details", { open: "" }, el("summary", {}, `${LAYER_NAMES[layer] ?? layer} (${list.length})`));
        for (const o of list) {
          const row = el("div", { class: `o${o.target === selected ? " sel" : ""}`, "data-target": o.target }, el("span", {}, `${checks.objects[o.target] ? "⚠ " : ""}${o.locked ? "🔒 " : ""}${o.label}`), el("span", { class: "k" }, o.times[0]?.written ?? ""));
          row.addEventListener("click", () => select(o.target));
          d.append(row);
        }
        return d;
      }),
    );
  };
  const showInspector = () => {
    const o = all.find((x) => x.target === selected);
    if (!o) {
      inspector.replaceChildren(el("div", {}, "Klick auf ein Ding im Bild oder in der Liste: was es ist, was es belegt, ob es gesperrt ist."));
      return;
    }
    const rows: [string, string | Node][] = [];
    if (o.element) rows.push(["Element", `${o.element.id} (${o.element.family}, ${o.element.status}): ${o.element.what}`], ["steht für", o.element.stands_for]);
    if (o.side) rows.push(["Seite", o.side]);
    for (const w of o.times) rows.push([w.field, timeRow(o, w)]);
    rows.push(["Fakten", o.facts.length ? o.facts.join(", ") : "keine"]);
    if (o.assume) rows.push(["angenommen", o.assume]);
    if (o.why) rows.push(["warum", o.why]);
    if (o.without_fact) rows.push(["ohne Fakt", o.without_fact]);
    if (o.note) rows.push(["Notiz", o.note]);
    for (const [k, v] of Object.entries(o.fields)) if (typeof v !== "object" || v === null || JSON.stringify(v).length < 80) rows.push([k, JSON.stringify(v)]);
    rows.push(["gesperrt", el("span", { class: o.locked ? "lock" : "" }, o.locked === "file" ? "ja, die ganze Szene" : o.locked ? "ja, von Hand (der Agent lässt es)" : "nein")]);
    for (const c of checks.objects[o.target] ?? []) rows.push(["⚠ Prüfung", el("span", { class: "bad", title: c }, german(c))]);
    if (o.layer === "groups") {
      let moves: string | null = null;
      try {
        moves = whatMoves(scene, o.target.slice(7), t);
      } catch {
        moves = null;
      }
      rows.push(["jetzt bewegt", moves ? (moves.startsWith("intent") ? `von der Absicht: ${moves.slice(7)}` : `vom Schlüssel ${moves.slice(7)}`) : "steht noch nirgends"]);
      const k = el("button", { class: "mini", title: "Die Gruppe genau da festhalten, wo sie jetzt steht: ein Schlüssel zu dieser Sekunde, der die Regel (Marsch, Absicht) hier überschreibt" }, "◆ Schlüssel hier");
      k.addEventListener("click", () => void groupKeyHere(o));
      rows.push(["Schlüssel", k]);
    }
    if (o.layer === "camera" || o.layer === "groups") {
      const raw = getThing(scene.file, o.target);
      if (o.layer === "camera" && raw) rows.push(["Übergang", easePick(o.target, raw.ease as string | undefined)]);
    }
    if (o.layer === "groups") {
      const b = el("button", { class: "mini", title: "Als ein anderes Element des Katalogs zeichnen; Ort, Zeiten, Seite und Belege bleiben" }, "Ersetzen …");
      b.addEventListener("click", () => void replaceList(o));
      rows.push(["Element", b]);
    }
    if (MOVABLE.test(o.target)) rows.push(["ziehen", "Ausgewähltes im Bild ziehen verschiebt es (eine Gruppe ganz; mit Alt nur ihren Schlüssel zu dieser Sekunde) und sperrt es."]);
    inspector.replaceChildren(el("h2", {}, o.label), el("div", { class: "k" }, o.target), ...(o.times.length ? [strip(o)] : []), el("dl", {}, ...rows.flatMap(([k, v]) => [el("dt", {}, k), el("dd", {}, v)])));
  };
  // ---- Evidence for hand edits (#254) ----------------------------------------------------------------------------------
  /**
   * Before a hand edit: a thing nothing backs needs a one-line why; a thing backed by facts asks whether they still hold
   * for the new place. Resolves to the extra operations (a `set why`), or null when the owner cancels. The editor never
   * writes a fact or a citation.
   */
  const evidenceFor = (o: Obj, what: string): Promise<Record<string, unknown>[] | null> => {
    const raw = getThing(scene.file, o.target);
    const has = raw ? backing(raw) : null;
    if (has === "assume" || has === "why" || has === "without_fact" || (has === "facts" && what !== "move")) return Promise.resolve([]);
    return new Promise((done) => {
      const input = el("input", { type: "text", placeholder: "warum hier und so, in einem Satz", style: "width:100%;box-sizing:border-box;margin-top:4px" }) as HTMLInputElement;
      const ok = el("button", {}, "Mit diesem Warum");
      const still = el("button", {}, "Die Fakten gelten noch");
      const no = el("button", {}, "Abbrechen");
      const box = el(
        "div",
        { class: "ask", id: "why" },
        el("div", {}, has === "facts" ? `${o.label} stützt sich auf ${(raw!.facts ?? []).join(", ")}. Gilt das auch für den neuen Ort? Sonst sag in einem Satz, warum es dort steht.` : `${o.label} hat keinen Fakt und kein Warum. Sag in einem Satz, warum es ${what === "move" ? "dort steht" : what === "replace" ? "so gezeichnet wird" : "dann geschieht"}; der Film behauptet sonst etwas, das keine Quelle sagt.`),
        input,
        el("div", { class: "row" }, ok, ...(has === "facts" ? [still] : []), no),
      );
      const finish = (v: Record<string, unknown>[] | null) => {
        box.remove();
        done(v);
      };
      ok.addEventListener("click", () => {
        const why = input.value.trim();
        if (!why) return input.focus();
        finish([{ op: "set", scene: name, target: o.target, field: "why", value: why }]);
      });
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") ok.click();
        e.stopPropagation();
      });
      still.addEventListener("click", () => finish([]));
      no.addEventListener("click", () => finish(null));
      inspector.prepend(box);
      input.focus();
    });
  };

  // ---- Replace from the catalogue (#252) -------------------------------------------------------------------------------
  const replaceList = async (o: Obj) => {
    const answer = await fetch(`/elements?scene=${encodeURIComponent(name)}&target=${encodeURIComponent(o.target)}`).then((x) => x.json()).catch((e: unknown) => ({ failed: e }));
    if (answer.failed) return say("elements", `Der Katalog lässt sich nicht laden. ${reason(answer.failed)}`, "bad");
    say("elements", null);
    const r = answer as { candidates?: { id: string; family: string; what: string; status: string; release: string; fits: boolean }[]; refused?: string };
    const no = el("button", {}, "Abbrechen");
    const rows = (r.candidates ?? []).map((c) => {
      const d = el("div", { class: `o cand${c.fits ? "" : " other"}`, "data-element": c.id }, el("span", {}, el("b", {}, c.id), ` ${c.what}`), el("span", { class: `k ${c.release}` }, c.release === "released" ? "freigegeben" : c.release === "lapsed" ? "Freigabe verfallen" : c.status === "draft" ? "Entwurf" : c.status));
      d.addEventListener("click", async () => {
        box.remove();
        const extra = await evidenceFor(o, "replace");
        if (!extra) return;
        const ops: Record<string, unknown>[] = [{ op: "replace", scene: name, target: o.target, element: c.id }, ...extra];
        if (!o.locked) ops.push({ op: "lock", scene: name, target: o.target });
        await act("/session/apply", { ops, note: `${o.element?.id ?? "?"} ersetzt durch ${c.id}` });
      });
      return d;
    });
    const box = el("div", { class: "ask", id: "replace" }, el("div", {}, r.refused ? german(r.refused) : `${o.label} zeichnen als … (Freigegebene zuerst; die Farbe kommt von der Seite, aus dem Theme)`), ...rows, el("div", { class: "row" }, no));
    no.addEventListener("click", () => box.remove());
    inspector.prepend(box);
  };

  const beatTimeOfAt = (second: number) => beatTimeOf(second, scene.beats);

  // ---- Keys (#256, #257, #258) ---------------------------------------------------------------------------------------
  /** A picker of eases for a key already in the file: one `set` per change. */
  const easePick = (target: string, now: string | undefined) => {
    const pick = el("select", {}, ...EASES.map((e) => el("option", { value: e, ...(e === (now ?? "in-out") ? { selected: "" } : {}) }, e)));
    pick.addEventListener("change", () => act("/session/apply", { ops: [{ op: "set", scene: name, target, field: "ease", value: pick.value }], note: `Übergang ${pick.value}` }));
    return pick;
  };
  const keyEase = el("select", { title: "Wie die Kamera zum neuen Bild kommt" }, ...EASES.map((e) => el("option", { value: e, ...(e === "in-out" ? { selected: "" } : {}) }, e)));
  const keySeconds = el("input", { type: "number", min: "0", step: "0.5", value: "2", style: "width:46px", title: "Sekunden bis zum neuen Bild (0: Schnitt)" }) as HTMLInputElement;
  const keyCam = el("button", { title: "Das Bild, wie es jetzt ist (frei verschoben und gezoomt), als Kamera-Schlüssel zu dieser Sekunde" }, "◆ Kamera hier");
  timeline.extra.append(keyCam, keyEase, keySeconds, el("span", {}, "s"));
  keyCam.addEventListener("click", async () => {
    const v = view ?? momentOf(scene, t).view;
    const key = keyHere(t, scene.beats, { x: v.x, y: v.y, width_km: (v.mpu * 1280) / 1000 }, keyEase.value as Ease, Number(keySeconds.value) || 0);
    const index = withKey(scene.file.camera, key, scene.beats).indexOf(key);
    const r = await act("/session/apply", { ops: [{ op: "key", scene: name, target: "camera", key }, { op: "lock", scene: name, target: `camera/${index}` }], note: `Kamera-Schlüssel ${key.at}` });
    if (r && !r.refused) setFree(false);
  });
  /** A group's key at this second where its marks stand now (#257): overrides the rule from here, locked by hand. */
  const groupKeyHere = async (o: Obj) => {
    const id = o.target.slice(7);
    const marks = momentOf(scene, t).marks.filter((k) => k.group === id && k.falling === 0).sort((a, b) => a.index - b.index);
    const g = scene.file.groups.find((x) => x.id === id)!;
    if (marks.length !== g.count) {
      return say("change", `${id} zeigt zu dieser Sekunde ${marks.length} von ${g.count} Zeichen; ein Schlüssel braucht alle. Wähle eine Sekunde, zu der die Gruppe ganz zu sehen ist.`, "bad");
    }
    const extra = await evidenceFor(o, "move");
    if (!extra) return;
    const key = { at: beatTimeOfAt(t), points: marks.map((k) => [Math.round(k.x), Math.round(k.y)]), alpha: 1, ease: keyEase.value };
    const ops: Record<string, unknown>[] = [{ op: "key", scene: name, target: `${o.target}/keys`, key }, ...extra];
    if (!o.locked) ops.push({ op: "lock", scene: name, target: o.target });
    await act("/session/apply", { ops, note: `Schlüssel für ${id} bei ${key.at}` });
  };

  // ---- Retiming (#251): a time is set as beat + offset, one undo step with the lock ----------------------------------
  const retime = async (o: Obj, field: string, second: number) => {
    const written = beatTimeOfAt(Math.min(scene.seconds, Math.max(0, second)));
    const extra = await evidenceFor(o, "retime");
    if (!extra) return showInspector();
    const ops: Record<string, unknown>[] = [retimeOp(name, o.target, field, written), ...extra];
    if (!o.locked) ops.push({ op: "lock", scene: name, target: o.target });
    return act("/session/apply", { ops, note: `${field} auf ${written}` });
  };
  const timeRow = (o: Obj, w: Obj["times"][number]) => {
    const kids: (Node | string)[] = [`${w.written}${w.second === null ? " (nicht lesbar)" : ` = ${w.second.toFixed(2)} s`} `];
    if (w.second !== null) {
      const s0 = w.second;
      const b = (label: string, title: string, to: () => number) => {
        const x = el("button", { class: "mini", title }, label);
        x.addEventListener("click", () => retime(o, w.field, to()));
        return x;
      };
      kids.push(b("−0,5", "eine halbe Sekunde früher", () => s0 - 0.5), b("+0,5", "eine halbe Sekunde später", () => s0 + 0.5), b("jetzt", "auf die Sekunde des Schiebers", () => t));
    }
    return el("span", {}, ...kids);
  };
  /** The scene's beats as a bar, with a handle for each of the object's times; dragging a handle retimes it. */
  const strip = (o: Obj) => {
    const bar = el("div", { class: "strip" });
    for (const b of scene.beats) bar.append(el("div", { class: "seg", style: `left:${(b.start / scene.seconds) * 100}%;width:${((b.end - b.start) / scene.seconds) * 100}%`, title: b.id }, b.id));
    bar.append(el("div", { class: "now", style: `left:${(t / scene.seconds) * 100}%` }));
    for (const w of o.times) {
      if (w.second === null) continue;
      const h = el("div", { class: "handle", style: `left:${(w.second / scene.seconds) * 100}%`, title: `${w.field}: ${w.written}` });
      h.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        h.setPointerCapture(e.pointerId);
        const r = bar.getBoundingClientRect();
        const at = (x: number) => (Math.min(r.right, Math.max(r.left, x)) - r.left) / r.width * scene.seconds;
        const move = (ev: PointerEvent) => {
          h.style.left = `${(at(ev.clientX) / scene.seconds) * 100}%`;
          h.title = beatTimeOfAt(at(ev.clientX));
          status.textContent = `${w.field} → ${h.title}`;
        };
        const up = (ev: PointerEvent) => {
          h.removeEventListener("pointermove", move);
          h.removeEventListener("pointerup", up);
          if (Math.abs(ev.clientX - e.clientX) > 2) void retime(o, w.field, at(ev.clientX));
        };
        h.addEventListener("pointermove", move);
        h.addEventListener("pointerup", up);
      });
      bar.append(h);
    }
    return bar;
  };

  const select = (target: string | null) => {
    selected = target;
    showLayers();
    showInspector();
    redraw();
  };
  /**
   * Where things are in the picture as it is drawn (blocks stand on raised ground seen from a slant), and how far from
   * them a click still means them. The camera is pointed first, since a click may come before the next picture.
   */
  const spotsNow = (m: ReturnType<typeof momentOf>, scale: number, v: View) => {
    assets.blocks?.aim(v, canvas.width, canvas.height);
    return spots(scene, m, v, canvas.width, canvas.height, scale, assets.blocks && ((p) => assets.blocks!.px(p)));
  };
  /** Rings round the selected thing and round what a check finds wrong, drawn over the frame; never part of a still. */
  const ring = (m: ReturnType<typeof momentOf>, scale: number, v: View) => {
    const shown = spotsNow(m, scale, v);
    for (const p of shown.filter((x) => checks.objects[x.target])) {
      ctx.save();
      ctx.strokeStyle = "#ff6a4a";
      ctx.lineWidth = 2 * (window.devicePixelRatio || 1);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 12 * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (!selected) return;
    for (const p of shown.filter((x) => x.target === selected)) {
      const [dx, dy] = moving ? [moving.dx, moving.dy] : [0, 0];
      ctx.save();
      ctx.strokeStyle = moving ? "#fff2c0" : "#ffd27a";
      ctx.lineWidth = 2 * (window.devicePixelRatio || 1);
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(p.x + dx, p.y + dy, 16 * scale, 0, Math.PI * 2);
      ctx.stroke();
      if (moving) {
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + dx, p.y + dy);
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  const render = () => {
    pending = false;
    const m = momentOf(scene, t);
    const scale = Math.min(canvas.width, canvas.height) / UNITS;
    drawFrame(ctx, assets, scene, m, scale, view ?? m.view);
    ring(m, scale, view ?? m.view);
    time.textContent = `${t.toFixed(2)} / ${scene.seconds.toFixed(2)} s`;
    timeline.setTime(t);
    beats.forEach((d, i) => d.classList.toggle("now", i === m.beat.index));
    const v = view ?? m.view;
    status.textContent = `${view ? "Freie Ansicht" : "Filmkamera"} · Bildbreite ${((v.mpu * 1280) / 1000).toFixed(1)} km · Mitte ${(v.x / 1000).toFixed(1)} / ${(v.y / 1000).toFixed(1)} km`;
  };
  const redraw = () => {
    if (!pending) {
      pending = true;
      requestAnimationFrame(render);
    }
  };
  const setTime = (s: number) => {
    t = Math.min(scene.seconds, Math.max(0, s));
    slider.value = String(t);
    redraw();
  };
  /** A second the owner chose: the picture goes there, and the sound plays a snippet of it, or plays on from it (#334). */
  const seek = (s: number) => {
    setTime(s);
    if (playing) sound.play(t, () => t);
    else sound.scrub(t);
  };
  const setFree = (on: boolean) => {
    // Leaving the film's camera while it plays pauses it: the picture would no longer be the film.
    if (on && !view && playing) stop();
    view = on ? { ...(view ?? momentOf(scene, t).view) } : null;
    free.textContent = on ? "Filmkamera" : "Freie Ansicht";
    canvas.parentElement!.classList.toggle("free", on);
    pill.textContent = on ? "Freie Ansicht · der Film ändert sich nicht" : "Filmkamera · so sieht es der Zuschauer";
    redraw();
  };

  /** The tiles the scene's own camera will need, painted ahead while nothing else is asked for. */
  const paintAhead = () => {
    if (assets.blocks) return;
    const views: View[] = [];
    for (let s = 0; s <= scene.seconds; s++) views.push(momentOf(scene, s).view);
    store.ahead(views, canvas.width, canvas.height, Math.min(canvas.width, canvas.height) / UNITS);
  };
  /** What the owner should know of how this scene is drawn: still the old look, or slowly. */
  const saysLook = () => {
    if (assets.notInBlocks) say("look", `Diese Szene ist noch im alten Look gezeichnet: ${german(assets.notInBlocks)}`);
    else if (assets.blocks && !assets.blocks.card) {
      assets.blocks.ss = 1;
      say("look", "Dieser Browser zeichnet ohne Grafikkarte, deshalb ist der Editor langsam. In Chrome unter Einstellungen › System „Grafikbeschleunigung verwenden“ einschalten.", "bad");
    } else say("look", null);
  };
  let loading = 0;
  /**
   * Loads the scene again from its file, keeping the second and the camera: what the page shows is what is on disk. The
   * painted stage stays (paint-store.ts); a stage or realms rebuilt meanwhile show when the page is opened again.
   */
  const reload = async () => {
    const mine = ++loading;
    let next;
    try {
      next = await loadScene(name, look, store);
    } catch (e) {
      if (mine === loading) say("load", `Die Szene lässt sich nicht neu laden; das Bild zeigt noch den alten Stand. ${reason(e)}`, "bad", again("Nochmal laden", () => void reload()));
      return;
    }
    if (mine !== loading) return;
    say("load", null);
    ({ scene, assets, script } = next);
    saysLook();
    slider.max = String(scene.seconds);
    title.textContent = scene.file.title;
    buildBeats();
    showLayers();
    showInspector();
    setTime(t);
    paintAhead();
    // The beats may have moved: the sound follows the file too.
    void sound.reload();
  };

  /**
   * Moves the selected thing by a drag of dx, dy canvas pixels, as one undo step: the move and, unless it is locked
   * already, the lock that tells the agent to leave it (#250). A caption on the picture moves to its new spot.
   */
  const moveSelected = async (dx: number, dy: number, alt: boolean) => {
    const target = selected!;
    const m = momentOf(scene, t);
    const v = view ?? m.view;
    const scale = Math.min(canvas.width, canvas.height) / UNITS;
    // On raised ground the way goes from the place under the thing to the place under the pointer.
    const over = (): [number, number] => {
      const at = spotsNow(m, scale, v).find((x) => x.target === target);
      if (!assets.blocks || !at) return [(dx / scale) * v.mpu, (-dy / scale) * v.mpu];
      const [p, q] = [assets.blocks.ground(at.x, at.y), assets.blocks.ground(at.x + dx, at.y + dy)];
      return [q[0] - p[0], q[1] - p[1]];
    };
    const by = over().map(Math.round) as [number, number];
    const o = all.find((x) => x.target === target)!;
    const ops: Record<string, unknown>[] = [];
    const text = /^texts\/(\d+)$/.exec(target);
    const screen = text ? scene.file.texts[Number(text[1])]?.screen : undefined;
    if (screen) ops.push({ op: "move", scene: name, target, to: [Math.round((screen[0] + dx / canvas.width) * 1000) / 1000, Math.round((screen[1] + dy / canvas.height) * 1000) / 1000] });
    else if (alt && target.startsWith("groups/")) {
      // Only the key in effect at this second.
      const times = o.times.filter((w) => w.field.startsWith("keys/"));
      const k = times.filter((w) => w.second !== null && w.second <= t + 1e-6).at(-1) ?? times[0]!;
      ops.push({ op: "move", scene: name, target: `${target}/${k.field}`, by });
    } else ops.push({ op: "move", scene: name, target, by });
    const extra = await evidenceFor(o, "move");
    if (!extra) return redraw();
    ops.push(...extra);
    if (!o.locked) ops.push({ op: "lock", scene: name, target });
    await act("/session/apply", { ops, note: `gezogen um ${by[0]} m Ost, ${by[1]} m Nord` });
  };

  // ---- The session (#248) -----------------------------------------------------------------------------------------
  let session: Session | null = null;
  /** The newest batch the page has seen, to tell what somebody else did since. */
  let newest = 0;
  const again = (text: string, then: () => void) => {
    const b = el("button", {}, text);
    b.addEventListener("click", then);
    return b;
  };
  const count = (n: number) => `${n} ${n === 1 ? "Änderung" : "Änderungen"}`;
  /** Whose changes a session holds, in words. */
  const whose = (s: Session) => [...(s.batches - s.agent ? [`${count(s.batches - s.agent)} von dir`] : []), ...(s.agent ? [`${count(s.agent)} vom Agenten`] : [])].join(" und ");
  const batchText = (b: Batch) => `${b.note ?? `${b.op}${b.target ? ` ${b.target}` : ""}`}${b.scene !== name ? ` (${b.scene})` : ""}`;
  const showSession = () => {
    const s = session!;
    undo.toggleAttribute("disabled", !s.batches);
    redo.toggleAttribute("disabled", !s.redo);
    const kids: (Node | string)[] = [];
    if (!s.open) kids.push(el("div", {}, "Keine offene Sitzung. Jede Änderung beginnt eine; Verwerfen setzt alles zurück, Behalten macht einen Branch und einen Pull Request."));
    else {
      kids.push(el("div", {}, el("b", {}, "Sitzung "), `seit ${clock(s.started)} · ${count(s.batches)}${s.redo ? ` · ${s.redo} zurückgenommen` : ""} · ${s.scenes.join(", ")}`));
      if (s.last.length) kids.push(el("ol", { start: String(s.batches - s.last.length + 1) }, ...s.last.map((b) => el("li", {}, el("b", {}, b.who === "agent" ? "Agent: " : "Du: "), batchText(b)))));
      if (s.outside.length) kids.push(el("div", { class: "ask" }, `Von außen geändert, seit die Sitzung sie schrieb: ${s.outside.join(", ")}.`));
      const discard = el("button", { class: "warn", title: "Jede berührte Szene so zurückschreiben, wie sie zu Beginn war" }, "Sitzung verwerfen");
      const keepIt = el("button", { title: checks.errors.length ? "Erst die Fehler der Prüfungen beheben (oder zurücknehmen)" : "Die Änderungen auf einem Branch edit/SZENE-DATUM festhalten und einen Pull Request öffnen" }, "Behalten …");
      if (checks.errors.length) keepIt.setAttribute("disabled", "");
      discard.addEventListener("click", askDiscard);
      keepIt.addEventListener("click", () => ask(`${whose(s)} an ${s.scenes.join(", ")} auf einem Branch festhalten und einen Pull Request öffnen?`, "Ja, behalten", () => act("/session/keep")));
      kids.push(el("div", { class: "row" }, discard, keepIt));
    }
    sessionBox.replaceChildren(...kids);
  };
  const ask = (question: string, yes: string, then: () => void) => {
    const ok = el("button", { class: "warn" }, yes);
    const no = el("button", {}, "Abbrechen");
    ok.addEventListener("click", then);
    say("change", question, "", ok, no);
  };
  const askDiscard = () => {
    const s = session!;
    ask(`Alles verwerfen: ${whose(s)}? ${s.scenes.join(", ")} ${s.scenes.length === 1 ? "wird" : "werden"} so zurückgeschrieben, wie zu Beginn der Sitzung.`, "Ja, verwerfen", () => act("/session/discard"));
  };
  /** Takes over the session as the server tells it, and says what somebody else did since the page last looked. */
  const take = (s: Session, mine: number[] = []) => {
    // A new session counts its batches from 1 again.
    if (s.started !== session?.started) newest = 0;
    const theirs = s.last.filter((b) => b.batch > newest && b.who === "agent" && !mine.includes(b.batch));
    newest = Math.max(newest, ...s.last.map((b) => b.batch));
    session = s;
    showSession();
    return theirs;
  };
  const agentDid = (theirs: Batch[]) => say("outside", `Der Agent hat etwas geändert: ${theirs.map(batchText).join("; ")}`);

  type Answer = Awaited<ReturnType<typeof sessionCall>>;
  let line: Promise<unknown> = Promise.resolve();
  let waiting = 0;
  /**
   * One session action; the scene is loaded again when the action wrote its file. Actions go one after another, each
   * with the scene file's sha256 the page last saw: the server refuses one that rests on an older file, so trying again
   * after a lost answer never makes a change twice (#387). Undefined when the server gave no answer.
   */
  const act = (path: string, payload?: unknown, retry?: string): Promise<Answer | undefined> => {
    waiting++;
    const mine = line.then(() => send(path, payload, retry)).finally(() => waiting--);
    line = mine.catch(() => {});
    return mine;
  };
  const send = async (path: string, payload: unknown, retry?: string): Promise<Answer | undefined> => {
    const base = retry ?? session!.sha ?? "";
    let r: Answer;
    try {
      r = await sessionCall(`${path}${path.includes("?") ? "&" : "?"}checks=later&scene=${encodeURIComponent(name)}&base=${base}`, payload);
    } catch (e) {
      say("change", `Nicht gespeichert. ${reason(e)}`, "bad", again("Nochmal versuchen", () => void act(path, payload, base)));
      return undefined;
    }
    const changed = r.session.sha !== session!.sha;
    const theirs = take(r.session, r.refused ? [] : r.session.last.slice(-1).map((b) => b.batch));
    if (theirs.length) agentDid(theirs);
    if (r.stale) say("change", retry === undefined ? "Die Szene wurde inzwischen geändert und ist neu geladen. Deine letzte Änderung ist nicht drin; mach sie bitte noch einmal." : "Die Szene hat sich seit dem Fehler geändert und ist neu geladen. Vielleicht war deine Änderung doch angekommen: Sieh nach, bevor du sie noch einmal machst.", "bad");
    else if (r.theirs) ask(`Der letzte Schritt ist vom Agenten: ${batchText(r.theirs)}${r.theirs.operations > 1 ? ` (${r.theirs.operations} Teile)` : ""}. Trotzdem zurücknehmen?`, "Ja, zurücknehmen", () => act("/session/undo?theirs=1"));
    else if (r.refused) {
      if (path === "/session/discard" && r.session.outside.length) ask(`${german(r.refused)} Trotzdem alles zurückschreiben, auch was von außen kam?`, "Ja, alles zurück", () => act("/session/discard?force=1"));
      else say("change", german(r.refused), "bad");
    } else if (r.kept) {
      const k = r.kept;
      say("change", el("div", {}, `Behalten auf ${k.branch}${k.pushed ? " (hochgeladen)" : ""}. ${k.corrections ? `${k.corrections} ${k.corrections === 1 ? "Korrektur" : "Korrekturen"} für den Szenen-Designer festgehalten. ` : ""}`, ...(k.url ? [el("a", { href: k.url, target: "_blank" }, k.url.includes("/pull/") ? "Pull Request" : "Pull Request öffnen")] : []), ...(k.problems.length ? [el("div", {}, k.problems.map(german).join(" · "))] : [])), k.problems.length ? "bad" : "good");
    } else say("change", r.notes?.length ? r.notes.join(" · ") : null, "good");
    if (changed || r.scenes?.includes(name)) {
      await reload();
      void recheck();
    }
    return r;
  };

  // ---- What others change while the page is open (#388) ----------------------------------------------------------------
  /** The owner's hand is on something, or a question is open: the scene must not change under it. */
  let held = false;
  addEventListener("pointerdown", () => (held = true), true);
  for (const e of ["pointerup", "pointercancel", "blur"]) addEventListener(e, () => (held = false), true);
  const busy = () => waiting > 0 || held || !!moving || !!inspector.querySelector(".ask");
  const sessionNow = async () => (await (await fetch(`/session?scene=${encodeURIComponent(name)}`)).json()) as Session;
  let silent = 0;
  const watch = async () => {
    try {
      let now = await sessionNow();
      if (silent > 1) say("server", null);
      silent = 0;
      if (!busy() && now.sha !== session!.sha) {
        // The files are written just before the journal: a moment later it says who it was.
        await new Promise((ok) => setTimeout(ok, 300));
        now = await sessionNow();
      }
      if (!busy()) {
        const changed = now.sha !== session!.sha;
        const theirs = take(now);
        if (theirs.length) agentDid(theirs);
        else if (changed) say("outside", "Die Szene wurde außerhalb des Editors geändert und ist neu geladen.");
        if (changed) {
          await reload();
          void recheck();
        }
      }
    } catch (e) {
      if (++silent === 2) say("server", reason(e), "bad");
    }
    setTimeout(watch, 1500);
  };

  session = await sessionNow();
  take(session);
  if (session.open && session.started) {
    // A session left open (by a crash, or a closed window): resume it, or discard it.
    const drop = el("button", { class: "warn" }, "Verwerfen …");
    const box = el("div", { id: "resume" }, `Eine Sitzung von ${clock(session.started)} ist noch offen (${count(session.batches)} an ${session.scenes.join(", ")}).`);
    drop.addEventListener("click", askDiscard);
    say("resume", box, "", el("button", {}, "Weitermachen"), drop);
  }
  setTimeout(watch, 1500);
  undo.addEventListener("click", () => act("/session/undo"));
  redo.addEventListener("click", () => act("/session/redo"));
  /** For the editor's tools (#249 on) and tests: one change as one batch of operations by the owner. */
  (window as unknown as { studio: unknown }).studio = { apply: (ops: unknown[], note?: string) => act("/session/apply", { ops, ...(note ? { note } : {}) }), time: () => t, scene: () => scene, select: (target: string | null) => select(target), selected: () => selected, view: () => view ?? momentOf(scene, t).view, free: () => view !== null };

  slider.addEventListener("input", () => seek(Number(slider.value)));
  free.addEventListener("click", () => setFree(!view));
  toFilm.addEventListener("click", () => setFree(false));
  let playing = false;
  let last = 0;
  let frame = 0;
  const tick = (now: number) => {
    if (!playing) return;
    // The sound is the clock while it plays (#334); before its stems are in, the frame clock.
    setTime(sound.time() ?? t + (now - last) / 1000);
    last = now;
    if (t >= scene.seconds) stop();
    else frame = requestAnimationFrame(tick);
  };
  const stop = () => {
    playing = false;
    // Without this, play, pause and play within one frame leaves two loops running (#428).
    cancelAnimationFrame(frame);
    sound.stop();
    play.textContent = "▶ Abspielen";
  };
  play.addEventListener("click", (click) => {
    // Play shows the film, so it goes back to its camera; with Shift the free view stays, to watch from there (#384).
    if (!playing && !click.shiftKey) setFree(false);
    if (playing) return stop();
    if (t >= scene.seconds) setTime(0);
    playing = true;
    play.textContent = "❚❚ Pause";
    sound.play(t, () => t);
    last = performance.now();
    frame = requestAnimationFrame(tick);
  });
  addEventListener("keydown", (e) => {
    if ((e.target as HTMLElement).tagName === "INPUT" && (e.target as HTMLInputElement).type !== "range") return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      (e.shiftKey ? redo : undo).click();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
      e.preventDefault();
      redo.click();
    } else if (e.key === " ") {
      e.preventDefault();
      // A held key repeats: only the first press counts.
      if (!e.repeat) play.dispatchEvent(new MouseEvent("click", { shiftKey: e.shiftKey }));
    } else if (e.key.toLowerCase() === "c" && !e.ctrlKey && !e.metaKey && !e.altKey && (e.target as HTMLElement).tagName !== "SELECT") {
      setFree(!view);
    } else if (e.key === "ArrowRight") seek(t + (e.shiftKey ? 1 : 0.1));
    else if (e.key === "ArrowLeft") seek(t - (e.shiftKey ? 1 : 0.1));
  });

  // Pan and zoom: a drag on the map or the wheel begins the free view; a click never does (#384).
  let drag: { x: number; y: number } | null = null;
  let down: { x: number; y: number } | null = null;
  /** Pixels a pressed pointer may tremble and still be a click. */
  const CLICK = 4;
  /** Ground metres up the picture for one across: more than one where the camera looks down slanted. */
  const lean = () => (assets.blocks ? assets.blocks.lean : 1);
  /** Canvas pixels of a pointer event. */
  const canvasAt = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    const k = canvas.width / r.width;
    return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k, k };
  };
  canvas.addEventListener("pointerdown", (e) => {
    down = { x: e.clientX, y: e.clientY };
    // On the selected thing, a drag moves it (#250); anywhere else it pans.
    if (selected && MOVABLE.test(selected)) {
      const m = momentOf(scene, t);
      const scale = Math.min(canvas.width, canvas.height) / UNITS;
      const p = canvasAt(e);
      if (hit(spotsNow(m, scale, view ?? m.view).filter((x) => x.target === selected), p.x, p.y, 22 * scale)) {
        moving = { dx: 0, dy: 0, alt: e.altKey };
        canvas.setPointerCapture(e.pointerId);
        return;
      }
    }
    drag = { x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (moving && down) {
      const k = canvas.width / canvas.getBoundingClientRect().width;
      [moving.dx, moving.dy] = [(e.clientX - down.x) * k, (e.clientY - down.y) * k];
      redraw();
      return;
    }
    if (!drag || !down) return;
    if (!canvas.classList.contains("dragging")) {
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < CLICK) return;
      canvas.classList.add("dragging");
      setFree(true);
    }
    if (!view) return;
    const unit = canvas.clientHeight / UNITS;
    view.x -= ((e.clientX - drag.x) / unit) * view.mpu;
    view.y += ((e.clientY - drag.y) / unit) * view.mpu * lean();
    drag = { x: e.clientX, y: e.clientY };
    redraw();
  });
  canvas.addEventListener("pointerup", (e) => {
    if (moving) {
      const done = moving;
      moving = null;
      down = null;
      if (Math.hypot(done.dx, done.dy) >= 3) void moveSelected(done.dx, done.dy, done.alt);
      else redraw();
      return;
    }
    if (down && !canvas.classList.contains("dragging")) {
      // A click, not a drag: select what is under it.
      const r = canvas.getBoundingClientRect();
      const k = canvas.width / r.width;
      const m = momentOf(scene, t);
      const scale = Math.min(canvas.width, canvas.height) / UNITS;
      select(hit(spotsNow(m, scale, view ?? m.view), (e.clientX - r.left) * k, (e.clientY - r.top) * k, 22 * scale));
    }
    down = null;
    drag = null;
    canvas.classList.remove("dragging");
  });
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      if (!view) setFree(true);
      const r = canvas.getBoundingClientRect();
      const unit = r.height / UNITS;
      // Keep the point under the pointer where it is.
      const [ux, uy] = [(e.clientX - r.left - r.width / 2) / unit, (e.clientY - r.top - r.height / 2) / unit];
      view = zoomed(view!, assets.stage.box, e.deltaY, e.deltaMode, ux, uy * lean());
      redraw();
    },
    { passive: false },
  );

  still.addEventListener("click", async () => {
    say("still", `Standbild bei ${t.toFixed(2)} s wird in Chrome (ohne Grafikkarte) gezeichnet …`);
    try {
      const r = await fetch(`/still?scene=${encodeURIComponent(name)}&t=${t.toFixed(3)}${assets.blocks ? `&look=blocks${look.light ? `&light=${look.light}` : ""}` : look.look === "painted" || assets.painted ? `&look=painted${look.light ? `&light=${look.light}` : ""}${look.counters ? `&counters=${look.counters}` : ""}` : ""}`, { method: "POST" });
      if (!r.ok) throw new Error(await r.text());
      const { written } = (await r.json()) as { written: string[] };
      say("still", `Standbild gespeichert: ${written.join(", ")} (Filmkamera, 1920 × 1080)`, "good");
    } catch (e) {
      say("still", `Kein Standbild. ${reason(e)}`, "bad");
    }
  });

  addEventListener("resize", () => {
    size();
    redraw();
    paintAhead();
  });
  size();
  saysLook();
  setFree(false);
  setTime(t);
  showLayers();
  showInspector();
  void recheck();
  store.changed = redraw;
  paintAhead();
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") select(null);
  });
  document.body.dataset.ready = "1";
}
