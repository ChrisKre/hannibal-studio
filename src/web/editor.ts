/**
 * The editor's scene view (`npm run studio`, then a scene): few tools at the left, the picture in the middle, what is
 * selected always at the right, the sentences and what the troops do below (#391). Every change goes through the server's
 * journal as a session (#248): undo, redo, discard, hand in.
 *
 * The film's camera is the normal one; the free view is an excursion the picture names (#384). The page asks the server
 * every second or two whether somebody else changed the scene (#388), and says what went wrong until it is read (#387).
 *
 * The page keeps state for the controls only (the second, the free view). Every picture is drawFrame of the scene's
 * moment at that second. After a change the scene is loaded again from its file, so the page shows what is on disk.
 */
import tempo from "../../data/battle-tempo.json" with { type: "json" };
import { filmsMissing } from "../scene/battle.ts";
import { momentOf, resolve, type Scene, type SceneFile, type Script, type Troops, TROOPS, type View } from "../scene/model.ts";
import { nearShot } from "../scene/near-shot.ts";
import { type Assets, drawFrame } from "./frame.ts";
import { zoomed } from "./free-view.ts";
import { UNITS } from "./ground.ts";
import { loadScene, lookOf } from "./scene-load.ts";
import { SIGN_STYLE, SIGN_STYLES } from "./sign-look.ts";
import { armyOf } from "../scene/army-hand.ts";
import { arriving, beatTimeOf, keyHere, whatMoves, withKey } from "../scene/keys.ts";
import { EASES, type Ease, timeOf } from "../scene/model.ts";
import { shownFrom, shownSpans } from "../scene/shown.ts";
import { groupsOf } from "../scene/signs.ts";
import { button, el, minutes } from "./dom.ts";
import { mountChanges } from "./editor-changes.ts";
import { helpPage, type KeyId, keyOf, type Tool, TOOLS } from "./editor-keys.ts";
import { mountNotes } from "./editor-notes.ts";
import { mountDeeds, together } from "./editor-deeds.ts";
import { mountArmies } from "./editor-army.ts";
import { mountUnits, UNIT, unitAt } from "./editor-units.ts";
import { CSS } from "./editor-style.ts";
import { mountThings } from "./editor-things.ts";
import { mountVersions } from "./editor-versions.ts";
import { mountViews } from "./editor-views.ts";
import { mountAdd } from "./editor-add.ts";
import { filmWorker } from "./films.ts";
import { soundPlayer } from "./sound.ts";
import { mountTimeline } from "./timeline.ts";
import { backing } from "../studio/evidence.ts";
import { german } from "../studio/german.ts";
import { firstSecond, getThing, hit, movable, type Obj, objects, retimeOp, type Spot, spots } from "../studio/inspect.ts";
import { DEED, km, partName, SIDES, TROOP_LOOKS } from "../studio/names.ts";
import { applyAll, type Op } from "../studio/ops.ts";
import { versionOps } from "../studio/unit-ops.ts";

/** The scene's checks as the server sends them (src/studio/serve.ts `Checks`). */
interface Checks {
  errors: string[];
  warnings: string[];
  objects: Record<string, string[]>;
}
/** The object a problem names (as src/studio/serve.ts `problemTarget`). */
const problemTarget = (text: string): string | null => {
  const path = /^(places|groups|texts|arrows|flashes|signs|smoke|fights|volleys|battles)\/([\w-]+)/.exec(text);
  if (path) return `${path[1]}/${path[2]}`;
  const named = /^(group|sign) ([\w-]+)/.exec(text);
  return named ? `${named[1]}s/${named[2]}` : null;
};

/** What a drag can move: a place, a group, a word, an arrow, a flash. */
const MOVABLE = /^(places|groups|texts|signs|arrows|flashes)\//;
/** What stands somewhere in the picture, so that it can be found there. */
const STANDS = /^(places|groups|texts|signs|arrows|flashes|battles\/\d+\/units)\//;
/** What the owner has read and does not want to read again. A cookie, because the studio's port is another one each time. */
const read = {
  has: (id: string) => document.cookie.split("; ").some((c) => c.startsWith("gelesen=") && c.slice(8).split(".").includes(id)),
  add(id: string) {
    const all = document.cookie.split("; ").find((c) => c.startsWith("gelesen="))?.slice(8);
    document.cookie = `gelesen=${[...new Set([...(all ? all.split(".") : []), id])].join(".")}; max-age=31536000; path=/; samesite=lax`;
  },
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
  const look = lookOf(query);
  document.head.append(el("style", {}, CSS));
  document.body.append(el("div", { id: "status", style: "grid-column:1/-1;padding:60px 20px" }, "Die Bühne wird geladen …"));
  let { scene, assets, script }: { scene: Scene; assets: Assets; script: Script } = await loadScene(name, look);
  const worked = filmWorker();
  const compared = filmWorker();
  if (scene.file.battles?.length) document.getElementById("status")!.textContent = "Das Gefecht wird berechnet …";
  await worked(scene);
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

  // ---- The page (#391) ----------------------------------------------------------------------------------------------
  const canvas = el("canvas");
  const time = el("span", { id: "time" });
  const spoken = el("span", { id: "spoken" });
  const play = el("button", { id: "play", class: "go" }, "▶ Abspielen");
  const again1 = button("Diesen Satz noch einmal (S)", () => sentence(), { title: "Spielt den Satz, bei dem du stehst, von vorn und hält dann an" });
  const everything = el("input", { type: "checkbox" });
  const everythingLabel = el("label", { title: "Schraffiert ist, wo der Film eine andere Szene zeigt. Beim Abspielen wird das übersprungen" }, everything, "Verdecktes mitspielen");
  const undo = el("button", { title: "Den letzten Schritt zurücknehmen (Strg+Z)" }, "Zurück");
  const redo = el("button", { title: "Den zurückgenommenen Schritt wieder machen (Strg+Umschalt+Z)" }, "Wieder");
  const changed = button("0 Änderungen", () => show("open"), { title: "Was sich geändert hat, Ding für Ding" });
  const done = button("Fertig, abgeben …", () => handIn(), { class: "go" });
  const pill = el("span", { class: "pill" });
  const toFilm = button("Zurück zur Filmkamera (C)", () => (changes.end(), setFree(false)), { title: "Zurück zu dem, was der Zuschauer sieht" });
  const notices = el("div", { id: "notices", role: "status" });
  const still = el("button", { class: "mini", title: "Dieses Bild zeichnen lassen, wie der Film es zeichnet, und als Datei speichern" }, "Standbild speichern");
  const status = el("span", { id: "status" });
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
  const changeBox = el("div", { id: "changes" });
  const inspector = el("div", { id: "inspector" });
  const checkBox = el("div", { id: "checks" });
  const timelineHost = el("div", { id: "timeline" });
  const layerList = el("div", { id: "layers" });
  const search = el("input", { type: "search", placeholder: "Suchen …", "aria-label": "In der Liste suchen" });
  const nowOnly = el("input", { type: "checkbox" });
  const wrap = el("div", { id: "wrap" }, canvas);
  const pins = el("div", { id: "pins" });
  const tip = el("div", { id: "tip", hidden: "" });
  const hint = el("div", { id: "hint", hidden: "" });
  /** A battle is being worked out: until then the picture and the handles rest on the scene before the change. */
  let working = false;
  /** More units chosen beside the selected one, to send off together. */
  let also: string[] = [];
  const picked = () => (selected && UNIT.test(selected) ? [selected, ...also] : []);
  /** From canvas pixels to the page's. */
  const dense = () => canvas.width / (parseFloat(canvas.style.width) || canvas.width);
  const unitHooks = {
    name,
    scene: () => scene,
    time: () => t,
    act: (ops: Op[], note: string) => act("/session/apply", { ops, note }),
    clock: (s: number) => stamp(s),
  };
  const handHooks = {
    ...unitHooks,
    idle: () => !playing && !other && !covered() && !working && tool === "select",
    px: (p: [number, number]) => assets.blocks.px(p).map((v) => v / dense()) as [number, number],
    ground: ([x, y]: [number, number]) => assets.blocks.ground(x * dense(), y * dense()),
    mpu: () => (view ?? momentOf(scene, t).view).mpu,
    say: (what: string | null) => say("change", what, "bad"),
  };
  const units = mountUnits(wrap, { ...handHooks, picked, nameOf: (target) => nameOf(target), why: (question) => askWhy(question) });
  /** An army of the campaign map by its target: its men and its commander are one thing (editor-army.ts). */
  const armyId = (target: string | null) => (assets.blocks.map && target?.startsWith("groups/") && armyOf(scene, target.slice(7)) ? target.slice(7) : null);
  /** Things the owner was asked about since the page opened: once is enough. */
  const answered = new Set<string>();
  const armies = mountArmies(wrap, {
    ...handHooks,
    // The men are worked out from the ground the renderer stands on, or they would not be where it draws them.
    on: () => assets.blocks["r"].on,
    picked: () => armyId(selected),
    why: (question) => askWhy(question),
    // The file as it is written, not the scene: there the intentions have become keys.
    trial: async (ops) => {
      const files = { [name]: (await (await fetch(`/content/scenes/${name}.json`)).json()) as SceneFile };
      applyAll(files, ops, "owner", { script: () => script, stage: () => scene.named, route: () => scene.route });
      return resolve(files[name]!, script, scene.route, Object.fromEntries(scene.beats.map((b) => [b.id, b.end - b.start])), scene.named);
    },
    tell: (what) => say("room", what),
    redraw: () => (showInspector(), showLayers()),
    backed: async (target, label) => {
      if (answered.has(target)) return [];
      const extra = await evidenceFor({ target, label }, "move");
      if (extra) answered.add(target);
      return extra as Op[] | null;
    },
  });
  const deeds = mountDeeds({ ...unitHooks, why: (question) => askWhy(question), seek: (s) => seek(s), nameOf: (target) => nameOf(target), versions: (battle) => void versions.show(battle) });
  const things = mountThings({
    name,
    file: () => scene.file,
    nameOf: (target) => nameOf(target),
    act: (ops, note) => act("/session/apply", { ops, note }),
    ask: (question, yes, then) => ask(question, yes, then),
    say: (what) => say("change", what, "bad"),
    letGo: () => select(null),
    box: (box) => {
      show("props");
      for (const old of inspector.querySelectorAll(".ask")) old.remove();
      inspector.prepend(box);
    },
  });
  const adding = mountAdd({
    name,
    scene: () => scene,
    facts: () => script.beats.map((b) => b.facts ?? []),
    campaign: assets.blocks.map,
    time: () => t,
    setTime: (s) => setTime(s),
    playing: () => playing,
    box: (box) => {
      show("props");
      for (const old of inspector.querySelectorAll(".ask")) old.remove();
      inspector.prepend(box);
    },
    act: (ops, note) => act("/session/apply", { ops, note }),
    nameOf: (target) => nameOf(target),
    chosen: () => (hint.hidden = true),
    ended: (added) => {
      if (tool === "add") tool = "select";
      showTool();
      if (added) select(added);
    },
    redraw: () => redraw(),
    clock: (s) => stamp(s),
  });
  const versions = mountVersions(wrap, {
    scene: async (battle, version) => {
      const file = (await (await fetch(`/content/scenes/${name}.json`)).json()) as SceneFile;
      file.battles![battle]!.version = version;
      return (await loadScene(name, look, file)).scene;
    },
    assets: () => assets,
    now: () => scene,
    time: () => t,
    view: () => view,
    shape: () => canvas.width / canvas.height,
    take: (battle, version) => act("/session/apply", { ops: versionOps(name, battle, version), note: `Fassung ${version}` }),
    seek: (s) => seek(s),
    redraw: () => redraw(),
    reason: (e) => reason(e),
  });
  // Only the campaign map has fixed views: the camera stands still there.
  const views = assets.blocks.map
    ? mountViews(wrap, { name, scene: () => scene, assets: () => assets, time: () => t, free: () => view, shape: () => canvas.width / canvas.height, act: (ops, note) => act("/session/apply", { ops, note }), taken: () => setFree(false), clock: (s) => stamp(s), redraw: () => redraw() })
    : null;
  /** Something lies over the picture: three versions of a fight, or the fixed views. */
  const covered = () => versions.on() || !!views?.on();
  const closeOver = () => (versions.end(), views?.end());
  wrap.append(pins, el("div", { id: "view" }, pill, toFilm), hint, tip, notices);
  const stageBox = el("div", { id: "stage" }, wrap);

  const TABS = { props: "Eigenschaften", list: "Liste", script: "Skript", notes: "Notizen", open: "Offen" } as const;
  type Tab = keyof typeof TABS;
  const noteBox = el("div", {});
  const panels: Record<Tab, HTMLElement> = {
    props: el("div", { class: "panel" }, inspector),
    list: el("div", { class: "panel" }, el("div", { id: "find" }, search, el("label", {}, nowOnly, " nur, was jetzt im Bild ist")), layerList),
    script: el("div", { class: "panel" }, beatList),
    notes: el("div", { class: "panel" }, noteBox),
    open: el("div", { class: "panel" }, el("h3", {}, "Prüfungen"), checkBox, el("h3", {}, "Geändert"), changeBox, el("h3", {}, "Sitzung"), sessionBox),
  };
  let tab: Tab = "props";
  const tabs = el("div", { id: "tabs", role: "tablist" }, ...Object.entries(TABS).map(([id, text]) => button(text, () => (show(id as Tab), id === "list" && search.focus()), { role: "tab", "data-tab": id })));
  const show = (to: Tab) => {
    if (tab === "open" && to !== "open") changes.end();
    tab = to;
    for (const [id, p] of Object.entries(panels)) p.hidden = id !== to;
    for (const b of tabs.children) b.setAttribute("aria-selected", String((b as HTMLElement).dataset.tab === to));
    if (to === "list") showLayers();
    if (to === "script") beats[beatNow()]?.scrollIntoView({ block: "nearest" });
  };

  /** The second in the owner's words: 5:35, and in which sentence. */
  const stamp = (s: number) => `${minutes(s)},${Math.floor((s % 1) * 10)}`;
  const sentenceAt = (s: number) => scene.beats.find((b) => s < b.end) ?? scene.beats.at(-1)!;
  const beatNow = () => scene.beats.indexOf(sentenceAt(t));
  let spans = shownSpans(scene);
  let beats: HTMLElement[] = [];
  const buildBeats = () => {
    beats = scene.beats.map((b, i) => {
      const facts = script.beats[i]?.facts ?? [];
      const seen = spans.some(([p, q]) => p < b.end && q > b.start);
      const d = el(
        "div",
        { class: `sentence${seen ? "" : " off"}` },
        el("div", { class: "h" }, el("span", {}, `${i + 1}. ${b.id}`), el("span", {}, `${minutes(b.start)} · ${(b.end - b.start).toFixed(1).replace(".", ",")} s${seen ? "" : " · andere Szene im Bild"}`)),
        el("div", { class: "text" }, b.text),
        el("div", { class: "see" }, b.see),
        el("div", { class: "facts" }, facts.length ? `Belegt durch: ${facts.join(", ")}` : `ohne Fakt: ${script.beats[i]?.without_fact ?? "?"}`),
      );
      d.addEventListener("click", () => seek(b.start + 0.01));
      return d;
    });
    beatList.replaceChildren(...beats);
    everythingLabel.hidden = spans.length === 1 && spans[0]![0] < 0.05 && spans[0]![1] > scene.seconds - 0.05;
  };

  const timeline = mountTimeline(timelineHost, {
    seek: (s) => seek(s),
    select: (target) => select(target),
    clock: (s) => stamp(s),
    retime: (o, field, second) => void retime(o, field, second),
    hold: (target, d) => (UNIT.test(target) ? deeds.holdOf(target, d) : { move: true, start: true, end: true }),
    pulled: (target, d, part, by) => {
      if (selected !== target) select(target);
      const army = armyId(target);
      if (army) return armies.pulled(army, d, part, by), showLayers();
      void deeds.pulled(target, d, part, by).finally(() => showLayers());
    },
    present: (from, to) => {
      const out = new Set<string>();
      for (const s of [from + 0.01, (from + to) / 2, to - 0.01]) for (const k of momentOf(scene, s).marks) if (k.alpha > 0.05) out.add(`groups/${k.group}`);
      return out;
    },
  });
  const slider = timeline.slider;

  // ---- The tools ----------------------------------------------------------------------------------------------------
  let tool: Tool = "select";
  const rail = el("nav", { id: "rail", "aria-label": "Werkzeuge" });
  for (const x of TOOLS) {
    const b = button("", () => use(x.id), { "data-tool": x.id, title: x.hint });
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${x.icon}"/></svg>`;
    b.append(x.name, el("i", {}, x.key));
    rail.append(b);
  }
  const closed = new Set<Tool>();
  const showTool = () => {
    const now: Tool = tool !== "select" ? tool : view ? "look" : "select";
    for (const b of rail.children) {
      b.classList.toggle("on", (b as HTMLElement).dataset.tool === now);
      b.setAttribute("aria-pressed", String((b as HTMLElement).dataset.tool === now));
    }
    stageBox.classList.toggle("noting", now === "note" || now === "add");
    const x = TOOLS.find((q) => q.id === now)!;
    hint.hidden = read.has(x.id) || closed.has(x.id);
    if (!hint.hidden) hint.replaceChildren(el("b", {}, `${x.name}: `), x.hint, el("div", { class: "row" }, button("Verstanden", () => (closed.add(x.id), showTool())), button("Nicht mehr zeigen", () => (read.add(x.id), showTool()))));
  };
  const use = (to: Tool) => {
    if (to === "look") return setFree(!view);
    if (to !== "add") adding.end();
    tool = to;
    if (to === "add") {
      stop();
      changes.end();
      closeOver();
      select(null);
      adding.open();
    }
    if (to === "select" && view) setFree(false);
    showTool();
  };
  const help = helpPage();

  document.body.append(
    el("header", { id: "head" }, title, status, undo, redo, changed, done, button("? Hilfe", () => help.showModal(), { title: "Werkzeuge, Maus und Tasten (?)" })),
    rail,
    stageBox,
    el("aside", { id: "side" }, tabs, ...Object.values(panels)),
    el("div", { id: "low" }, el("div", { id: "bar" }, play, again1, spoken, everythingLabel, el("span", { id: "soundbar" }, sound.bar, soundNote), time), timeline.film, timelineHost),
    help,
  );

  const ctx = canvas.getContext("2d")!;
  // The scene opens as the viewer sees it, where it is first on screen; before that its camera shows nothing useful.
  let t = scene.file.on_screen?.length ? spans[0]![0] + 0.01 : 0;
  /** The free view, or null while the film's camera is shown (#384). */
  let view: View | null = null;
  let pending = false;
  /** Another version of the scene in the picture, to compare: before a change, or a take of the agent's (#399). */
  let other: { label: string; scene: Scene } | null = null;
  const drawn = () => other?.scene ?? scene;
  buildBeats();

  const size = () => {
    const host = stageBox.getBoundingClientRect();
    const w = Math.max(320, Math.floor(Math.min(host.width, (host.height * 16) / 9)));
    const h = Math.round((w * 9) / 16);
    const dpr = window.devicePixelRatio || 1;
    [canvas.width, canvas.height] = [Math.round(w * dpr), Math.round(h * dpr)];
    for (const e of [canvas, wrap]) [e.style.width, e.style.height] = [`${w}px`, `${h}px`];
  };
  // ---- Selection and the inspector (#249) ---------------------------------------------------------------------------
  let selected: string | null = null;
  let all: Obj[] = [];
  const nameOf = (target: string) => all.find((o) => o.target === target)?.label ?? partName(target, scene.file.groups);
  /** One of the things that are kept or put back whole (takes.ts). */
  const objectName = (object: string) => partName(object, scene.file.groups);
  /** What the scene's checks say now (#253): errors, warnings and the object each names. */
  let checks: Checks = { errors: [], warnings: [], objects: {} };
  let checking = 0;
  let first = true;
  /** Asks for the checks after the picture is there (#369); an answer that a later edit overtook is dropped. */
  const recheck = async () => {
    const mine = ++checking;
    checkBox.replaceChildren("laufen …");
    let now: Checks | undefined;
    try {
      now = ((await (await fetch(`/checks?scene=${encodeURIComponent(name)}`)).json()) as { checks?: Record<string, Checks> }).checks?.[name];
    } catch {
      /* said below */
    }
    if (mine !== checking) return;
    // A battle's sentences name it and its units by their ids.
    for (const text of [...(now?.errors ?? []), ...(now?.warnings ?? [])]) {
      const two = /^battle ([\w-]+): ([\w-]+) and ([\w-]+) stand/.exec(text);
      if (two) for (const id of two.slice(2)) (now!.objects[`battles/${scene.file.battles.findIndex((b) => b.id === two[1])}/units/${id}`] ??= []).push(text);
    }
    const before = new Set(checks.errors);
    const fresh = first ? [] : (now?.errors ?? []).filter((x) => !before.has(x));
    first = false;
    checks = now ?? { errors: ["the checks could not run: no answer"], warnings: [], objects: {} };
    // What the last change broke is said at once, not only when he wants to hand in.
    say("checks", fresh.length ? `Das passt noch nicht: ${named(fresh[0]!)}${fresh.length > 1 ? ` Und ${fresh.length - 1} weitere, rechts unter „Offen“.` : ""}` : null, "bad", ...(fresh.length ? mend(fresh[0]!) : []));
    showChecks();
    showLayers();
    // A question the inspector asks stays open.
    if (!inspector.querySelector(".ask")) showInspector();
    if (session) showSession();
    redraw();
  };
  /** A sentence of the checks with the names and times the page uses: units of a fight stand in the file by their ids. */
  const named = (text: string): string => {
    const i = scene.file.battles.findIndex((b) => text.startsWith(`battle ${b.id}: `));
    const b = scene.file.battles[i];
    // An army or a unit stands in its sentence by its id, and its first second as a number.
    if (!b) return german(text).replace(/Gruppe ([\w-]+)/g, (as, id: string) => (scene.file.groups.some((g) => g.id === id) ? nameOf(`groups/${id}`) : as)).replace(/: Bei (\d+(?:,\d+)?) s ist/, (_, x: string) => `: Um ${stamp(Number(x.replace(",", ".")) + 0.001)} ist`);
    const units = b.units.map((u) => u.id).sort((p, q) => q.length - p.length).map((id) => id.replace(/[^\w-]/g, "\\$&"));
    // "12,8 s" is a second, also where a unit is called "s".
    const one = `(?<![\\w-]|\\d )(?:${units.join("|")})(?![\\w-])`;
    return german(text)
      .replace(`Gefecht ${b.id}`, nameOf(`battles/${i}`))
      .replace(new RegExp(`${one}(?:, ${one})*`, "g"), (ids) => together(ids.split(", ").map((id) => nameOf(`battles/${i}/units/${id}`))))
      .replace(/ bei (\d+(?:,\d+)?) s\b/g, (_, s: string) => ` um ${stamp(Number(s.replace(",", ".")) + 0.001)}`);
  };
  /** An attack that touches at another second than the scene says: that second can be taken over. */
  const mend = (text: string): HTMLElement[] => {
    const m = /^battle ([\w-]+): (.+?) should touch (.+?) at ([\d.]+) s, but do so at ([\d.]+) s/.exec(text);
    const i = m ? scene.file.battles.findIndex((b) => b.id === m[1]) : -1;
    const j = scene.file.battles[i]?.meet?.findIndex((q) => q.units.join(", ") === m![2] && q.on.join(", ") === m![3] && Math.abs(timeOf(q.contact, scene.beats) - Number(m![4])) < 0.11) ?? -1;
    if (j < 0) return [];
    const at = Number(m![5]);
    return [button(`Berührung auf ${stamp(at + 0.001)} legen`, () => void act("/session/apply", { ops: [{ op: "retime", scene: name, target: `battles/${i}/meet/${j}`, contact: beatTimeOfAt(at) }], note: `Berührung um ${stamp(at + 0.001)}` }), { class: "mini", title: "Der Angriff bleibt, wie er ist; die Szene sagt dann, wann er wirklich trifft" })];
  };
  const showChecks = () => {
    const line = (text: string, cls: string) => {
      const d = el("div", { class: cls, title: text }, named(text));
      const fight = scene.file.battles.findIndex((b) => text.startsWith(`battle ${b.id}: `));
      const target = fight < 0 ? problemTarget(text) : (Object.keys(checks.objects).find((k) => checks.objects[k]!.includes(text)) ?? `battles/${fight}`);
      if (target) {
        d.classList.add("link");
        d.addEventListener("click", () => goTo(target));
      }
      const fix = mend(text);
      return fix.length ? el("div", {}, d, el("div", { class: "row" }, ...fix)) : d;
    };
    tabs.querySelector("[data-tab=open]")!.textContent = checks.errors.length ? `Offen (${checks.errors.length})` : "Offen";
    checkBox.replaceChildren(
      el("div", {}, checks.errors.length || checks.warnings.length ? `${checks.errors.length} Fehler, ${checks.warnings.length} Warnungen` : "alles in Ordnung"),
      ...checks.errors.map((x) => line(x, "err")),
      ...checks.warnings.map((x) => line(x, "warn")),
    );
  };
  /** A drag of the selected thing under way, in canvas pixels. */
  let moving: { dx: number; dy: number; alt: boolean } | null = null;
  const LAYER_NAMES: Partial<Record<Obj["layer"], string>> = { groups: "Truppen, Boote, Lager", battles: "Gefechte", texts: "Schrift", signs: "Zeichen auf der Karte", places: "Orte", arrows: "Pfeile", flashes: "Blitze", smoke: "Rauch", fights: "Kämpfe", volleys: "Salven", highlights: "Hervorhebungen", camera: "Kamera", moods: "Stimmungen", time: "Licht", realms: "Reiche", cities: "Städte", troops: "Aussehen der Truppen", grows: "Wachsende Gebiete", spotlights: "Scheinwerfer", sounds: "Töne" };
  /** What the picture shows now, as targets; a group in a fight is there through its units. */
  const inPicture = () => {
    const m = momentOf(scene, t);
    const out = new Set(spotsNow(m, view ?? m.view).filter(inside).map((p) => p.target));
    for (const o of all) if (o.of && out.has(o.target)) out.add(o.of);
    return out;
  };
  const showLayers = () => {
    all = objects(scene);
    timeline.update(scene, all, selected, spans);
    if (tab === "list") showList();
  };
  const showList = () => {
    const wanted = search.value.trim().toLowerCase();
    const seen = nowOnly.checked ? inPicture() : null;
    // The units of a fight stand under it; what stands nowhere counts as now when its time is on.
    const on = (o: Obj) => !seen || seen.has(o.target) || (!STANDS.test(o.target) && o.times.length === 2 && (o.times[0]!.second ?? 1e9) <= t && t <= (o.times[1]!.second ?? 0));
    const by = Map.groupBy(all.filter((o) => (!wanted || `${o.label} ${o.id}`.toLowerCase().includes(wanted)) && on(o)), (o) => (o.layer === "units" ? "battles" : o.layer));
    const order = Object.keys(LAYER_NAMES);
    layerList.replaceChildren(
      ...[...by].sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0])).map(([layer, list]) => {
        const d = el("details", { open: "" }, el("summary", {}, `${LAYER_NAMES[layer] ?? layer} (${list.length})`));
        for (const o of list) {
          const row = el("div", { class: `o${o.target === selected ? " sel" : ""}`, "data-target": o.target }, el("span", {}, `${checks.objects[o.target] ? "⚠ " : ""}${o.locked ? "🔒 " : ""}${o.label}`), el("span", { class: "k", title: o.id }, /^\d+$/.test(o.id) ? (o.times[0]?.second != null ? minutes(o.times[0].second) : "") : o.id));
          row.addEventListener("click", () => goTo(o.target));
          d.append(row);
        }
        return d;
      }),
    );
    if (!by.size) layerList.append(el("p", { class: "dim" }, seen ? "Nichts davon ist jetzt im Bild." : "Nichts gefunden."));
  };
  search.addEventListener("input", () => showList());
  nowOnly.addEventListener("change", () => showList());

  const inside = (p: Spot) => p.x >= 0 && p.y >= 0 && p.x <= canvas.width && p.y <= canvas.height;
  /**
   * Selects a thing and makes sure it is seen (#394): it stays at this second if it is in the picture now, else it goes to
   * the first second the film shows it; what the film's camera never shows is offered in the free view.
   */
  const goTo = (target: string) => {
    select(target);
    say("where", null);
    const o = all.find((x) => x.target === target);
    if (!o) return;
    const mine = new Set([target, ...all.filter((x) => x.of === target || (target.startsWith("battles/") && x.target.startsWith(`${target}/`))).map((x) => x.target)]);
    const at = (s: number, v?: View | null) => {
      const m = momentOf(scene, s);
      return spotsNow(m, v ?? m.view).filter((p) => mine.has(p.target));
    };
    if (!STANDS.test(target) && !target.startsWith("battles/")) {
      const [from, to] = [o.times[0]?.second, o.times[1]?.second];
      if (from != null && !(from <= t && to != null && t <= to)) seek(from + 0.01);
      return;
    }
    if (at(t, view).some(inside)) return;
    const film = firstSecond(spans, (s) => at(s).some(inside));
    if (film !== null) {
      setFree(false);
      return seek(film);
    }
    const any = at(t).length ? t : firstSecond([[0, scene.seconds]], (s) => at(s).length > 0);
    if (any === null) return say("where", `${o.label} ist in dieser Szene nie zu sehen.`);
    say("where", `${o.label} ist nie im Bild der Filmkamera.`, "", button("In der freien Ansicht zeigen", () => {
      seek(any);
      const m = momentOf(scene, t);
      const spot = at(t)[0];
      setFree(true);
      if (spot) {
        assets.blocks.aim(m.view, canvas.width, canvas.height);
        const [x, y] = assets.blocks.ground(spot.x, spot.y);
        view = { ...m.view, x, y };
      }
      redraw();
    }), el("button", {}, "Nicht nötig"));
  };

  /** With nothing selected: the three things most useful now. */
  const nextThings = () => {
    const go = (what: string, small: string, then: () => void) => {
      const b = button(what, then);
      b.append(el("small", {}, small));
      return b;
    };
    const answered = notes.notes().filter((n) => n.state === "answered").length;
    const three = [
      ...(checks.errors.length ? [go(`${checks.errors.length} Fehler ansehen`, "Vorher lässt sich nichts abgeben", () => show("open"))] : []),
      ...(answered ? [go(`${answered} ${answered === 1 ? "Antwort" : "Antworten"} des Agenten ansehen`, "Du sagst, ob es passt", () => show("notes"))] : []),
      go("Diesen Satz noch einmal ansehen", "Taste S. Die Leertaste spielt weiter", () => sentence()),
      go("Dem Agenten eine Notiz schreiben", "Taste N, dann auf die Stelle klicken", () => use("note")),
      go("Zeigen, was jetzt im Bild ist", "Als Liste, mit Namen. Oder klick gleich ins Bild", () => ((nowOnly.checked = true), show("list"))),
      ...(session?.batches ? [go(`${count(session.batches)} ansehen`, "Vorher und nachher, Ding für Ding", () => show("open"))] : []),
    ].slice(0, 3);
    return el("div", { class: "next" }, el("h2", {}, "Nichts ausgewählt"), el("p", { class: "dim" }, "Das hilft jetzt am meisten:"), ...three);
  };
  /** A sign of a group goes where the group goes, one with a way by its points. */
  const canMove = (target: string) => {
    if (!MOVABLE.test(target)) return false;
    const sign = target.startsWith("signs/") ? scene.file.signs.find((x) => `signs/${x.id}` === target) : undefined;
    return !(sign && (groupsOf(sign).length || sign.way));
  };
  const showInspector = () => {
    const o = all.find((x) => x.target === selected);
    if (!o) return inspector.replaceChildren(nextThings());
    const unit = o.layer === "units";
    const army = armyId(o.target);
    const hand = unit ? deeds.panel(o.target) : army ? armies.panel(army) : null;
    const rows: [string, string | Node][] = [];
    if (unit) {
      const now = o.deeds!.find((d) => t >= d.from && t < d.to);
      rows.push(["Tut jetzt", now ? `${DEED[now.do]} (${minutes(now.from)} bis ${minutes(now.to)})` : "ist nicht da"]);
      if (o.fields.blocks) rows.push(["Größe", `${o.fields.blocks} Blöcke. Das ist keine Zahl von Menschen`]);
    }
    if (hand) rows.push(...hand.rows);
    if (o.layer === "battles") rows.push(...deeds.versionRow(Number(o.target.split("/")[1])));
    const thing = things.panel(o);
    rows.push(...thing.words);
    if (o.layer === "signs") {
      const x = scene.file.signs.find((q) => q.id === o.id)!;
      if (x.number !== undefined) rows.push(["Zahl, aus dem Fakt", x.number.toLocaleString("de-DE")]);
      if (x.source) rows.push(["Wer es sagt", x.source]);
      const on = groupsOf(x);
      if (on.length) rows.push([x.between ? "Zwischen" : "Hängt an", on.map((g) => nameOf(`groups/${g}`)).join(" und ")]);
      if (x.way) rows.push(["Weg", `über ${x.way.length} Punkte. Willst du ihn anders, schreib dem Agenten eine Notiz`]);
    }
    if (o.side) rows.push(["Seite", SIDES[o.side] ?? o.side]);
    const TIMES: Record<string, string> = { at: "Beginnt", from: "Von", to: "Bis", until: "Bis" };
    const often = o.times.filter((w) => TIMES[w.field]);
    for (const w of often) rows.push([TIMES[w.field]!, timeRow(o, w)]);
    if (o.layer === "groups" && !army) {
      let moves: string | null = null;
      try {
        moves = whatMoves(scene, o.target.slice(7), t);
      } catch {
        moves = null;
      }
      rows.push(["Bewegung", all.some((u) => u.of === o.target && u.deeds!.some((d) => t >= d.from && t < d.to)) ? "kämpft; klick im Bild auf eine ihrer Einheiten" : moves ? (moves.startsWith("intent") ? "folgt einer Absicht des Agenten" : moves.includes("locked") ? "von Hand gesetzt" : "vom Agenten gesetzt") : "steht noch nirgends"]);
    }
    /** A long English reasoning opens on a click. */
    const long = (text: string) => (text.length < 130 ? text : el("details", {}, el("summary", {}, `${text.slice(0, text.lastIndexOf(" ", 90))} …`), text));
    rows.push(["Belegt durch", o.facts.length ? o.facts.join(", ") : (o.without_fact ?? "keinen Fakt")]);
    if (o.assume) rows.push(["Angenommen", long(o.assume)]);
    if (o.why) rows.push(["Warum", long(o.why)]);
    if (o.note) rows.push(["Bemerkung", long(o.note)]);
    rows.push(...thing.lock);
    for (const c of checks.objects[o.target] ?? []) rows.push(["⚠ Prüfung", el("span", { class: "bad", title: c }, named(c))]);
    if (o.layer === "camera" || o.layer === "groups") {
      const raw = getThing(scene.file, o.target);
      if (o.layer === "camera" && raw) rows.push(["Übergang", easePick(o.target, raw.ease as string | undefined)]);
    }
    const actions: HTMLElement[] = [...(hand?.actions ?? [])];
    if (o.layer === "groups") actions.push(button("◆ Hier festhalten", () => void groupKeyHere(o), { title: "Die Gruppe ab dieser Sekunde genau da festhalten, wo sie jetzt steht, auch gegen ihren Marsch" }), button("Ersetzen …", () => void replaceList(o), { title: "Als ein anderes Element des Katalogs zeichnen; Ort, Zeiten, Seite und Belege bleiben" }));
    actions.push(...thing.actions, button("Notiz an den Agenten", () => writeNote(o.target)));
    const element = o.element ? `${o.element.id} (${o.element.family}, ${o.element.status}): ${o.element.what}. Steht für: ${o.element.stands_for}` : null;
    const technical: [string, string | Node][] = [["Pfad", o.target], ...(element ? [["Element", element] as [string, string]] : []), ...o.times.filter((w) => !TIMES[w.field]).map((w) => [w.field, timeRow(o, w)] as [string, Node]), ...Object.entries(o.fields).filter(([, v]) => typeof v !== "object" || v === null || JSON.stringify(v).length < 80).map(([k, v]) => [k, JSON.stringify(v)] as [string, string])];
    const dl = (list: [string, string | Node][]) => el("dl", {}, ...list.flatMap(([k, v]) => [el("dt", {}, k), el("dd", {}, v)]));
    const drag = !army && canMove(o.target) ? "Zieh es im Bild an eine andere Stelle. Was du änderst, lässt der Agent so." : (hand?.words ?? "");
    inspector.replaceChildren(el("h2", {}, also.length ? `${also.length + 1} Einheiten, zuerst: ${o.label}` : o.label), el("div", { class: "dim" }, /^\d+$/.test(o.id) ? (LAYER_NAMES[o.layer] ?? "") : o.id), ...(often.length && !unit ? [strip(o)] : []), el("div", { class: "row" }, ...actions), ...(drag ? [el("p", { class: "dim" }, drag)] : []), dl(rows), el("details", {}, el("summary", {}, "Technisches"), dl(technical)));
  };
  /** Asks for a reason in one line, at the top of the panel; null when the owner cancels. */
  const askWhy = (question: string): Promise<string | null> =>
    new Promise((done) => {
      show("props");
      inspector.querySelector("#why")?.remove();
      const input = el("input", { type: "text", placeholder: "in einem Satz", style: "width:100%;margin-top:5px" });
      const finish = (v: string | null) => {
        box.remove();
        done(v);
      };
      const ok = button("Mit diesem Warum", () => (input.value.trim() ? finish(input.value.trim()) : input.focus()));
      const box = el("div", { class: "ask", id: "why" }, el("div", {}, question), input, el("div", { class: "row" }, ok, button("Abbrechen", () => finish(null))));
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") ok.click();
        e.stopPropagation();
      });
      inspector.prepend(box);
      input.focus();
    });
  // ---- Evidence for hand edits (#254) ----------------------------------------------------------------------------------
  /**
   * Before a hand edit: a thing nothing backs needs a one-line why; a thing backed by facts asks whether they still hold
   * for the new place. Resolves to the extra operations (a `set why`), or null when the owner cancels. The editor never
   * writes a fact or a citation.
   */
  const evidenceFor = (o: Pick<Obj, "target" | "label">, what: string): Promise<Record<string, unknown>[] | null> => {
    const raw = getThing(scene.file, o.target);
    const has = raw ? backing(raw) : null;
    if (has === "assume" || has === "why" || has === "without_fact" || (has === "facts" && what !== "move")) return Promise.resolve([]);
    return new Promise((done) => {
      const input = el("input", { type: "text", placeholder: "warum hier und so, in einem Satz", style: "width:100%;margin-top:5px" }) as HTMLInputElement;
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
      show("props");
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
  const keySeconds = el("input", { type: "number", min: "0", step: "0.5", value: assets.blocks.map ? "0" : "2", style: "width:46px", title: "So viele Sekunden fährt die Kamera auf das neue Bild zu (0: Schnitt). Sie kommt in dieser Sekunde an" }) as HTMLInputElement;
  const keyCam = el("button", { title: "Das Bild, wie es jetzt ist (frei verschoben und gezoomt), als Kamera-Schlüssel zu dieser Sekunde" }, "◆ Kamera hier");
  timeline.extra.append(keyCam, keyEase, keySeconds, el("span", {}, "s"), still);
  if (views) timeline.extra.prepend(button("▦ Feste Bilder", () => (views.on() ? views.end() : (stop(), views.show())), { id: "still-views", title: "Die festen Bilder dieser Karte nebeneinander: eines nehmen, ein neues machen, eines überall ändern" }));
  keyCam.addEventListener("click", async () => {
    const v = view ?? momentOf(scene, t).view;
    const go = arriving(scene.file.camera, scene.beats, t, Number(keySeconds.value) || 0);
    const old = scene.file.camera.find((k) => Math.abs(timeOf(k.at, scene.beats) - go.at) < 0.02);
    const made = keyHere(go.at, scene.beats, { x: v.x, y: v.y, width_km: (v.mpu * 1280) / 1000 }, keyEase.value as Ease, go.seconds);
    // A key that is there keeps its time and how it moves; only its picture changes.
    const key = old ? { at: old.at, look: made.look, width_km: made.width_km } : made;
    const camera = withKey(scene.file.camera, { ...old, ...key }, scene.beats);
    const index = camera.findIndex((k) => k.at === key.at);
    const set = async (nearer?: string, cut = false) => {
      const ops: Op[] = [{ op: "key", scene: name, target: "camera", key: { ...key, ...(nearer ? { nearer } : {}) } }, { op: "lock", scene: name, target: `camera/${index}` }];
      if (cut) for (const field of ["seconds", "until"] as const) if (camera[index + 1]![field] !== undefined) ops.push({ op: "set", scene: name, target: `camera/${index + 1}`, field, value: null });
      const r = await act("/session/apply", { ops, note: "Kamera hier gesetzt" });
      if (!r || r.refused) return;
      setFree(false);
      // Set where its move begins, the new picture is there only when it arrives.
      if (go.at + go.seconds > t + 0.05) setTime(go.at + go.seconds);
    };
    // A fight nearer than usual: only in real men, and only when the owner says so for this shot (#539).
    const { ask: near, other, cut } = nearShot({ ...scene, file: { ...scene.file, camera } }, index);
    if (!near) return set();
    const wide = `${tempo.nearest_km} km`;
    if (other) return say("change", `So nah (${km(other.km.toFixed(1))} breit) geht ein Gefecht nur mit echten Männern, und bei ${stamp(other.t)} sind die Truppen ${TROOP_LOOKS[other.troops]}. Geh auf ${wide} heraus, oder schalte sie für diese Einstellung um: „Truppen als echte Männer“, dann „◆ Ab hier im Film so“.`, "bad");
    ask(`Dieses Bild zeigt ein Gefecht aus der Nähe: ${km(near.km.toFixed(1))} breit statt mindestens ${wide}. Für diese Einstellung erlauben?${cut ? " Das nächste Kamerabild kommt dann als Schnitt, sonst wäre es am Anfang noch zu nah." : ""}`, "Ja, erlauben", () => void set(`The owner's yes in the editor, ${new Date().toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}`, cut));
  });
  // ---- How troops look (#551) ----------------------------------------------------------------------------------------
  // The picker only tries a look on; the button writes it into the scene from this second on.
  if (!assets.blocks.map) {
    const pick = el("select", { id: "troops", title: "Truppen anders ansehen. Der Film ändert sich dabei nicht" }, el("option", { value: "" }, "Truppen wie im Film"), ...TROOPS.map((k) => el("option", { value: k, ...(k === look.troops ? { selected: "" } : {}) }, `Truppen als ${TROOP_LOOKS[k]}`)));
    const keep = el("button", { title: "Ab dieser Sekunde sehen die Truppen im Film so aus, bis zum nächsten Wechsel" }, "◆ Ab hier im Film so");
    const shows = () => {
      if (pick.value) look.troops = pick.value as Troops;
      else delete look.troops;
      assets.troops = look.troops;
      keep.hidden = !look.troops;
      redraw();
    };
    pick.addEventListener("change", shows);
    keep.hidden = !look.troops;
    keep.addEventListener("click", async () => {
      const r = await act("/session/apply", { ops: [{ op: "key", scene: name, target: "troops", key: { at: beatTimeOfAt(t), look: look.troops } }], note: `Truppen als ${TROOP_LOOKS[look.troops!]}` });
      if (!r || r.refused) return;
      pick.value = "";
      shows();
    });
    timeline.extra.append(pick, keep);
  }
  // ---- How signs look (#616) -----------------------------------------------------------------------------------------
  // The picker only tries a style on; the button keeps it for the film: for every scene of this script.
  let signNames = () => {};
  if (scene.file.signs?.length) {
    const film = el("option", { value: "" });
    const pick = el("select", { id: "signs", title: "Zeichen in einem anderen Stil ansehen. Der Film ändert sich dabei nicht" }, film, ...Object.entries(SIGN_STYLES).map(([id, label]) => el("option", { value: id, ...(id === look.signs ? { selected: "" } : {}) }, `Zeichen: ${label}`)));
    const keep = el("button", { title: "Alle Szenen dieses Films zeigen ihre Zeichen in diesem Stil. Andere Filme bleiben, wie sie sind" }, "◆ Im ganzen Film so");
    const shows = () => {
      if (pick.value) look.signs = pick.value;
      else delete look.signs;
      assets.blocks.signs = look.signs;
      signNames();
      redraw();
    };
    signNames = () => {
      film.textContent = `Zeichen wie im Film (${SIGN_STYLES[scene.file.sign_style ?? SIGN_STYLE]})`;
      keep.hidden = !look.signs;
    };
    pick.addEventListener("change", shows);
    keep.addEventListener("click", async () => {
      const value = pick.value;
      const { scenes } = (await (await fetch("/scenes.json")).json()) as { scenes: { id: string; script: string }[] };
      const ops: Op[] = scenes.filter((s) => s.script === scene.file.script).map((s) => ({ op: "set", scene: s.id, target: "", field: "sign_style", value }));
      const r = await act("/session/apply", { ops, note: `Zeichen im Film: ${SIGN_STYLES[value]}` });
      if (!r || r.refused) return;
      pick.value = "";
      shows();
    });
    signNames();
    timeline.extra.append(pick, keep);
  }
  /** A group's key at this second where its marks stand now (#257): overrides the rule from here, locked by hand. */
  const groupKeyHere = async (o: Obj) => {
    const id = o.target.slice(7);
    const marks = momentOf(scene, t).marks.filter((k) => k.group === id && k.falling === 0).sort((a, b) => a.index - b.index);
    const g = scene.file.groups.find((x) => x.id === id)!;
    if (marks.length !== g.count) {
      return say("change", `${o.label} zeigt zu dieser Sekunde ${marks.length} von ${g.count} Zeichen; ein Schlüssel braucht alle. Wähle eine Sekunde, zu der die Gruppe ganz zu sehen ist.`, "bad");
    }
    const extra = await evidenceFor(o, "move");
    if (!extra) return;
    const key = { at: beatTimeOfAt(t), points: marks.map((k) => [Math.round(k.x), Math.round(k.y)]), alpha: 1, ease: keyEase.value };
    const ops: Record<string, unknown>[] = [{ op: "key", scene: name, target: `${o.target}/keys`, key }, ...extra];
    if (!o.locked) ops.push({ op: "lock", scene: name, target: o.target });
    await act("/session/apply", { ops, note: `Schlüssel für ${o.label}` });
  };

  // ---- Retiming (#251): a time is set as beat + offset, one undo step with the lock ----------------------------------
  const retime = async (o: Obj, field: string, second: number) => {
    const written = beatTimeOfAt(Math.min(scene.seconds, Math.max(0, second)));
    const extra = await evidenceFor(o, "retime");
    if (!extra) return showInspector();
    const ops: Record<string, unknown>[] = [retimeOp(name, o.target, field, written), ...extra];
    if (!o.locked) ops.push({ op: "lock", scene: name, target: o.target });
    return act("/session/apply", { ops, note: `${o.label}: neue Zeit` });
  };
  const timeRow = (o: Obj, w: Obj["times"][number]) => {
    const kids: (Node | string)[] = [w.second === null ? `${w.written} (nicht lesbar)` : `${stamp(w.second)} `];
    if (w.second !== null && movable(w.field)) {
      const s0 = w.second;
      const b = (label: string, title: string, to: () => number) => {
        const x = el("button", { class: "mini", title }, label);
        x.addEventListener("click", () => retime(o, w.field, to()));
        return x;
      };
      kids.push(b("−0,5", "eine halbe Sekunde früher", () => s0 - 0.5), b("+0,5", "eine halbe Sekunde später", () => s0 + 0.5), b("jetzt", "auf die Sekunde des Schiebers", () => t));
    }
    return el("span", { title: w.written }, ...kids);
  };
  /** The scene's beats as a bar, with a handle for each of the object's times; dragging a handle retimes it. */
  const strip = (o: Obj) => {
    const bar = el("div", { class: "strip" });
    for (const b of scene.beats) bar.append(el("div", { class: "seg", style: `left:${(b.start / scene.seconds) * 100}%;width:${((b.end - b.start) / scene.seconds) * 100}%`, title: b.id }));
    bar.append(el("div", { class: "now", style: `left:${(t / scene.seconds) * 100}%` }));
    for (const w of o.times) {
      if (w.second === null || !movable(w.field)) continue;
      const h = el("div", { class: "handle", style: `left:${(w.second / scene.seconds) * 100}%`, title: `${w.field}: ${w.written}` });
      h.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        h.setPointerCapture(e.pointerId);
        const r = bar.getBoundingClientRect();
        const at = (x: number) => (Math.min(r.right, Math.max(r.left, x)) - r.left) / r.width * scene.seconds;
        const move = (ev: PointerEvent) => {
          h.style.left = `${(at(ev.clientX) / scene.seconds) * 100}%`;
          h.title = beatTimeOfAt(at(ev.clientX));
          status.textContent = `→ ${stamp(at(ev.clientX))}`;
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

  const select = (target: string | null, more: string[] = []) => {
    selected = target;
    also = more;
    if (target) show("props");
    showLayers();
    showInspector();
    redraw();
  };
  /**
   * Where things are in the picture as it is drawn (blocks stand on raised ground seen from a slant), and how far from
   * them a click still means them. The camera is pointed first, since a click may come before the next picture. With
   * `men`, an army of the campaign map is each of its men and its commander, not just its middle.
   */
  const spotsNow = (m: ReturnType<typeof momentOf>, v: View, of: Scene = scene, men = false) => {
    assets.blocks.aim(v, canvas.width, canvas.height);
    const out = spots(of, m, canvas.width, canvas.height, (p) => assets.blocks.px(p));
    if (!men || !assets.blocks.map || of !== scene) return out;
    for (const g of of.file.groups) {
      if (!g.men) continue;
      const { near, others } = armies.points(g.id, m);
      for (const [list, part] of [[near, "body"], [others, "apart"]] as const) for (const p of list) out.push({ target: `groups/${g.id}`, ...(([x, y]) => ({ x, y }))(assets.blocks.px(p)), part });
    }
    return out;
  };
  /** Every sign and every piece of writing in the picture as it is drawn, with its box: all of it can be clicked. */
  const boxes = (): { target: string; box: { x: number; y: number; w: number; h: number } }[] => {
    if (other || covered()) return [];
    const px = canvas.width / (canvas.clientWidth || canvas.width);
    const u = Math.min(canvas.width, canvas.height) / UNITS;
    const m = momentOf(scene, t);
    const written = spotsNow(m, view ?? m.view).filter((p) => p.target.startsWith("texts/")).map((p) => {
      const x = scene.file.texts[Number(p.target.slice(6))]!;
      // As wide and as high as `over` in block-view.ts draws them.
      const day = x.kind === "counter";
      ctx.save();
      ctx.font = x.on ? `700 ${14 * u}px Cinzel` : day ? `700 ${20 * u}px Cinzel` : `500 ${25 * u}px "Alegreya Sans"`;
      if (x.on) ctx.letterSpacing = `${0.8 * u}px`;
      const w = ctx.measureText(x.on || day ? x.text.toUpperCase() : x.text).width + (x.on ? 4 * px : 36 * u);
      ctx.restore();
      const h = (x.on ? 20 : day ? 38 : 44) * u;
      return { target: p.target, box: { x: p.x - (day && !x.on ? 0 : w / 2), y: p.y - h / 2, w, h } };
    });
    return [...written, ...assets.blocks.signsShown.map((s) => ({ target: `signs/${s.id}`, box: s.box }))];
  };
  /** A line round a unit's blocks, `out` pixels away from them. */
  const outline = (points: Spot[], out: number) => {
    const cross = (o: Spot, a: Spot, b: Spot) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
    const half = (list: Spot[]) => {
      const h: Spot[] = [];
      for (const p of list) {
        while (h.length > 1 && cross(h[h.length - 2]!, h[h.length - 1]!, p) <= 0) h.pop();
        h.push(p);
      }
      return h.slice(0, -1);
    };
    const hull = [...half(sorted), ...half(sorted.reverse())];
    ctx.beginPath();
    // Round each corner, so that the line stays as far from the blocks everywhere.
    hull.forEach((p, i) => {
      const [a, b] = [hull[(i || hull.length) - 1]!, hull[(i + 1) % hull.length]!];
      ctx.arc(p.x, p.y, out, Math.atan2(p.y - a.y, p.x - a.x) - Math.PI / 2, Math.atan2(b.y - p.y, b.x - p.x) - Math.PI / 2);
    });
    ctx.closePath();
  };
  /** Rings round the selected thing and round what a check finds wrong, drawn over the frame; never part of a still. */
  const ring = (m: ReturnType<typeof momentOf>, scale: number, v: View) => {
    const shown = spotsNow(m, v, drawn(), true);
    const dpr = window.devicePixelRatio || 1;
    ctx.save();
    ctx.lineWidth = 2 * dpr;
    ctx.strokeStyle = "#ff6a4a";
    for (const p of shown.filter((x) => !x.part && checks.objects[x.target])) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 12 * scale, 0, Math.PI * 2);
      ctx.stroke();
    }
    const units = new Set(all.filter((o) => o.layer === "units" && (o.target === selected || also.includes(o.target) || o.of === selected || (selected?.startsWith("battles/") && o.target.startsWith(`${selected}/`)))).map((o) => o.target));
    ctx.setLineDash([6 * dpr, 4 * dpr]);
    if (armyId(selected)) units.add(selected!);
    for (const mine of Map.groupBy(shown.filter((p) => units.has(p.target) && p.part !== "apart"), (p) => p.target).values()) {
      const line = (colour: string, width: number) => {
        [ctx.strokeStyle, ctx.lineWidth] = [colour, width * dpr];
        ctx.stroke();
      };
      if (mine.length > 2) outline(mine, 15 * scale);
      else for (const p of mine) ctx.beginPath(), ctx.arc(p.x, p.y, 15 * scale, 0, Math.PI * 2);
      line("#1b120aaa", 5);
      line("#ffd27a", 2.5);
    }
    const sign = boxes().find((x) => x.target === selected);
    if (sign) {
      const [pad, { x, y, w, h }] = [5 * scale, sign.box];
      ctx.strokeStyle = moving ? "#fff2c0" : "#ffd27a";
      ctx.strokeRect(x - pad + (moving?.dx ?? 0), y - pad + (moving?.dy ?? 0), w + 2 * pad, h + 2 * pad);
    }
    for (const p of selected && !sign ? shown.filter((x) => x.target === selected && !units.has(x.target)) : []) {
      const [dx, dy] = moving ? [moving.dx, moving.dy] : [0, 0];
      ctx.strokeStyle = moving ? "#fff2c0" : "#ffd27a";
      ctx.lineWidth = 2 * dpr;
      ctx.beginPath();
      ctx.arc(p.x + dx, p.y + dy, 16 * scale, 0, Math.PI * 2);
      ctx.stroke();
      if (moving) {
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + dx, p.y + dy);
        ctx.stroke();
      }
    }
    ctx.restore();
  };
  /** The notes of the sentence spoken now, each at its spot. */
  const showPins = (v: View) => {
    assets.blocks.aim(v, canvas.width, canvas.height);
    const k = canvas.width / (parseFloat(canvas.style.width) || canvas.width);
    const here = sentenceAt(t);
    const second = (when: string) => {
      try {
        return timeOf(when, scene.beats);
      } catch {
        return -1;
      }
    };
    const w = notes.writing();
    const list = notes.notes().filter((n) => n.spot && n.id !== w?.id && sentenceAt(second(n.when)) === here);
    pins.replaceChildren(...[...list, ...(w?.spot ? [{ ...w, id: "", state: "draft" as const }] : [])].map((n) => {
      const [x, y] = assets.blocks.px(n.spot!.at);
      const b = button(n.state === "answered" ? "!" : "", () => show("notes"), { class: `pin${n.state === "kept" || n.state === "refused" ? " done" : ""}${n.id ? "" : " on"}`, title: n.text, "aria-label": `Notiz: ${n.text}` });
      [b.style.left, b.style.top] = [`${x / k}px`, `${y / k}px`];
      return b;
    }));
  };

  let panelBeat = -1;
  const render = () => {
    pending = false;
    // Something else took the panel: nothing is being added any more.
    if (tool === "add" && !adding.on()) use("select");
    const m = momentOf(drawn(), t);
    const scale = Math.min(canvas.width, canvas.height) / UNITS;
    const v = view ?? m.view;
    if (views?.on()) views.draw();
    else if (versions.on()) versions.draw();
    else drawFrame(ctx, assets, drawn(), adding.over(m), scale, v);
    if (!playing && !covered()) ring(m, scale, v);
    showPins(v);
    units.draw();
    armies.draw();
    time.textContent = `${stamp(t)} von ${minutes(scene.seconds)}`;
    timeline.setTime(t);
    beats.forEach((d, i) => d.classList.toggle("now", i === m.beat.index));
    if (m.beat.index !== panelBeat) {
      panelBeat = m.beat.index;
      spoken.textContent = `„${scene.beats[panelBeat]?.text ?? ""}“`;
      spoken.title = scene.beats[panelBeat]?.text ?? "";
    }
    status.textContent = `Bild ${((v.mpu * 1280) / 1000).toFixed(1).replace(".", ",")} km breit`;
  };
  /** After the time stands still again: what the panel says about this second. */
  let settled = 0;
  const settle = () => {
    clearTimeout(settled);
    settled = window.setTimeout(() => {
      if (playing) return;
      if (tab === "list" && nowOnly.checked) showList();
      if (tab === "props" && selected && !inspector.querySelector(".ask") && /^(groups|battles)\//.test(selected)) showInspector();
    }, 250);
  };
  const redraw = () => {
    if (!pending) {
      pending = true;
      requestAnimationFrame(render);
    }
  };
  const setTime = (s: number) => {
    t = Math.min(scene.seconds, Math.max(0, s));
    redraw();
    settle();
  };
  /** A second the owner chose: the picture goes there, and the sound plays a snippet of it, or plays on from it (#334). */
  const seek = (s: number) => {
    setTime(s);
    until = null;
    if (playing) sound.play(t, () => t);
    else sound.scrub(t);
  };
  const setFree = (on: boolean) => {
    // Leaving the film's camera while it plays pauses it: the picture would no longer be the film.
    if (on && !view && playing) stop();
    view = on ? { ...(view ?? momentOf(scene, t).view) } : null;
    if (on && tool === "note") tool = "note";
    showView();
    redraw();
  };
  const showView = () => {
    stageBox.classList.toggle("free", !!view);
    stageBox.classList.toggle("compare", !!other);
    pill.textContent = other ? `${other.label} · noch nichts geändert` : view ? "Freie Ansicht · der Film ändert sich nicht" : "Filmkamera · so sieht es der Zuschauer";
    toFilm.textContent = other ? "Zurück zur Szene (Esc)" : "Zurück zur Filmkamera (C)";
    showTool();
  };

  // ---- Notes for the agent, and what changed (#398, #399) -------------------------------------------------------------
  const notes = mountNotes(name, noteBox, {
    when: () => beatTimeOf(t, scene.beats),
    moment: (when) => {
      try {
        const s = timeOf(when, scene.beats);
        const text = sentenceAt(s).text;
        return `${minutes(s)}, „${text.length > 46 ? `${text.slice(0, 44)} …` : text}“`;
      } catch {
        return when;
      }
    },
    nameOf: (on) => nameOf(on),
    go: (n) => {
      try {
        seek(timeOf(n.when, scene.beats));
      } catch {
        // Its sentence is gone from the script: the note still says what it is about.
      }
      if (n.on !== "map" && all.some((o) => o.target === n.on)) {
        [selected, also] = [n.on, []];
        showLayers();
        showInspector();
      }
    },
    changes: () => show("open"),
    pick: () => use("note"),
    say: (what, bad) => {
      const link = /^(.*?)(https:\S+)$/.exec(what);
      say("notes", link ? el("span", {}, link[1]!, el("a", { href: link[2]!, target: "_blank", rel: "noopener" }, "Pull Request ansehen")) : what, bad ? "bad" : "good");
    },
    changed: () => {
      const waiting = notes?.notes().filter((n) => n.state === "answered").length;
      tabs.querySelector("[data-tab=notes]")!.textContent = waiting ? `Notizen (${waiting})` : "Notizen";
      if (!selected && !inspector.querySelector(".ask")) showInspector();
      redraw();
    },
  });
  /** Opens a note about a thing, or about a spot of the picture in canvas pixels. */
  const writeNote = (on: string, at?: { x: number; y: number }) => {
    if (playing) stop();
    const m = momentOf(scene, t);
    const mine = at ? [at] : spotsNow(m, view ?? m.view).filter((p) => p.target === on);
    assets.blocks.aim(view ?? m.view, canvas.width, canvas.height);
    const middle = mine.length ? assets.blocks.ground(mine.reduce((a, p) => a + p.x, 0) / mine.length, mine.reduce((a, p) => a + p.y, 0) / mine.length) : null;
    tool = "select";
    showTool();
    show("notes");
    notes.write(on, middle ? { stage: scene.file.stage, at: [Math.round(middle[0]), Math.round(middle[1])] } : undefined);
  };
  let asked = 0;
  const changes = mountChanges(name, changeBox, {
    nameOf: objectName,
    go: (object) => goTo(object),
    compare: async (label, file?: SceneFile) => {
      const mine = ++asked;
      if (label === null || !file) other = null;
      else {
        const next = await loadScene(name, look, file);
        if (!(await compared(next.scene)) || mine !== asked) return;
        other = { label, scene: next.scene };
      }
      showView();
      redraw();
    },
    act: (path, payload) => act(path, payload),
    seek: (s) => seek(s),
    say: (what) => say("change", what, "bad"),
  });

  /** Says when the editor draws without the graphics card, and draws less finely then. */
  let toldSlow = false;
  const saysSlow = () => {
    if (assets.blocks.card) return say("slow", null);
    assets.blocks.ss = 1;
    if (toldSlow) return;
    toldSlow = true;
    say("slow", "Dieser Browser zeichnet ohne Grafikkarte, deshalb ist der Editor langsam. In Chrome unter Einstellungen › System „Grafikbeschleunigung verwenden“ einschalten.", "bad");
  };
  let loading = 0;
  /**
   * Loads the scene again from its file, keeping the second and the camera: what the page shows is what is on disk. The
   * stage stays (block-view.ts); a stage rebuilt meanwhile shows when the page is opened again.
   */
  const reload = async () => {
    const mine = ++loading;
    let next;
    try {
      next = await loadScene(name, look);
      if (mine !== loading) return;
      if (filmsMissing(next.scene).length) {
        working = true;
        redraw();
        say("work", "Das Gefecht wird neu berechnet. Bis dahin zeigt das Bild den alten Stand …");
      }
      if (!(await worked(next.scene))) return;
      working = false;
      say("work", null);
    } catch (e) {
      if (mine === loading) working = false;
      if (mine === loading) say("load", `Die Szene lässt sich nicht neu laden; das Bild zeigt noch den alten Stand. ${reason(e)}`, "bad", again("Nochmal laden", () => void reload()));
      return;
    }
    if (mine !== loading) return;
    say("load", null);
    closeOver();
    ({ scene, assets, script } = next);
    signNames();
    saysSlow();
    other = null;
    spans = shownSpans(scene);
    title.textContent = scene.file.title;
    panelBeat = -1;
    buildBeats();
    showView();
    showLayers();
    // A question asked while the last change was still being read stays open.
    if (!inspector.querySelector(".ask")) showInspector();
    setTime(t);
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
      const at = spotsNow(m, v).find((x) => x.target === target);
      if (!at) return [(dx / scale) * v.mpu, (-dy / scale) * v.mpu];
      const [p, q] = [assets.blocks.ground(at.x, at.y), assets.blocks.ground(at.x + dx, at.y + dy)];
      return [q[0] - p[0], q[1] - p[1]];
    };
    const by = over().map(Math.round) as [number, number];
    const o = all.find((x) => x.target === target)!;
    const ops: Record<string, unknown>[] = [];
    const text = /^texts\/(\d+)$/.exec(target);
    const sign = target.startsWith("signs/") ? scene.file.signs.find((x) => `signs/${x.id}` === target)! : undefined;
    const screen = text ? scene.file.texts[Number(text[1])]?.screen : sign && !sign.on ? (sign.screen ?? [0.5, 0.47]) : undefined;
    // A number or a question without a place stands in the middle until it is given a spot.
    if (sign && screen && !sign.screen) ops.push({ op: "set", scene: name, target, field: "screen", value: [Math.round((screen[0]! + dx / canvas.width) * 1000) / 1000, Math.round((screen[1]! + dy / canvas.height) * 1000) / 1000] });
    else if (screen) ops.push({ op: "move", scene: name, target, to: [Math.round((screen[0] + dx / canvas.width) * 1000) / 1000, Math.round((screen[1] + dy / canvas.height) * 1000) / 1000] });
    else if (alt && target.startsWith("groups/")) {
      // Only the key in effect at this second.
      const times = o.times.filter((w) => w.field.startsWith("keys/"));
      const k = times.filter((w) => w.second !== null && w.second <= t + 1e-6).at(-1) ?? times[0]!;
      ops.push({ op: "move", scene: name, target: `${target}/${k.field}`, by });
    } else ops.push({ op: "move", scene: name, target, by });
    // Where a sign lies in the picture says nothing; where it stands on the ground does.
    const extra = await evidenceFor(o, sign && screen ? "screen" : "move");
    if (!extra) return redraw();
    ops.push(...extra);
    if (!o.locked) ops.push({ op: "lock", scene: name, target });
    await act("/session/apply", { ops, note: `${o.label} verschoben` });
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
  /** A step in the owner's words: his own note, or what it did to what. */
  const batchText = (b: Batch) => {
    const back = /^Rejected: (.+)$/.exec(b.note ?? "");
    const what = back ? `zurückgesetzt: ${back[1]!.split(", ").map((k) => objectName(k.slice(k.indexOf(":") + 1))).join(", ")}` : b.note?.startsWith("The owner's picks") ? "Vorschläge übernommen" : (b.note ?? `${b.op}${b.target ? ` ${nameOf(b.target)}` : ""}`);
    return `${what}${b.scene !== name ? ` (${b.scene})` : ""}`;
  };
  const showSession = () => {
    const s = session!;
    undo.toggleAttribute("disabled", !s.batches);
    redo.toggleAttribute("disabled", !s.redo);
    changed.textContent = count(s.batches);
    changed.toggleAttribute("disabled", !s.batches);
    done.toggleAttribute("disabled", !s.open);
    const kids: (Node | string)[] = [];
    if (!s.open) kids.push(el("div", {}, "Keine offene Sitzung. Deine erste Änderung beginnt eine."));
    else {
      kids.push(el("div", {}, el("b", {}, "Sitzung "), `seit ${clock(s.started)} · ${count(s.batches)}${s.redo ? ` · ${s.redo} zurückgenommen` : ""} · ${s.scenes.join(", ")}`));
      if (s.last.length) kids.push(el("ol", { start: String(s.batches - s.last.length + 1) }, ...s.last.map((b) => el("li", {}, el("b", {}, b.who === "agent" ? "Agent: " : "Du: "), batchText(b)))));
      if (s.outside.length) kids.push(el("div", { class: "ask" }, `Von außen geändert, seit die Sitzung sie schrieb: ${s.outside.join(", ")}.`));
      const discard = el("button", { class: "warn", title: "Jede berührte Szene so zurückschreiben, wie sie zu Beginn war" }, "Sitzung verwerfen");
      discard.addEventListener("click", askDiscard);
      kids.push(el("div", { class: "row" }, discard));
    }
    sessionBox.replaceChildren(...kids);
  };
  const ask = (question: string, yes: string, then: () => void) => {
    const ok = el("button", { class: "warn" }, yes);
    const no = el("button", {}, "Abbrechen");
    ok.addEventListener("click", then);
    say("change", question, "", ok, no);
  };
  /** Hands the session in: a branch and a pull request, with one sentence of why for the agent, if he wants to (#400). */
  const handIn = () => {
    const s = session!;
    if (checks.errors.length) {
      show("open");
      return say("change", `Abgeben geht noch nicht: Die Prüfungen finden ${checks.errors.length} Fehler (rechts unter „Offen“). Behebe sie, oder nimm die Änderung zurück.`, "bad");
    }
    const why = el("input", { type: "text", id: "reason", placeholder: "Warum? Ein Satz für den Agenten, wenn du magst", style: "width:100%;margin-top:7px" });
    const waiting = notes.notes().filter((n) => n.state === "draft").length;
    const ok = el("button", { class: "go" }, "Abgeben");
    ok.addEventListener("click", () => {
      say("change", "Wird abgegeben …");
      void act("/session/keep", { why: why.value });
    });
    why.addEventListener("keydown", (e) => e.key === "Enter" && ok.click());
    say("change", el("div", {}, `${whose(s)} an ${s.scenes.join(", ")} abgeben? Daraus wird ein Pull Request.${waiting ? ` ${waiting} ${waiting === 1 ? "Notiz ist" : "Notizen sind"} noch nicht geschickt.` : ""}`, why), "", ok, el("button", {}, "Noch nicht"));
    why.focus();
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
    const moved = s.steps !== session?.steps || s.started !== session?.started || s.sha !== session?.sha;
    session = s;
    showSession();
    if (moved) void changes.load();
    return theirs;
  };
  const agentDid = (theirs: Batch[]) => say("outside", `Der Agent hat etwas geändert: ${theirs.map(batchText).join("; ")}`);

  type Answer = Awaited<ReturnType<typeof sessionCall>>;
  let line: Promise<unknown> = Promise.resolve();
  let waiting = 0;
  let reloading: Promise<unknown> = Promise.resolve();
  /**
   * One session action; the scene is loaded again when the action wrote its file. Actions go one after another, each
   * with the scene file's sha256 the page last saw: the server refuses one that rests on an older file, so trying again
   * after a lost answer never makes a change twice (#387). Undefined when the server gave no answer.
   */
  const act = (path: string, payload?: unknown, retry?: string): Promise<Answer | undefined> => {
    waiting++;
    // The next one need not wait for the picture: a step can be taken back while its fight is still being worked out.
    const mine = line.then(() => send(path, payload, retry));
    line = mine.catch(() => {});
    return mine.then(async (r) => (await reloading, r)).finally(() => waiting--);
  };
  const send = async (path: string, payload: unknown, retry?: string): Promise<Answer | undefined> => {
    changes.end();
    closeOver();
    if (working && path === "/session/apply") {
      say("change", "Das Gefecht wird noch berechnet. Einen Moment, dann noch einmal.", "bad");
      return undefined;
    }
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
      say("change", el("div", {}, `Abgegeben${k.pushed ? "" : `, aber nur auf diesem Rechner (Branch ${k.branch})`}. ${k.corrections ? `${k.corrections} ${k.corrections === 1 ? "Korrektur" : "Korrekturen"} für den Szenen-Designer festgehalten. ` : ""}`, ...(k.url ? [el("a", { href: k.url, target: "_blank" }, k.url.includes("/pull/") ? "Pull Request" : "Pull Request öffnen")] : []), ...(k.problems.length ? [el("div", {}, k.problems.map(german).join(" · "))] : [])), k.problems.length ? "bad" : "good");
    } else say("change", r.notes?.length ? r.notes.join(" · ") : null, "good");
    if (changed || r.scenes?.includes(name)) reloading = reload().then(() => void recheck());
    return r;
  };

  // ---- What others change while the page is open (#388) ----------------------------------------------------------------
  /** The owner's hand is on something, or a question is open: the scene must not change under it. */
  let held = false;
  addEventListener("pointerdown", () => (held = true), true);
  for (const e of ["pointerup", "pointercancel", "blur"]) addEventListener(e, () => (held = false), true);
  const busy = () => waiting > 0 || held || !!moving || units.pulling() || armies.pulling() || !!inspector.querySelector(".ask");
  const sessionNow = async () => (await (await fetch(`/session?scene=${encodeURIComponent(name)}`)).json()) as Session;
  let silent = 0;
  let looked = 0;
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
    if (++looked % 6 === 0) void notes.load();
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
  void notes.load();
  undo.addEventListener("click", () => act("/session/undo"));
  redo.addEventListener("click", () => act("/session/redo"));
  /** For the editor's tools (#249 on) and tests: one change as one batch of operations by the owner. */
  (window as unknown as { studio: unknown }).studio = { apply: (ops: unknown[], note?: string) => act("/session/apply", { ops, ...(note ? { note } : {}) }), time: () => t, scene: () => scene, select: (target: string | null) => select(target), goTo: (target: string) => goTo(target), at: (target: string) => ((m) => spotsNow(m, view ?? m.view).filter((p) => p.target === target))(momentOf(scene, t)), selected: () => selected, view: () => view ?? momentOf(scene, t).view, free: () => view !== null };

  slider.addEventListener("input", () => seek(Number(slider.value)));
  let playing = false;
  let last = 0;
  let frame = 0;
  /** Where to stop, when only one sentence plays. */
  let until: number | null = null;
  /** Plays what the film does not show too: the switch, or a sentence that is never on screen. */
  let hidden = false;
  const tick = (now: number) => {
    if (!playing) return;
    // The sound is the clock while it plays (#334); before its stems are in, the frame clock.
    const s = sound.time() ?? t + (now - last) / 1000;
    last = now;
    if (until !== null && s >= until) {
      setTime(until - 0.02);
      return stop();
    }
    const shown = hidden || everything.checked ? s : shownFrom(spans, s);
    if (shown === null || shown >= scene.seconds) {
      setTime(shown === null ? spans.at(-1)![1] : scene.seconds);
      return stop();
    }
    setTime(shown);
    // Over to where the film shows this scene again.
    if (shown > s) sound.play(t, () => t);
    frame = requestAnimationFrame(tick);
  };
  const stop = () => {
    playing = false;
    // Without this, play, pause and play within one frame leaves two loops running (#428).
    cancelAnimationFrame(frame);
    sound.stop();
    play.textContent = "▶ Abspielen";
    redraw();
    settle();
  };
  const start = (from: number, to: number | null) => {
    changes.end();
    until = to;
    setTime(from);
    playing = true;
    play.textContent = "❚❚ Anhalten";
    sound.play(t, () => t);
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };
  play.addEventListener("click", (click) => {
    // Play shows the film, so it goes back to its camera; with Shift the free view stays, to watch from there (#384).
    if (!playing && !click.shiftKey) setFree(false);
    if (playing) return stop();
    hidden = false;
    const from = everything.checked ? (t >= scene.seconds ? 0 : t) : (shownFrom(spans, t) ?? spans[0]![0]);
    start(from, null);
  });
  /** This sentence once more, from its start, as the film shows it. */
  const sentence = () => {
    if (playing) stop();
    const b = sentenceAt(t);
    const from = shownFrom(spans, b.start + 0.01);
    hidden = from === null || from >= b.end;
    setFree(false);
    start(hidden ? b.start + 0.01 : from!, b.end);
  };

  // ---- Keys: what each does; which key it is stands in editor-keys.ts (#390) -----------------------------------------
  const DO: Record<KeyId, () => void> = {
    play: () => play.click(),
    playFree: () => play.dispatchEvent(new MouseEvent("click", { shiftKey: true })),
    again: () => sentence(),
    back: () => seek(t - 0.1),
    on: () => seek(t + 0.1),
    backFar: () => seek(t - 1),
    onFar: () => seek(t + 1),
    select: () => use("select"),
    note: () => use("note"),
    add: () => use("add"),
    look: () => setFree(!view),
    none: () => {
      if (covered()) return closeOver();
      if (other) return changes.end();
      if (tool !== "select") return use("select");
      notes.stop();
      select(null);
    },
    remove: () => {
      const o = all.find((x) => x.target === selected);
      if (o && !other && !covered()) things.remove(o);
    },
    undo: () => undo.click(),
    redo: () => redo.click(),
    redoToo: () => redo.click(),
    help: () => help.showModal(),
  };
  /** These may repeat while the key is held; the others count once. */
  const HOLDS: KeyId[] = ["back", "on", "backFar", "onFar"];
  addEventListener("keydown", (e) => {
    const on = e.target as HTMLElement;
    // Somebody is writing, or reading the help.
    if (help.open || on.tagName === "TEXTAREA" || on.tagName === "SELECT" || (on.tagName === "INPUT" && !["range", "checkbox"].includes((on as HTMLInputElement).type))) return;
    const id = keyOf(e);
    if (!id) return;
    e.preventDefault();
    if (!e.repeat || HOLDS.includes(id)) DO[id]();
  });

  // Pan and zoom: a drag on the map or the wheel begins the free view; a click never does (#384).
  let drag: { x: number; y: number } | null = null;
  let down: { x: number; y: number } | null = null;
  /** Pixels a pressed pointer may tremble and still be a click. */
  const CLICK = 4;
  /** Ground metres up the picture for one across: more than one where the camera looks down slanted. */
  const lean = () => assets.blocks.lean;
  /** Canvas pixels of a pointer event. */
  const canvasAt = (e: MouseEvent) => {
    const r = canvas.getBoundingClientRect();
    const k = canvas.width / r.width;
    return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k, k };
  };
  const under = (p: { x: number; y: number }) => {
    // Signs and writing lie over everything else, and all of them can be clicked.
    const sign = boxes().findLast(({ box: b }) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    if (sign) return sign.target;
    const m = momentOf(scene, t);
    return hit(spotsNow(m, view ?? m.view, scene, true), p.x, p.y, (22 * Math.min(canvas.width, canvas.height)) / UNITS);
  };
  /** What a click here would select, beside the pointer (#390). */
  let hovering = 0;
  const hover = (e: PointerEvent) => {
    cancelAnimationFrame(hovering);
    if (playing || other || units.pulling() || armies.pulling() || document.getElementById("words")) return void (tip.hidden = true);
    hovering = requestAnimationFrame(() => {
      const p = canvasAt(e);
      const target = under(p);
      tip.hidden = !target;
      canvas.classList.toggle("thing", !!target);
      if (!target) return;
      tip.textContent = `${nameOf(target)} · ${tool === "note" ? "Klick: Notiz dazu" : tool === "add" ? "Klick: hier" : target === selected || picked().includes(target) ? ((armyId(target) ? armies.free() : canMove(target)) || (UNIT.test(target) && units.free()) ? (also.length ? "ausgewählt, ziehen verschiebt alle zusammen" : "ausgewählt, ziehen verschiebt es") : "ausgewählt") : "Klick wählt es aus"}`;
      const [x, y] = [p.x / p.k, p.y / p.k];
      tip.style.left = `${Math.min(x + 14, canvas.width / p.k - tip.offsetWidth - 6)}px`;
      tip.style.top = `${y > 60 ? y - 34 : y + 20}px`;
    });
  };
  canvas.addEventListener("pointerleave", () => {
    cancelAnimationFrame(hovering);
    tip.hidden = true;
  });
  canvas.addEventListener("pointerdown", (e) => {
    tip.hidden = true;
    down = { x: e.clientX, y: e.clientY };
    // On the selected thing, a drag moves it (#250); anywhere else it pans.
    if (e.button !== 0 || other) return;
    if (tool === "select" && selected && canMove(selected) && !armyId(selected)) {
      const m = momentOf(scene, t);
      const scale = Math.min(canvas.width, canvas.height) / UNITS;
      const p = canvasAt(e);
      if (/^(signs|texts)\//.test(selected) ? under(p) === selected : hit(spotsNow(m, view ?? m.view).filter((x) => x.target === selected), p.x, p.y, 22 * scale)) {
        moving = { dx: 0, dy: 0, alt: e.altKey };
        canvas.setPointerCapture(e.pointerId);
        return;
      }
    }
    if (tool === "select" && !e.shiftKey && picked().includes(under(canvasAt(e)) ?? "") && units.grab(e)) {
      down = null;
      return;
    }
    if (tool === "select" && armyId(selected) && under(canvasAt(e)) === selected && armies.grab(e)) {
      down = null;
      return;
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
    if (!drag || !down) return hover(e);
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
      const p = canvasAt(e);
      const target = under(p);
      if (tool === "note") writeNote(target ?? "map", p);
      else if (tool === "add") adding.click(target, assets.blocks.ground(p.x, p.y), [p.x / canvas.width, p.y / canvas.height]);
      else {
        if (playing) stop();
        const mine = picked();
        const [a, b] = [target && UNIT.test(target) ? unitAt(target) : null, mine[0] ? unitAt(mine[0]) : null];
        if (e.shiftKey && a && b && a.battle === b.battle) {
          const next = mine.includes(target!) ? mine.filter((x) => x !== target) : [...mine, target!];
          select(next[0] ?? null, next.slice(1));
        } else select(target);
      }
    }
    down = null;
    drag = null;
    canvas.classList.remove("dragging");
  });
  // A double click on something written changes its words (#392).
  canvas.addEventListener("dblclick", (e) => {
    if (tool !== "select" || other || covered()) return;
    const o = all.find((x) => x.target === selected);
    if (o && under(canvasAt(e)) === o.target && things.canChange(o.target)) (tip.hidden = true), things.change(o);
  });
  // On everything that lies over the picture too: a hint under the pointer does not stop the zoom.
  wrap.addEventListener(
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
      const r = await fetch(`/still?scene=${encodeURIComponent(name)}&t=${t.toFixed(3)}${look.light ? `&light=${look.light}` : ""}${look.troops ? `&troops=${look.troops}` : ""}${look.signs ? `&signs=${look.signs}` : ""}`, { method: "POST" });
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
  });
  size();
  saysSlow();
  setFree(false);
  setTime(t);
  show("props");
  showLayers();
  showInspector();
  void changes.load();
  void recheck();
  document.body.dataset.ready = "1";
}
