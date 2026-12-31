/**
 * The release of element looks (#184, design page docs/features/storyboard-and-elements/README.md): the owner approves an element by
 * its canvas pictures, and the approval lapses as soon as a picture changes, like `compared` for facts.
 *
 *   content/elements/canvases.json   written by `npm run elements -- canvas`: per element its version and the sha256
 *                                    of each canvas picture, and a hash of the drawing code they were drawn with.
 *   content/releases/ID.json         written only by `npm run release -- ID`, from the owner's own terminal: the
 *                                    version and the pictures' hash the owner saw. Agents never write it.
 *
 * An element counts as released while its release names its current version and its current pictures.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ELEMENTS } from "./elements.ts";
import { releaseSound } from "../sound/catalogue.ts";

export interface CanvasRecord {
  version: number;
  /** sha256 of each canvas picture, by zoom. */
  pictures: Record<string, string>;
  /** One hash of all its pictures: what a release names. */
  hash: string;
  drawn: string;
}
export interface Canvases {
  /** The hash of the drawing code the pictures came from (DRAWING_CODE). */
  code: string;
  elements: Record<string, CanvasRecord>;
}
export interface Release {
  element: string;
  version: number;
  hash: string;
  at: string;
  /** What the owner wrote when releasing, if anything. */
  note?: string;
}

/** The shared collection's files (src/kits/), found by looking, so that a new effect needs no line here. */
const KIT_FOLDER = join(import.meta.dirname, "..", "kits");
const kitFiles = readdirSync(KIT_FOLDER, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".ts")).map((f) => `src/kits/${f.replaceAll("\\", "/")}`).sort();
/** The files whose change can change a canvas picture. */
export const DRAWING_CODE = ["src/web/blocks.ts", ...["cut", "effects", "finish", "land", "light", "material", "page", "weather", "woods"].map((f) => `src/web/block-${f}.ts`), "src/web/block-shapes.ts", "src/web/block-view.ts", "data/city-plans.json", ...kitFiles, "src/web/ground-shapes.ts", "src/scene/block-ground.ts", "src/scene/block-map.ts", "src/scene/blocks.ts", "data/block-style.json", "data/series.json", "src/scene/settings.ts", "data/portraits/hannibal-near.jpg", "data/portraits/hannibal-far.jpg", "src/scene/model.ts", "src/scene/canvas.ts", "src/scene/elements.ts"];

export const canvasesFile = (root: string) => join(root, "content", "elements", "canvases.json");
export const releaseFile = (root: string, id: string) => join(root, "content", "releases", `${id}.json`);

export function codeHash(root: string): string {
  const h = createHash("sha256");
  for (const f of DRAWING_CODE) h.update(f).update("\0").update(existsSync(join(root, f)) ? readFileSync(join(root, f)) : "").update("\0");
  return h.digest("hex").slice(0, 16);
}
export const picturesHash = (pictures: Record<string, string>): string =>
  createHash("sha256").update(JSON.stringify(Object.entries(pictures).sort(([a], [b]) => a.localeCompare(b)))).digest("hex").slice(0, 16);

export function readCanvases(root: string): Canvases {
  const f = canvasesFile(root);
  return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as Canvases) : { code: "", elements: {} };
}
/** Records the pictures `elements canvas` drew; elements not drawn this time keep their record. */
export function recordCanvases(root: string, drawn: Record<string, Record<string, string>>, at = new Date().toISOString()): void {
  const c = readCanvases(root);
  c.code = codeHash(root);
  for (const [id, pictures] of Object.entries(drawn)) {
    const e = ELEMENTS.find((x) => x.id === id)!;
    c.elements[id] = { version: e.version, pictures, hash: picturesHash(pictures), drawn: at };
  }
  c.elements = Object.fromEntries(Object.entries(c.elements).sort(([a], [b]) => a.localeCompare(b)));
  mkdirSync(join(root, "content", "elements"), { recursive: true });
  writeFileSync(canvasesFile(root), JSON.stringify(c, null, 1) + "\n");
}

export function readReleases(root: string): Release[] {
  const dir = join(root, "content", "releases");
  return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as Release) : [];
}

export type ReleaseState = "released" | "lapsed" | "unreleased";
/** Whether an element is released now, and why not. */
export function releaseState(id: string, canvases: Canvases, releases: Release[]): { state: ReleaseState; why: string; release?: Release } {
  const e = ELEMENTS.find((x) => x.id === id);
  const r = releases.find((x) => x.element === id);
  if (!e) return { state: "unreleased", why: "not in the catalogue" };
  if (!r) return { state: "unreleased", why: "the owner has not released it" };
  const c = canvases.elements[id];
  if (r.version !== e.version) return { state: "lapsed", why: `released as v${r.version}; the catalogue is at v${e.version}`, release: r };
  if (!c || c.hash !== r.hash) return { state: "lapsed", why: `its canvas changed since the owner released it on ${r.at.slice(0, 10)}`, release: r };
  return { state: "released", why: `released v${r.version} on ${r.at.slice(0, 10)}`, release: r };
}

/** What `npm run check` says: lapsed releases, canvases drawn from older code or another version, films with unreleased elements. */
export function releaseProblems(root: string): { level: "error" | "warning"; where: string; text: string }[] {
  const out: { level: "error" | "warning"; where: string; text: string }[] = [];
  const canvases = readCanvases(root);
  const releases = readReleases(root);
  for (const r of releases) {
    const where = `releases/${r.element}`;
    if (!ELEMENTS.some((e) => e.id === r.element)) out.push({ level: "error", where, text: `no element "${r.element}" in the catalogue` });
    else {
      const s = releaseState(r.element, canvases, releases);
      if (s.state === "lapsed") out.push({ level: "warning", where, text: `lapsed: ${s.why}. The owner looks again and releases it with npm run release -- ${r.element}` });
    }
  }
  if (Object.keys(canvases.elements).length && canvases.code !== codeHash(root))
    out.push({ level: "warning", where: "elements/canvases.json", text: "the canvases were drawn with older drawing code: run npm run elements -- canvas, and the owner looks again where a picture changed" });
  for (const [id, c] of Object.entries(canvases.elements)) {
    const e = ELEMENTS.find((x) => x.id === id);
    if (e && c.version !== e.version) out.push({ level: "warning", where: "elements/canvases.json", text: `${id}: its canvas shows v${c.version}, the catalogue is at v${e.version}: run npm run elements -- canvas ${id}` });
  }
  // A scene that is no longer a draft is a film: it may use released elements only. A warning until the first film of
  // the Alps video is cut (export is not built yet); then an error.
  const scenes = join(root, "content", "scenes");
  if (existsSync(scenes))
    for (const f of readdirSync(scenes).filter((x) => x.endsWith(".json"))) {
      let s: { status?: string; groups?: { element?: string; kind?: string }[] };
      try {
        s = JSON.parse(readFileSync(join(scenes, f), "utf8"));
      } catch {
        continue; // A scene that is not JSON is named by the scene checks; it must not stop the others.
      }
      if (s.status === "draft") continue;
      const used = new Set((s.groups ?? []).map((g) => g.element).filter((x): x is string => !!x));
      for (const id of used) if (releaseState(id, canvases, releases).state !== "released") out.push({ level: "warning", where: `scenes/${f.replace(/\.json$/, "")}`, text: `a film uses "${id}", which the owner has not released` });
    }
  return out;
}

/** `release ID [NOTE]`: the owner releases an element as its canvas shows it now. Needs the owner's own terminal. */
export async function releaseCommand(root: string, args: string[]): Promise<number> {
  const [id, ...note] = args;
  if (!id) {
    console.error("Name the element: npm run release -- ELEMENT [NOTE], or a sound: npm run release -- sound:ID [NOTE]");
    return 1;
  }
  // A sound of the catalogue (#323): released as its file is now.
  if (id.startsWith("sound:")) return releaseSound(root, id.slice("sound:".length), note);
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    console.error("release needs the owner's own terminal, and refuses to run without one.");
    return 1;
  }
  const e = ELEMENTS.find((x) => x.id === id);
  if (!e) {
    console.error(`no element "${id}" in the catalogue (npm run elements)`);
    return 1;
  }
  const canvases = readCanvases(root);
  const c = canvases.elements[id];
  if (!c) {
    console.error(`${id} has no canvas yet: npm run elements -- canvas ${id}`);
    return 1;
  }
  if (c.version !== e.version || canvases.code !== codeHash(root)) {
    console.error(`${id}: its canvas is older than the code (drawn as v${c.version}; the catalogue is at v${e.version}). Draw it again first: npm run elements -- canvas ${id}`);
    return 1;
  }
  console.log(`${id} v${e.version}: ${e.what}`);
  for (const [zoom, sha] of Object.entries(c.pictures)) console.log(`  ${zoom.padEnd(7)} renders/elements/${id}/${zoom}.png  ${sha.slice(0, 16)}`);
  const { createInterface } = await import("node:readline/promises");
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question("Have you looked at these pictures yourself? Type the element's name to release it: ");
  rl.close();
  if (answer.trim() !== id) {
    console.error("Not released.");
    return 1;
  }
  const r: Release = { element: id, version: e.version, hash: c.hash, at: new Date().toISOString(), ...(note.length ? { note: note.join(" ") } : {}) };
  mkdirSync(join(root, "content", "releases"), { recursive: true });
  writeFileSync(releaseFile(root, id), JSON.stringify(r, null, 1) + "\n");
  console.log(`Released ${id} v${e.version}. Commit content/releases/${id}.json.`);
  return 0;
}
