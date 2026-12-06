/**
 * The scene model: everything a frame needs, worked out from the scene file and the second alone. Pure TypeScript with
 * no browser and no Node APIs, so the page and the tests run the same code. No clock, no randomness, no memory of
 * earlier frames: `momentOf(scene, t)` gives the same answer for the same scene and second, in any order.
 *
 * Positions are stage metres (east, north). Times in the file count from the script's beats: "angriff" is the start of
 * that beat, "angriff +1.5" a second and a half into it, "angriff.end -1" one second before its end. docs/content.md
 * describes the file.
 */

export type Pair = [number, number];

// ---- The files -------------------------------------------------------------------------------------------------

export interface ScriptBeat {
  id: string;
  text: string;
  see: string;
  facts?: string[];
  without_fact?: string;
}
export interface Script {
  title: string;
  beats: ScriptBeat[];
}

export interface RouteFile {
  id: string;
  label: string;
  grade: string;
  /** x, y, height, metres along. */
  points: [number, number, number, number][];
  high: Pair[];
  length: number;
}

/** A place: stage metres, or a fraction of the route's length and metres across it towards the higher ground. */
export type Pos = Pair | { route: number; across?: number };

/** A change that starts `at` and takes `seconds` (0: a cut). */
interface Change {
  at: string;
  seconds?: number;
}
export interface CameraKey extends Change {
  look: Pos;
  /** Width of the picture in kilometres. */
  width_km: number;
}
export interface MoodKey extends Change {
  mood: "danger" | "relief" | "night";
  strength: number;
  on?: Pos;
  radius_km?: number;
}
export interface GroupKey extends Change {
  /** Where along the route the group stands, from its last mark to its first (fractions of the route). */
  along?: Pair;
  /** Metres across the route, towards the higher ground (negative: the lower side). */
  across?: number;
  /** Metres moved, east and north, on top of the place on the route. */
  shift?: Pair;
  alpha?: number;
}
export interface Group {
  id: string;
  kind: "allobroges" | "carthaginians" | "column" | "fire";
  count: number;
  /** Where it comes from (docs/evidence.md): `source` if a fact says it was there, `invented` for the picture only. */
  basis: "source" | "invented";
  facts?: string[];
  note?: string;
  keys: GroupKey[];
}
export interface Fall {
  group: string;
  /** Which mark, counted from the last of the group. */
  mark: number;
  at: string;
}
export interface Flash {
  at: string;
  on: Pos;
  seconds?: number;
  facts?: string[];
}
export interface Text {
  text: string;
  from: string;
  to: string;
  kind: "route-label" | "counter" | "caption";
  /** Spot in the picture, 0,0 top left to 1,1 bottom right; or on the ground. */
  screen?: Pair;
  on?: Pos;
  facts?: string[];
  without_fact?: string;
}
export interface Arrow {
  from: Pos;
  to: Pos;
  at: string;
  grow: number;
  facts?: string[];
}
export interface SnowKey extends Change {
  strength: number;
}
export interface SceneFile {
  format: 1;
  title: string;
  script: string;
  stage: string;
  timing: { words_per_minute: number; pause: number; tail: number; how: string };
  route: { id: string; keys: (Change & { to: number })[] };
  camera: CameraKey[];
  moods: MoodKey[];
  groups: Group[];
  falls: Fall[];
  flashes: Flash[];
  snow: { above_m: number; soft_m: number; around: Pos; radius_km: number; keys: SnowKey[]; facts: string[]; why: string };
  texts: Text[];
  arrows: Arrow[];
}

// ---- Times from beats ----------------------------------------------------------------------------------------------

/** Spoken words: anything with a letter or a digit. A dash or a colon is not a word. */
export const words = (text: string) => text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

export interface BeatTime {
  id: string;
  index: number;
  start: number;
  end: number;
  words: number;
  text: string;
  see: string;
}

/**
 * Beat lengths from word counts at the scene's pace, plus a pause after each. `seconds` replaces the count for any beat
 * whose real length is known (from recorded or generated speech, step 2).
 */
export function beatTimes(script: Script, timing: SceneFile["timing"], seconds: Record<string, number> = {}): BeatTime[] {
  let t = 0;
  return script.beats.map((b, index) => {
    const n = words(b.text);
    const len = seconds[b.id] ?? (n / timing.words_per_minute) * 60 + timing.pause;
    const beat = { id: b.id, index, start: round(t), end: round(t + len), words: n, text: b.text, see: b.see };
    t += len;
    return beat;
  });
}

const round = (v: number) => Math.round(v * 1000) / 1000;

/** "beat", "beat +1.5", "beat.end -2", or a plain number of seconds. */
export function timeOf(when: string, beats: BeatTime[]): number {
  const m = /^\s*([\w-]+?)(\.end)?\s*(?:([+-])\s*(\d+(?:\.\d+)?))?\s*$/.exec(when);
  if (/^\s*\d+(\.\d+)?\s*$/.test(when)) return Number(when);
  if (!m) throw new Error(`cannot read the time "${when}"`);
  const b = beats.find((x) => x.id === m[1]);
  if (!b) throw new Error(`the time "${when}" names no beat of the script`);
  const base = m[2] ? b.end : b.start;
  return round(base + (m[3] === "-" ? -1 : 1) * Number(m[4] ?? 0));
}

// ---- Places on the route -------------------------------------------------------------------------------------------

/** The point a fraction of the way along the route, with the unit vector across it towards the higher ground. */
export function along(route: RouteFile, f: number): { x: number; y: number; z: number; high: Pair } {
  const p = route.points;
  const d = Math.min(1, Math.max(0, f)) * route.length;
  let i = 0;
  while (i + 2 < p.length && p[i + 1]![3] < d) i++;
  const [a, b] = [p[i]!, p[i + 1]!];
  const k = b[3] > a[3] ? (d - a[3]) / (b[3] - a[3]) : 0;
  const [ha, hb] = [route.high[i]!, route.high[i + 1]!];
  const hx = ha[0] + (hb[0] - ha[0]) * k;
  const hy = ha[1] + (hb[1] - ha[1]) * k;
  const n = Math.hypot(hx, hy) || 1;
  return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, z: a[2] + (b[2] - a[2]) * k, high: [hx / n, hy / n] };
}

export function place(route: RouteFile, p: Pos): Pair {
  if (Array.isArray(p)) return p;
  const q = along(route, p.route);
  const a = p.across ?? 0;
  return [q.x + q.high[0] * a, q.y + q.high[1] * a];
}

// ---- Changes over time ---------------------------------------------------------------------------------------------

/** Starts and stops gently. */
export const ease = (u: number) => {
  const c = Math.min(1, Math.max(0, u));
  return c * c * (3 - 2 * c);
};

/** How far a change starting at `at` and lasting `seconds` has come at `t`. */
const progress = (t: number, at: number, seconds: number) => (seconds <= 0 ? (t >= at ? 1 : 0) : ease((t - at) / seconds));

/** Folds the changes that have begun by `t` into one value, each from where the last one left it. */
function fold<K>(keys: K[], start: (k: K) => number, seconds: (k: K) => number, t: number, apply: (k: K, u: number) => void): void {
  for (const k of keys) {
    const at = start(k);
    if (at > t) break;
    apply(k, progress(t, at, seconds(k)));
  }
}

const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

// ---- The moment ----------------------------------------------------------------------------------------------------

/** The scene with its times worked out and its route loaded: still plain data. */
export interface Scene {
  file: SceneFile;
  route: RouteFile;
  beats: BeatTime[];
  seconds: number;
}

export function resolve(file: SceneFile, script: Script, route: RouteFile, seconds: Record<string, number> = {}): Scene {
  if (route.id !== file.route.id) throw new Error(`the scene wants route ${file.route.id}, not ${route.id}`);
  const beats = beatTimes(script, file.timing, seconds);
  const scene = { file, route, beats, seconds: round(beats[beats.length - 1]!.end + file.timing.tail) };
  // Every time must be readable, and the changes of each list must come in order.
  const ordered = (what: string, list: { at: string }[]) => {
    let last = -Infinity;
    for (const k of list) {
      const t = timeOf(k.at, beats);
      if (t < last) throw new Error(`${what}: "${k.at}" comes before the change above it`);
      last = t;
    }
  };
  ordered("camera", file.camera);
  ordered("route", file.route.keys);
  ordered("snow", file.snow.keys);
  for (const mood of ["danger", "relief", "night"]) ordered(`moods (${mood})`, file.moods.filter((m) => m.mood === mood));
  for (const g of file.groups) ordered(`group ${g.id}`, g.keys);
  for (const x of [...file.falls, ...file.flashes, ...file.arrows]) timeOf(x.at, beats);
  for (const x of file.texts) [timeOf(x.from, beats), timeOf(x.to, beats)];
  for (const f of file.falls) if (!file.groups.some((g) => g.id === f.group)) throw new Error(`a fall names no group "${f.group}"`);
  return scene;
}

export interface View {
  x: number;
  y: number;
  /** Metres per layout unit (720 units on the short side, 1280 across a 16:9 picture). */
  mpu: number;
}
export interface Mark {
  group: string;
  kind: Group["kind"];
  index: number;
  x: number;
  y: number;
  alpha: number;
  /** 0 standing, rising to 1 as it goes over the edge. */
  falling: number;
  /** Where it stood when it went over the edge. */
  from?: Pair;
}
export interface Moment {
  t: number;
  beat: BeatTime;
  view: View;
  route: { to: number };
  moods: { mood: MoodKey["mood"]; strength: number; x: number; y: number; radius: number }[];
  marks: Mark[];
  flashes: { x: number; y: number; age: number }[];
  snow: number;
  texts: { text: string; kind: Text["kind"]; alpha: number; screen?: Pair; at?: Pair }[];
  arrows: { from: Pair; to: Pair; grow: number }[];
}

export const UNITS_ACROSS = 1280;
/** How long a mark takes to go over the edge, and how far it goes, in seconds and metres. */
export const FALL = { seconds: 1.6, metres: 900 };
/** How long a flash lasts unless it says. */
const FLASH = 1.1;
/** Texts fade in and out over this long. */
const FADE = 0.5;

/** Where each mark of a group stands at `t`, before any falls. */
function groupAt(s: Scene, g: Group, t: number): { x: number; y: number; alpha: number }[] {
  const st = { along: [0, 0] as Pair, across: 0, shift: [0, 0] as Pair, alpha: 0 };
  fold(g.keys, (k) => timeOf(k.at, s.beats), (k) => k.seconds ?? 0, t, (k, u) => {
    if (k.along) st.along = [lerp(st.along[0], k.along[0], u), lerp(st.along[1], k.along[1], u)];
    if (k.across !== undefined) st.across = lerp(st.across, k.across, u);
    if (k.shift) st.shift = [lerp(st.shift[0], k.shift[0], u), lerp(st.shift[1], k.shift[1], u)];
    if (k.alpha !== undefined) st.alpha = lerp(st.alpha, k.alpha, u);
  });
  return Array.from({ length: g.count }, (_, i) => {
    const f = g.count === 1 ? st.along[1] : lerp(st.along[0], st.along[1], i / (g.count - 1));
    const [x, y] = place(s.route, { route: f, across: st.across });
    return { x: x + st.shift[0], y: y + st.shift[1], alpha: st.alpha };
  });
}

export function momentOf(s: Scene, t: number): Moment {
  const f = s.file;
  const at = (w: string) => timeOf(w, s.beats);
  const beat = s.beats.find((b) => t < b.end) ?? s.beats[s.beats.length - 1]!;

  // Camera: the place moves evenly in metres, the width by the same factor each moment.
  const cam = { x: 0, y: 0, w: 1 };
  let first = true;
  fold(f.camera, (k) => at(k.at), (k) => k.seconds ?? 0, t, (k, u) => {
    const [x, y] = place(s.route, k.look);
    if (first) [cam.x, cam.y, cam.w, first] = [x, y, k.width_km, false];
    else [cam.x, cam.y, cam.w] = [lerp(cam.x, x, u), lerp(cam.y, y, u), Math.exp(lerp(Math.log(cam.w), Math.log(k.width_km), u))];
  });
  const view = { x: cam.x, y: cam.y, mpu: (cam.w * 1000) / UNITS_ACROSS };

  const route = { to: 0 };
  fold(f.route.keys, (k) => at(k.at), (k) => k.seconds ?? 0, t, (k, u) => (route.to = lerp(route.to, k.to, u)));

  const moods: Moment["moods"] = [];
  for (const mood of ["night", "danger", "relief"] as const) {
    const m = { strength: 0, x: view.x, y: view.y, radius: 0 };
    fold(f.moods.filter((k) => k.mood === mood), (k) => at(k.at), (k) => k.seconds ?? 0, t, (k, u) => {
      m.strength = lerp(m.strength, k.strength, u);
      if (k.on) [m.x, m.y] = place(s.route, k.on);
      if (k.radius_km !== undefined) m.radius = k.radius_km * 1000;
    });
    if (m.strength > 0.001) moods.push({ mood, ...m });
  }

  const marks: Mark[] = [];
  for (const g of f.groups) {
    const now = groupAt(s, g, t);
    now.forEach((m, i) => {
      const fall = f.falls.find((x) => x.group === g.id && x.mark === i);
      if (!fall || t < at(fall.at)) {
        if (m.alpha > 0.001) marks.push({ group: g.id, kind: g.kind, index: i, x: m.x, y: m.y, alpha: m.alpha, falling: 0 });
        return;
      }
      // Over the edge: from where it stood when it fell, down the lower side of the route, and gone.
      const u = (t - at(fall.at)) / FALL.seconds;
      if (u >= 1) return;
      const then = groupAt(s, g, at(fall.at))[i]!;
      const nearest = nearestAlong(s.route, then.x, then.y);
      const q = along(s.route, nearest);
      const drop = FALL.metres * ease(u);
      marks.push({ group: g.id, kind: g.kind, index: i, x: then.x - q.high[0] * drop, y: then.y - q.high[1] * drop, alpha: then.alpha * (1 - ease((u - 0.5) / 0.5)), falling: u, from: [then.x, then.y] });
    });
  }

  const flashes = f.flashes
    .map((x) => ({ x, age: (t - at(x.at)) / (x.seconds ?? FLASH) }))
    .filter((x) => x.age >= 0 && x.age < 1)
    .map(({ x, age }) => {
      const [px, py] = place(s.route, x.on);
      return { x: px, y: py, age };
    });

  let snow = 0;
  fold(f.snow.keys, (k) => at(k.at), (k) => k.seconds ?? 0, t, (k, u) => (snow = lerp(snow, k.strength, u)));

  const texts: Moment["texts"] = [];
  for (const x of f.texts) {
    const [a, b] = [at(x.from), at(x.to)];
    const alpha = Math.min(ease((t - a) / FADE), ease((b - t) / FADE));
    if (alpha <= 0.001) continue;
    texts.push({ text: x.text, kind: x.kind, alpha, ...(x.screen ? { screen: x.screen } : {}), ...(x.on ? { at: place(s.route, x.on) } : {}) });
  }

  const arrows = f.arrows
    .map((a) => ({ from: place(s.route, a.from), to: place(s.route, a.to), grow: ease((t - at(a.at)) / a.grow) }))
    .filter((a) => a.grow > 0);

  return { t, beat, view, route, moods, marks, flashes, snow, texts, arrows };
}

/** The fraction of the route nearest a point (to the nearest vertex: enough to tell the lower side). */
function nearestAlong(route: RouteFile, x: number, y: number): number {
  let best = 0;
  let dist = Infinity;
  for (const p of route.points) {
    const d = (p[0] - x) ** 2 + (p[1] - y) ** 2;
    if (d < dist) [dist, best] = [d, p[3]];
  }
  return best / route.length;
}

/** The part of the route drawn so far, as points. */
export function routeUpTo(route: RouteFile, to: number): Pair[] {
  if (to <= 0) return [];
  const d = Math.min(1, to) * route.length;
  const out: Pair[] = [];
  for (const p of route.points) {
    if (p[3] > d) break;
    out.push([p[0], p[1]]);
  }
  const end = along(route, to);
  out.push([end.x, end.y]);
  return out;
}
