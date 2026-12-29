/**
 * Element canvases (#183, design page docs/features/storyboard-and-elements/README.md): every element of the catalogue drawn alone by the
 * film's own renderer, so the owner judges each look once and not in every storyboard. A canvas is an ordinary scene
 * made in a temporary folder: a quiet patch of ground on the Rhône stage, the element on each of its sides,
 * the ends of its size and its facings in rows below, and three cuts: far, middle and close.
 *
 * `npm run elements -- canvas [ID…]` draws them into renders/elements/ID/ (far.png, middle.png, close.png) and prints
 * each picture's hash; the Episode pages show them on the Elements page.
 */
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { drawInChrome, type Site } from "../map/stills.ts";
import style from "../../data/block-style.json" with { type: "json" };
import { sceneSite } from "./command.ts";
import { ELEMENTS, type Element } from "./elements.ts";
import { OWNERS, SIDES } from "./settings.ts";
import { forward, type Projection } from "../map/projection.ts";
import { beatTimes, type Pair, type SceneFile, type Script } from "./model.ts";
import { recordCanvases } from "./release.ts";

/** The patch: open ground east of the Rhône crossing, on a built stage, away from the river and the coast. */
export const CANVAS_STAGE = "rhone";
export const CANVAS_AT: Pair = [-2000, -43000];
/** The three cuts: how wide the picture is, in km. Far is the storyboard's wide shot, close is the crossing. */
export const ZOOMS = [
  { id: "far", km: 40 },
  { id: "middle", km: 12 },
  { id: "close", km: 3 },
] as const;
const WIDTH_PX = 1280;
const HEIGHT_PX = 720;
/** Elements the canvas cannot draw yet, and why. */
export const NO_CANVAS: Record<string, string> = {
  volley: "blocks draw no volley yet (#435)",
  "realm.name": "the map writes no realm names: the cities carry theirs",
  "day-scroll": "the scroll is drawn from the scene's texts in a later slice",
};

/**
 * The realms (#214) are drawn on the campaign stage, at the 218 BC snapshot, at three cuts of their own: the whole
 * western Mediterranean, Italy, and a close one where the element shows best. Places in degrees (lon, lat).
 */
export const REALM_STAGE = "campaign";
export const REALM_YEAR = 218;
const REALM_CUTS: Record<string, { far: [number, number, number]; middle: [number, number, number]; close: [number, number, number]; on?: string[][] }> = {
  "realm.plate": { far: [4, 41, 2400], middle: [11.5, 41.6, 1000], close: [9.9, 44.9, 320] },
  "realm.ally": { far: [4, 41, 2400], middle: [11.5, 41.6, 1000], close: [14.3, 37.6, 420] },
  "realm.name": { far: [4, 41, 2400], middle: [-1, 39.5, 1200], close: [11.5, 41.6, 900] },
  "realm.spotlight": { far: [4, 41, 2400], middle: [4, 41, 2400], close: [11.5, 41.6, 1000], on: [["carthage"], ["rome"], ["roman-italy"]] },
};
/** Each sign on the campaign map at the same three cuts, over Rome or in the middle; the words claim nothing. */
const SIGN_CUTS = { far: [4, 41, 2400], middle: [11.5, 41.6, 1000], close: [12.5, 41.9, 420] } as const;
const SIGN_WORDS: Record<string, object> = {
  region: { words: "Latium" },
  word: { words: "Wort", note: "was es heißt" },
  intro: { words: "Name", lines: ["erste Zeile", "zweite Zeile", "dritte Zeile"].map((words) => ({ words, facts: [] })) },
  number: { number: 100, words: "wovon" },
  source: { words: "Was die Quelle sagt, in unseren Worten", source: "Quelle, Stelle" },
  speech: { words: "Was einer sagt.", source: "Quelle, Stelle" },
  thought: { words: "Was einer glaubt.", source: "Quelle, Stelle" },
  question: { words: "Was fragt die Geschichte?" },
};
const realmProjection = (): Projection => JSON.parse(readFileSync(new URL(`../../data/map/${REALM_STAGE}.json`, import.meta.url), "utf8")).projection;

/** Rome. */
const SIGN_AT = forward(realmProjection(), 12.4839, 41.8925).map(Math.round) as Pair;

/** Which group kinds an element draws as, per side (the drawing code still keys on the old kinds). */
const GROUPED = new Set(["counter.foot", "counter.horse", "counter.column", "counter.hero", "boat", "ship", "raft", "elephant", "horse", "camp", "fire", "blaze"]);
const sidesOf = (e: Element): string[] => (e.sides === "any" ? [...SIDES] : [...e.sides]);

/** Twelve words a beat: about six seconds at the film's pace, so each cut holds still for its picture. */
const WORDS = "Das Element auf ruhigem Grund gezeichnet von der Maschine des Films selbst";

/** The canvas of one element as a scene and its script; null when it has none yet. */
export function canvasOf(e: Element): { scene: SceneFile; script: Script; stills: { zoom: string; t: number }[]; stage: string } | null {
  if (NO_CANVAS[e.id]) return null;
  const name = `canvas-${e.id.replace(/\./g, "-")}`;
  const script = { id: name, title: `Canvas ${e.id}`, language: "de", beats: ZOOMS.map((z) => ({ id: z.id, text: WORDS })) } as unknown as Script;
  const sign = e.id.startsWith("sign.") ? e.id.slice(5) : null;
  const realm = sign ? { far: [...SIGN_CUTS.far], middle: [...SIGN_CUTS.middle], close: [...SIGN_CUTS.close] } as (typeof REALM_CUTS)[string] : REALM_CUTS[e.id];
  if (realm) {
    // The realm layer as the film draws it, the 218 snapshot; a spotlight lifts one realm in each cut.
    const scene = {
      format: 1, title: `Canvas: ${e.id}`, script: name, stage: REALM_STAGE, status: "draft",
      timing: { words_per_minute: 130, pause: 0.6, tail: 1.5, how: "Canvas: each cut holds still" },
      places: {}, time: [{ at: "far", light: "evening", hour: "canvas", assume: "The look's own light, which claims nothing" }],
      camera: ZOOMS.map((z) => {
        const [lon, lat, km] = realm[z.id];
        return { at: z.id, look: forward(realmProjection(), lon, lat).map(Math.round) as Pair, width_km: km };
      }),
      groups: [], flashes: [], smoke: [], arrows: [], texts: [], moods: [], falls: [],
      realms: [{ at: "far", year: REALM_YEAR }],
      ...(sign ? { signs: ZOOMS.map((z) => ({ id: `${sign}-${z.id}`, sign, from: z.id, to: `${z.id}.end`, assume: "canvas", ...(["number", "question"].includes(sign) ? {} : { on: SIGN_AT }), ...SIGN_WORDS[sign] })) } : {}),
      spotlights: (realm.on ?? []).map((on, i) => ({ on, from: `${ZOOMS[i]!.id} +0.3`, to: `${ZOOMS[i]!.id}.end`, seconds: 0.8 })),
    } as unknown as SceneFile;
    for (const [i, on] of (realm.on ?? []).entries()) (scene.texts as unknown[]).push({ text: `spotlight: ${on.join(", ")}`, from: ZOOMS[i]!.id, to: `${ZOOMS[i]!.id}.end`, kind: "caption", screen: [0.5, 0.92], without_fact: "canvas" });
    const times = beatTimes(script, scene.timing);
    return { scene, script, stage: REALM_STAGE, stills: times.map((b) => ({ zoom: b.id, t: Math.round((b.start + 0.75 * (b.end - b.start)) * 100) / 100 })) };
  }
  const scene: SceneFile = {
    format: 1, title: `Canvas: ${e.id}`, script: name, stage: CANVAS_STAGE, status: "draft",
    timing: { words_per_minute: 130, pause: 0.6, tail: 1.5, how: "Canvas: each cut holds still" },
    places: {},
    time: [{ at: "far", light: "evening", hour: "canvas", assume: "The look's own light, which claims nothing" }],
    camera: ZOOMS.map((z) => ({ at: z.id, look: CANVAS_AT, width_km: z.km })),
    groups: [], flashes: [], smoke: [], arrows: [], texts: [], moods: [], falls: [], fights: [], volleys: [],
  } as unknown as SceneFile;
  const s = scene as unknown as Record<string, unknown[]>;
  const at = (dx: number, dy: number, km: number): Pair => [Math.round(CANVAS_AT[0] + dx * km * 1000), Math.round(CANVAS_AT[1] + dy * km * 1000)];
  // Each cut re-places everything for its width: columns across, rows down, as fractions of the picture's width.
  // A portrait shows a person: one column for each who has one.
  const people = e.id === "counter.hero" ? Object.entries(style.portraits.people) : null;
  const sides = people ? people.map(([, p]) => p.side) : sidesOf(e);
  const col = (i: number, n: number) => (n === 1 ? 0 : -0.3 + (0.6 * i) / (n - 1));
  const sizeP = e.params.find((p) => p.name === "size");
  const rows: { label: string; size?: number; facings?: number[]; burns?: boolean }[] = [{ label: "" }];
  if (sizeP?.range) rows.push({ label: `size ${sizeP.range[0]}`, size: sizeP.range[0] }, { label: `size ${sizeP.range[1]}`, size: sizeP.range[1] });
  if (e.params.some((p) => p.name === "facing")) rows.push({ label: "facing 0 · 90 · 180 · 270", facings: [0, 90, 180, 270] });
  if (e.id === "camp") rows.push({ label: "burning", burns: true });
  const rowY = (r: number) => 0.12 - (0.26 * r) / Math.max(1, rows.length - 1) - (rows.length === 1 ? 0.06 : 0);
  if (GROUPED.has(e.id)) {
    const count = e.count_means === "nothing" ? 3 : 1;
    rows.forEach((row, r) => {
      const cells = row.facings ? row.facings.map((f) => ({ side: sides[0]!, facing: f })) : sides.map((side) => ({ side, facing: 90 }));
      cells.forEach((c, i) => {
        const x = col(i, cells.length);
        const keys = ZOOMS.map((z) => ({ at: z.id, line: [at(x - 0.03, rowY(r), z.km), at(x + 0.03, rowY(r), z.km)], facing: c.facing, alpha: 1 }));
        if (row.burns) s.groups!.push({ id: `fire${r}-${i}`, element: "blaze", side: "neutral", count: 1, basis: "invented", note: "canvas", keys });
        s.groups!.push({ id: `r${r}-${i}`, element: e.id, side: c.side, ...(people ? { for: people[i]![0] } : {}), count, basis: "invented", note: "canvas", ...(row.size ? { size: row.size } : {}), keys });
      });
    });
  } else if (e.id === "flash" || e.id === "smoke" || e.id === "arrow.move") {
    // The picture is taken three quarters into each cut: a flash is struck just before, smoke rises from the start.
    // An arrow stays once grown, so there is one, sized for the middle cut: small far off, cut by the edges close up.
    const held = beatTimes(script, scene.timing).map((b) => 0.75 * (b.end - b.start));
    ZOOMS.forEach((z, i) => {
      if (e.id === "flash") s.flashes!.push({ at: `${z.id} +${(held[i]! - 0.15).toFixed(2)}`, on: at(0, 0.05, z.km), seconds: 1 });
      if (e.id === "smoke") s.smoke!.push({ at: `${z.id} +0.5`, on: at(0, 0.05, z.km), seconds: 6 });
    });
    if (e.id === "arrow.move") s.arrows!.push({ at: "far +0.2", from: at(-0.25, 0, 12), to: at(0.25, 0.08, 12), grow: 2 });
  } else if (e.id === "fight" || e.id === "volley") {
    // Two bodies face each other in every cut, sized for it. A fight runs through each cut, so the still (three
    // quarters in) shows the loser well cracked; a volley is in the air then, and an earlier one is stuck in the ground.
    const held = beatTimes(script, scene.timing).map((b) => 0.75 * (b.end - b.start));
    const pairs = e.id === "fight"
      ? [{ a: [OWNERS[0]!, "counter.foot"], b: [OWNERS[2]!, "counter.foot"], y: 0.08, loser: "b" }, { a: [OWNERS[1]!, "counter.horse"], b: [OWNERS[0]!, "counter.horse"], y: -0.12, loser: "a" }]
      : [{ a: [OWNERS[0]!, "counter.foot"], b: [OWNERS[2]!, "counter.foot"], y: 0.02, loser: "" }];
    const gap = e.id === "fight" ? 0.1 : 0.42;
    // A dead counter stays gone, so each cut has counters of its own, shown only in that cut.
    pairs.forEach((p, r) => {
      ZOOMS.forEach((z, i) => {
        const id = (k: string) => `${k}${r}-${z.id}`;
        for (const [k, [side, element]] of [["a", p.a], ["b", p.b]] as const) {
          const x = k === "a" ? -gap / 2 : gap / 2;
          const keys: unknown[] = [{ at: z.id, line: [at(x, p.y + 0.035, z.km), at(x, p.y - 0.035, z.km)], alpha: 1 }];
          if (ZOOMS[i + 1]) keys.push({ at: ZOOMS[i + 1]!.id, alpha: 0 });
          s.groups!.push({ id: id(k), element, side, count: 2, basis: "invented", note: "canvas", keys });
        }
        if (e.id === "fight") s.fights!.push({ a: id("a"), b: id("b"), from: `${z.id} +0.2`, to: `${z.id}.end`, loser: id(p.loser), dies: [0], assume: "canvas" });
        else for (const back of [3.4, 0.9]) s.volleys!.push({ at: `${z.id} +${(held[i]! - back).toFixed(2)}`, shooters: id("a"), target: id("b"), assume: "canvas" });
      });
    });
  } else if (e.id === "label" || e.id === "caption") {
    for (const z of ZOOMS)
      s.texts!.push(e.id === "label" ? { text: "Rhône", from: z.id, to: `${z.id}.end`, kind: "label", on: at(0, 0.05, z.km), without_fact: "canvas" } : { text: "Polybius: Lager in Brand · Livius: Lager erobert", from: z.id, to: `${z.id}.end`, kind: "caption", screen: [0.5, 0.86], without_fact: "canvas" });
  } else if (e.id === "light" || e.id === "night") {
    // One rung a cut, all at the middle zoom; night is the evening rung under the night grade.
    const rungs = e.id === "light" ? ["day", "evening", "golden"] : ["evening", "night", "night"];
    s.time = ZOOMS.map((z, i) => ({ at: z.id, light: rungs[i], hour: rungs[i], assume: "canvas" }));
    s.camera = ZOOMS.map((z) => ({ at: z.id, look: CANVAS_AT, width_km: 12 }));
    for (const [i, side] of OWNERS.entries())
      s.groups!.push({ id: `k${i}`, element: "counter.foot", side, count: 1, basis: "invented", note: "canvas", keys: [{ at: "far", line: [at(col(i, 3) - 0.02, 0.04, 12), at(col(i, 3) + 0.02, 0.04, 12)], alpha: 1 }] });
  } else return null;
  // The row and column names, so the owner can say which cell a comment is about.
  for (const z of ZOOMS) {
    if (GROUPED.has(e.id)) {
      rows.forEach((row, r) => {
        const names = row.facings ? row.facings.map(String) : people ? people.map(([who]) => who) : sides;
        if (r === 0 || row.facings) names.forEach((n, i) => s.texts!.push({ text: n, from: z.id, to: `${z.id}.end`, kind: "label", on: at(col(i, names.length), rowY(r) - 0.045, z.km), without_fact: "canvas" }));
        if (row.label) s.texts!.push({ text: row.label, from: z.id, to: `${z.id}.end`, kind: "caption", screen: [0.5, Math.min(0.95, 0.5 - rowY(r) * (WIDTH_PX / HEIGHT_PX) + 0.07)], without_fact: "canvas" });
      });
    }
  }
  const times = beatTimes(script, scene.timing);
  const stills = times.map((b) => ({ zoom: b.id, t: Math.round((b.start + 0.75 * (b.end - b.start)) * 100) / 100 }));
  return { scene, script, stills, stage: CANVAS_STAGE };
}

/** `elements canvas [ID…]`: draws the canvases in headless Chrome into renders/elements/ID/ZOOM.png. */
export async function drawCanvases(root: string, ids: string[]): Promise<number> {
  const built = (stage: string) => existsSync(join(root, "data", "cache", "map", stage, "stage.json"));
  if (!built(CANVAS_STAGE)) {
    console.error(`stage ${CANVAS_STAGE} is not built. Run: npm run map -- build ${CANVAS_STAGE}`);
    return 1;
  }
  const unknown = ids.filter((id) => !ELEMENTS.some((e) => e.id === id));
  if (unknown.length) {
    console.error(`no element ${unknown.map((x) => `"${x}"`).join(", ")} in the catalogue (npm run elements)`);
    return 1;
  }
  const content = mkdtempSync(join(tmpdir(), "studio-canvas-"));
  const drawn: Record<string, Record<string, string>> = {};
  try {
    mkdirSync(join(content, "scenes"));
    mkdirSync(join(content, "scripts"));
    for (const e of ELEMENTS.filter((x) => !ids.length || ids.includes(x.id))) {
      const c = canvasOf(e);
      if (!c) {
        console.log(`${e.id.padEnd(15)} no canvas: ${NO_CANVAS[e.id] ?? "not drawable alone yet"}`);
        continue;
      }
      if (!built(c.stage)) {
        console.log(`${e.id.padEnd(15)} skipped: stage ${c.stage} is not built (npm run map -- build ${c.stage})`);
        continue;
      }
      const name = c.scene.script;
      writeFileSync(join(content, "scenes", `${name}.json`), JSON.stringify(c.scene));
      writeFileSync(join(content, "scripts", `${name}.json`), JSON.stringify(c.script));
      const real = sceneSite(root, "/web/render.ts");
      const site: Site = { ...real, dirs: { ...real.dirs, content } };
      const tmpOut = join(content, "out", name);
      const query = `scene=${name}&t=${c.stills.map((x) => x.t).join(",")}&w=${WIDTH_PX}&h=${HEIGHT_PX}`;
      const lines = await drawInChrome(site, tmpOut, query);
      const out = join(root, "renders", "elements", e.id);
      mkdirSync(out, { recursive: true });
      for (const [i, z] of c.stills.entries()) {
        const line = lines.find((l) => l.includes(`-${z.t.toFixed(3).replace(".", "s")}.png`));
        if (!line) throw new Error(`${e.id}: no picture for ${z.zoom}`);
        copyFileSync(join(tmpOut, line.split(" ")[0]!), join(out, `${z.zoom}.png`));
        (drawn[e.id] ??= {})[z.zoom] = createHash("sha256").update(readFileSync(join(out, `${z.zoom}.png`))).digest("hex");
        console.log(`renders/elements/${e.id}/${z.zoom}.png ${line.split(" ")[1]}${i === 0 ? `  (v${e.version}, ${e.status})` : ""}`);
      }
    }
    // The pictures' hashes go into git (content/elements/canvases.json): a release names them (#184).
    recordCanvases(root, drawn);
    console.log(`content/elements/canvases.json: ${Object.keys(drawn).length} elements recorded`);
  } finally {
    rmSync(content, { recursive: true, force: true });
  }
  return 0;
}
