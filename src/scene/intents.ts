/**
 * Intentions (#299): the agent writes what happens ("Hanno's men cross upstream, come down behind the Gauls and fall
 * on their camp"), and this compiler turns it into the keys and fights the model already draws. It runs inside
 * `resolve()`, so a frame still follows from the scene file and its second alone; nothing it makes is written back to
 * the file, which keeps the intents. Keys written by hand in a group's `keys` override the compiled motion only where
 * they are set: they fold after it (docs/features/scenes/formats.md, Intentions).
 *
 * Pure TypeScript with no browser and no Node APIs, like the model. Only types come from model.ts, so the two files do
 * not load each other.
 */
import type { Ease, Fight, Group, GroupKey, Pair, Pos } from "./model.ts";
import { STEP_IN } from "./pace.ts";

/** What a group does. */
export type Verb = "march" | "cross" | "attack" | "retreat" | "hold" | "camp";
export const VERBS: readonly Verb[] = ["march", "cross", "attack", "retreat", "hold", "camp"];

/** Where a group stands: one place (the marks keep their order round it), a line the marks spread along, or each mark's place. */
export type Spot = Pos | { line: [Pos, Pos] } | { points: Pos[] };

export interface Intent {
  id: string;
  do: Verb;
  group: string;
  /** When it begins: a time of the script ("hanno +10"). */
  from: string;
  /** When it ends: a march, crossing or retreat arrives then; an attack's fight ends then. A hold or camp may leave it out. */
  to?: string;
  /** Where the group stands at `from`, as a cut: where a group first appears, or a jump to a new place. */
  start?: Spot;
  /** March, cross, retreat, attack: the places passed in order; the group arrives at the last one at `to`. */
  via?: Spot[];
  /** Hold or camp: where it stands. */
  at?: Spot;
  /** Attack: the group fought, when the fight begins (at `from` unless said; an attack that marches first must say), who loses (the target unless said) and which of the loser's marks die (all unless said). */
  target?: string;
  contact?: string;
  loser?: string;
  dies?: number[];
  /** Cross: how many times over the water, back and forth (1 unless said); the first time from `via`'s first place to its last. */
  trips?: number;
  /** Cross: how troops go over where no boat or raft of the scene carries them (they swim, they wade a ford). Without it the ground check refuses men on the water beside the boats. */
  how?: string;
  /** Props with a bow (boats, rafts, ships, horses): the way they point on the first leg, degrees from north towards east; the way back is turned round. */
  facing?: number;
  /** Fades to `alpha` (1 unless said) over this many seconds from `from`; 0 is a cut. A group seen for the first time fades in over 0.8 s unless said. */
  fade?: number;
  alpha?: number;
  /** Fades out: seconds from `to` (or from `from` without one), or from its own `at`. A retreat vanishes over its whole length unless said. */
  vanish?: number | { at: string; seconds?: number };
  /** Story days the march took, for the old march check: more than `MARCH.km_a_day` is named. */
  days?: number;
  facts?: string[];
  /** Why the picture shows it, where no fact says so (an attack needs facts or this). */
  assume?: string;
  /** Changed by hand: why the owner has it so. */
  why?: string;
  /** The owner's hand; the agent leaves it. */
  locked?: boolean;
}

/** The old march numbers (travel.rs and the old model's judgeMarch): a land march needing 50 km a day or more could not have happened. */
export const MARCH = { km_a_day: 50 };
/** Seconds a group seen for the first time takes to fade in; seconds a prop takes to turn right round. */
const FIRST_FADE = 0.8;
const TURN = 3;
/** Seconds for a turn, less for a small one; never more than `most`. */
const turnFor = (from: number, to: number, most: number) => round(Math.min(most, TURN * Math.max(0.3, Math.abs(((to - from + 540) % 360) - 180) / 180)));
/** Elements that move on water by themselves: a crossing does not make them afloat, the ground check already wants them wet. */
const WATER_PROPS = new Set(["boat", "ship", "raft"]);
/** Props that have a bow (the model's `facing`). */
const BOWED = new Set(["boat", "ship", "raft", "horse", "elephant"]);

export interface IntentContext {
  time: (when: string) => number;
  place: (p: Pos) => Pair;
}

export interface Compiled {
  /** Every group, with its compiled keys first and its hand keys after them, in time order. */
  groups: Group[];
  /** Fights the attacks make. */
  fights: Fight[];
}

const round = (v: number) => Math.round(v * 1000) / 1000;
const centre = (pts: Pair[]): Pair => [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];
const dist = (a: Pair, b: Pair) => Math.hypot(b[0] - a[0], b[1] - a[1]);
/** Degrees from north towards east, 0 to 360. */
const bearing = (a: Pair, b: Pair) => ((Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI + 360) % 360;
const isLine = (s: Spot): s is { line: [Pos, Pos] } => typeof s === "object" && !Array.isArray(s) && "line" in s;
const isPoints = (s: Spot): s is { points: Pos[] } => typeof s === "object" && !Array.isArray(s) && "points" in s;

/** The marks' places at a spot. One place moves the marks as they stand (their centre on it); a group not yet placed needs a line or points unless it has one mark. */
function marksAt(spot: Spot, count: number, now: Pair[] | null, ctx: IntentContext, where: string): Pair[] {
  if (isPoints(spot)) {
    if (spot.points.length !== count) throw new Error(`${where}: ${spot.points.length} points for ${count} marks`);
    return spot.points.map(ctx.place);
  }
  if (isLine(spot)) {
    const [a, b] = [ctx.place(spot.line[0]), ctx.place(spot.line[1])];
    return Array.from({ length: count }, (_, i) => {
      const f = count === 1 ? 0.5 : i / (count - 1);
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f] as Pair;
    });
  }
  const p = ctx.place(spot);
  if (count === 1) return [p];
  if (!now) throw new Error(`${where}: the group's ${count} marks stand nowhere yet; give a line or points`);
  const c = centre(now);
  return now.map((q) => [q[0] - c[0] + p[0], q[1] - c[1] + p[1]] as Pair);
}

/** A key's place: what the model folds. Rounded to the centimetre so that files and frames do not carry float noise. */
const pts = (p: Pair[]): Pos[] => p.map((q) => [round(q[0]), round(q[1])] as Pair);

/**
 * Turns a scene's intents into keys and fights. Each group's intents run in time order and may not overlap; each
 * begins where the one before it left the group. Errors name the intent.
 */
export function compileIntents(intents: Intent[], groups: Group[], ctx: IntentContext): Compiled {
  const byId = new Map(groups.map((g) => [g.id, g]));
  const ids = new Set<string>();
  for (const x of intents) {
    if (!x.id) throw new Error("an intent needs an id");
    if (ids.has(x.id)) throw new Error(`two intents are called "${x.id}"`);
    ids.add(x.id);
    if (!VERBS.includes(x.do)) throw new Error(`intent ${x.id}: no verb "${x.do}" (${VERBS.join(", ")})`);
    if (!byId.has(x.group)) throw new Error(`intent ${x.id} names no group "${x.group}"`);
  }
  const made = new Map<string, GroupKey[]>();
  const afloat = new Map<string, { from: string; to: string; why: string }[]>();
  const fights: Fight[] = [];
  for (const g of groups) {
    const mine = intents.filter((x) => x.group === g.id).map((x) => ({ x, a: ctx.time(x.from), b: x.to === undefined ? ctx.time(x.from) : ctx.time(x.to) }));
    if (!mine.length) continue;
    mine.sort((p, q) => p.a - q.a);
    for (let i = 1; i < mine.length; i++)
      if (mine[i]!.a < mine[i - 1]!.b) throw new Error(`intent ${mine[i]!.x.id} begins before ${mine[i - 1]!.x.id} of the same group ends`);
    const keys: GroupKey[] = [];
    const st = { pts: null as Pair[] | null, alpha: 0, facing: null as number | null };
    for (const { x, a, b } of mine) {
      const where = `intent ${x.id}`;
      const key = (k: Omit<GroupKey, "intent">) => keys.push({ ...k, intent: x.id });
      if (b < a) throw new Error(`${where}: "to" comes before "from"`);
      const moving = x.do === "march" || x.do === "cross" || x.do === "retreat" || x.do === "attack";
      if (x.do === "camp" && g.element !== "camp") throw new Error(`${where}: a camp is pitched by a camp sign (element camp), not by ${g.element}`);
      if ((x.do === "march" || x.do === "cross" || x.do === "retreat") && (!x.via?.length || x.to === undefined)) throw new Error(`${where}: a ${x.do} names the places it passes (via) and when it arrives (to)`);
      if (x.do === "cross" && x.via!.length < 2) throw new Error(`${where}: a crossing names both banks in via, the one it leaves and the one it reaches`);
      if ((x.do === "hold" || x.do === "camp") && x.via) throw new Error(`${where}: a ${x.do} stands at one place (at), it passes none`);
      if (moving && x.at) throw new Error(`${where}: a ${x.do} passes places (via); "at" is for hold and camp`);
      if (x.do !== "attack" && (x.target || x.contact || x.loser || x.dies)) throw new Error(`${where}: only an attack has a target, contact, loser or dies`);
      if (x.trips !== undefined && (x.do !== "cross" || !Number.isInteger(x.trips) || x.trips < 1)) throw new Error(`${where}: trips is a whole number of crossings, for a cross`);
      if (x.facing !== undefined && !BOWED.has(g.element!)) throw new Error(`${where}: ${g.element} has no bow to face with`);
      if (x.days !== undefined && !(x.days > 0)) throw new Error(`${where}: days is a number above 0`);

      // Where it stands at the start: a cut, unseen until it fades in.
      const first = x.start ?? x.at;
      if (first !== undefined && (x.start !== undefined || !st.pts)) {
        st.pts = marksAt(first, g.count, st.pts, ctx, where);
        key({ at: x.from, points: pts(st.pts), ...(st.alpha === 0 ? { alpha: 0 } : {}) });
      } else if (x.at !== undefined) {
        // A hold somewhere new: the group is moved there at once.
        st.pts = marksAt(x.at, g.count, st.pts, ctx, where);
        key({ at: x.from, points: pts(st.pts) });
      }
      if (!st.pts && !x.via?.length) throw new Error(`${where}: the group stands nowhere yet; say where (start or at)`);
      if (x.facing !== undefined && x.do !== "cross") {
        // One that is in the picture and stays in its place turns; only one that comes or is put elsewhere looks there at once.
        const turns = st.facing !== null && st.facing !== x.facing && st.alpha > 0 && first === undefined;
        if (st.facing !== x.facing) key({ at: x.from, ...(turns ? { seconds: turnFor(st.facing!, x.facing, Math.max(0.5, b > a ? b - a : TURN)) } : {}), facing: x.facing });
        st.facing = x.facing;
      }
      const target = x.alpha ?? 1;
      if (x.fade !== undefined || st.alpha === 0 || x.alpha !== undefined) {
        const seconds = x.fade ?? (st.alpha === 0 ? FIRST_FADE : 0);
        if (target !== st.alpha) key({ at: x.from, ...(seconds ? { seconds } : {}), alpha: target });
        st.alpha = target;
      }

      if (moving) {
        if (x.do === "attack" && x.via?.length && !x.contact) throw new Error(`${where}: an attack that marches (via) says when it meets the foe (contact)`);
        const contact = x.do === "attack" ? ctx.time(x.contact ?? x.from) : b;
        const end = x.do === "attack" ? contact : b;
        const spots = x.via ?? [];
        if (x.do === "cross") {
          // Over the water and back as often as it says, each crossing an equal share of the time; afloat throughout.
          let now = st.pts;
          const banks = spots.map((s) => (now = marksAt(s, g.count, now, ctx, where)));
          if (!st.pts || dist(centre(st.pts), centre(banks[0]!)) > 1) {
            st.pts = banks[0]!;
            key({ at: x.from, points: pts(st.pts) });
          }
          const n = x.trips ?? 1;
          const share = (b - a) / n;
          for (let k = 0; k < n; k++) {
            const t0 = a + share * k;
            const there = k % 2 === 0 ? banks : [...banks].reverse();
            const face = x.facing === undefined ? null : k % 2 === 0 ? x.facing : (x.facing + 180) % 360;
            if (face !== null && face !== st.facing) {
              // A prop seen for the first time already points its way; one that was seen turns.
              const long = st.facing === null ? 0 : turnFor(st.facing, face, 0.6 * share);
              // It already turns while it slows down at the bank.
              key({ at: at(Math.max(0, t0 - long / 2)), ...(long ? { seconds: long } : {}), facing: face });
              st.facing = face;
            }
            legs(there.slice(1).map((p) => ({ points: p })), t0, t0 + share, st, key, g, x.facing === undefined, where);
          }
          if (!WATER_PROPS.has(g.element!)) list(afloat, g.id).push({ from: x.from, to: x.to!, why: `Crossing the water (intent ${x.id}).` });
        } else if (spots.length) {
          legs(spots, a, end, st, key, g, x.facing === undefined, where);
        }
        if (x.do === "attack") {
          if (!x.target) throw new Error(`${where}: an attack names its target group`);
          const foe = byId.get(x.target);
          if (!foe) throw new Error(`${where} names no target group "${x.target}"`);
          if (foe.id === g.id) throw new Error(`${where}: a group does not attack itself`);
          if (x.to === undefined) throw new Error(`${where}: say when the fight ends (to)`);
          if (b <= contact) throw new Error(`${where}: the fight ends (to) before it begins (contact)`);
          if (!x.facts?.length && !x.assume) throw new Error(`${where}: name the facts for the attack, or say in "assume" why it is shown`);
          const loser = x.loser ?? foe.id;
          if (loser !== g.id && loser !== foe.id) throw new Error(`${where}: the loser is "${g.id}" or "${foe.id}"`);
          fights.push({ a: g.id, b: foe.id, from: x.contact ?? x.from, to: x.to, loser, ...(x.dies ? { dies: x.dies } : {}), ...(x.facts ? { facts: x.facts } : {}), ...(x.assume ? { assume: x.assume } : {}), intent: x.id });
        }
      }

      // Gone: a retreat thins away over its whole length unless it says otherwise.
      const gone = x.vanish ?? (x.do === "retreat" ? { at: x.from, seconds: b - a } : undefined);
      if (gone !== undefined) {
        const when = typeof gone === "number" ? (x.to ?? x.from) : gone.at;
        const seconds = typeof gone === "number" ? gone : (gone.seconds ?? FIRST_FADE);
        key({ at: when, ...(seconds ? { seconds: round(seconds) } : {}), alpha: 0 });
        st.alpha = 0;
      }
    }
    made.set(g.id, keys);
  }

  // A time in seconds as the model reads it: a plain number.
  function at(t: number): string {
    return String(round(t));
  }
  /** Moves the group through the spots from t0 to t1 at one speed: the first leg starts gently, the last stops gently. */
  function legs(spots: Spot[], t0: number, t1: number, st: { pts: Pair[] | null; facing: number | null }, key: (k: Omit<GroupKey, "intent">) => void, g: Group, face: boolean, where: string): void {
    const stops: Pair[][] = [];
    let now = st.pts;
    for (const s of spots) {
      now = marksAt(s, g.count, now, ctx, where);
      stops.push(now);
    }
    if (!st.pts) {
      // A march that begins where nothing stood: it appears at its first place.
      st.pts = stops.shift()!;
      key({ at: at(t0), points: pts(st.pts) });
      if (!stops.length) return;
    }
    // An army of men walks at one pace: it is in step after a short stretch and keeps on until shortly before its halt.
    if (g.men && stops.length) {
      const ways = stops.map((p, i) => dist(centre(i === 0 ? st.pts! : stops[i - 1]!), centre(p)));
      const short = STEP_IN * ways.reduce((q, m) => q + m, 0);
      const between = (p: Pair[], q: Pair[], u: number) => p.map((v, i): Pair => [v[0] + (q[i]![0] - v[0]) * u, v[1] + (q[i]![1] - v[1]) * u]);
      const last = stops.length - 1;
      const [first, end] = [ways[0]!, ways[last]!];
      if (end > 2 * short) stops.splice(last, 0, between(last ? stops[last - 1]! : st.pts!, stops[last]!, 1 - short / end));
      if (first > 2 * short) stops.unshift(between(st.pts!, last ? stops[0]! : stops.at(-1)!, short / first));
    }
    const d = stops.map((p, i) => dist(centre(i === 0 ? st.pts! : stops[i - 1]!), centre(p)));
    // With "in" and "out" at the ends, the first and last legs need twice the time per metre to keep one speed where they meet the rest.
    const n = stops.length;
    const weight = d.map((m, i) => (n === 1 ? m : i === 0 || i === n - 1 ? 2 * m : m));
    const total = weight.reduce((s, w) => s + w, 0);
    let t = t0;
    stops.forEach((p, i) => {
      const len = total > 0 ? ((t1 - t0) * weight[i]!) / total : (t1 - t0) / n;
      const ease: Ease | undefined = n === 1 ? undefined : i === 0 ? "in" : i === n - 1 ? "out" : "linear";
      const from = centre(i === 0 ? st.pts! : stops[i - 1]!);
      if (face && BOWED.has(g.element!) && d[i]! > 1) {
        const f = round(bearing(from, centre(p)));
        if (f !== st.facing) {
          key({ at: at(t), ...(st.facing === null ? {} : { seconds: turnFor(st.facing, f, len / 4) }), facing: f });
          st.facing = f;
        }
      }
      key({ at: at(t), seconds: round(len), points: pts(p), ...(ease ? { ease } : {}) });
      t += len;
    });
    st.pts = stops[n - 1]!;
  }

  const out = groups.map((g) => {
    const compiled = made.get(g.id);
    if (!compiled) return g;
    const extra = afloat.get(g.id) ?? [];
    // Compiled keys first, hand keys after them at the same time: a hand key wins where it is set.
    const all = [...compiled.map((k, i) => ({ k, t: ctx.time(k.at), o: i })), ...g.keys.map((k, i) => ({ k, t: ctx.time(k.at), o: compiled.length + i }))];
    all.sort((p, q) => p.t - q.t || p.o - q.o);
    return { ...g, keys: all.map((x) => x.k), ...(extra.length || g.afloat ? { afloat: [...(g.afloat ?? []), ...extra] } : {}) };
  });
  return { groups: out, fights };
}

function list<V>(m: Map<string, V[]>, k: string): V[] {
  if (!m.has(k)) m.set(k, []);
  return m.get(k)!;
}

/**
 * What the old march check would say: a march or retreat that names its story days and needs `MARCH.km_a_day` or more
 * on land. Distances are the stage metres between its places, the shortest it could be.
 */
export function marchProblems(intents: Intent[], groups: Group[], ctx: IntentContext): string[] {
  const out: string[] = [];
  const last = new Map<string, Pair[]>();
  const sorted = [...intents].sort((p, q) => ctx.time(p.from) - ctx.time(q.from));
  for (const x of sorted) {
    const g = groups.find((q) => q.id === x.group);
    if (!g) continue;
    let now = x.start ? marksAt(x.start, g.count, last.get(g.id) ?? null, ctx, x.id) : (last.get(g.id) ?? null);
    let km = 0;
    for (const s of x.via ?? (x.at ? [x.at] : [])) {
      const next = marksAt(s, g.count, now, ctx, x.id);
      if (now) km += dist(centre(now), centre(next)) / 1000;
      now = next;
    }
    if (now) last.set(g.id, now);
    if (x.days && (x.do === "march" || x.do === "retreat" || x.do === "attack") && km / x.days >= MARCH.km_a_day)
      out.push(`intent ${x.id}: ${km.toFixed(0)} km in ${x.days} days is ${(km / x.days).toFixed(0)} km a day; no army marches ${MARCH.km_a_day} km a day`);
  }
  return out;
}

/** What drives a group's place at `t`, for the editor's inspector (#257): the intent whose key moved it last, or a hand key. */
export function drivenBy(keys: GroupKey[], t: number, time: (when: string) => number): { by: "intent"; intent: string; at: string } | { by: "key"; at: string; locked: boolean } | null {
  let found: GroupKey | null = null;
  for (const k of keys) {
    if (time(k.at) > t) break;
    if (k.points || k.line || k.along || k.shift || k.across !== undefined) found = k;
  }
  if (!found) return null;
  return found.intent ? { by: "intent", intent: found.intent, at: found.at } : { by: "key", at: found.at, locked: found.locked === true };
}
