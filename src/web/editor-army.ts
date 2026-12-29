/**
 * Handles on an army of the campaign map, over the picture, and its panel (#246). The commander and his men are one
 * thing: pull them to move the halt they stand in, pull the numbered places of their way, the small dots for a bend, the
 * yellow arrow to send them off from this second on. One pull is one step to undo.
 */
import { armyAt, armyOf, arrival, type Body, bodyOf, type Halt, haltAfter, haltBefore, helped, lengthOf, newHelp, portrait, tooFast, type Way, waysOf } from "../scene/army-hand.ts";
import { NORMAL, outline } from "../scene/host.ts";
import type { Footing } from "../scene/block-ground.ts";
import { menAt } from "../scene/counts.ts";
import type { Deed } from "../scene/deeds.ts";
import { type Moment, momentOf, type Pair, type Scene } from "../scene/model.ts";
import { bendOps, canDrop, dropOps, haltOps, orderOps, ordersOf, placeOps, riverOps, sendOps, showOps, showsOf, straightOps, type Turn, whenOps } from "../studio/army-ops.ts";
import { countOf, ORDER, SHOW } from "../studio/names.ts";
import type { Op } from "../studio/ops.ts";
import { button, el } from "./dom.ts";
import { type GripHooks, headingOf, mountGrips, towards } from "./editor-grips.ts";

export interface ArmyHooks extends GripHooks {
  name: string;
  time(): number;
  /** The group chosen, if it is an army. */
  picked(): string | null;
  idle(): boolean;
  on(): Footing;
  act(ops: Op[], note: string): Promise<unknown>;
  /** What backs a thing, asked before the first change to it: more operations, or null when the owner cancels. */
  backed(target: string, label: string): Promise<Op[] | null>;
  /** Asks for a reason in one line; null when the owner cancels. */
  why(question: string): Promise<string | null>;
  clock(s: number): string;
  /** The scene as it would be with these operations; nothing is written. */
  trial(ops: Op[]): Promise<Scene>;
  /** Shows the panel and the timeline as they are, after a choice that was not taken. */
  redraw(): void;
  /** Tells what the studio did beside what was asked. */
  tell(what: string | null): void;
}
const km = (m: number) => `${Math.round(m / 1000).toLocaleString("de-DE")} km`;
const plus = (p: Pair, by: Pair): Pair => [p[0] + by[0], p[1] + by[1]];

export function mountArmies(wrap: HTMLElement, hooks: ArmyHooks) {
  /** What a pull shows, on the stage; it stays until the scene has been worked out anew. */
  let preview: { by: Pair; body: Body | null; ways: Pair[][] } | null = null;
  const { pull: follow, wet, grip, line, polygons, wipe, pulling } = mountGrips(wrap, "army", hooks, () => paint());
  const pull = (e: PointerEvent, on: (to: Pair) => string, drop: (to: Pair) => Promise<void>) => follow(e, on, drop, () => (preview = null));
  const wide = () => 1280 * hooks.mpu();
  /** Metres a unit in the film's own picture at a second: how fast an army looks, whatever the free view shows. */
  const film = (t: number) => momentOf(hooks.scene(), t).view.mpu;

  // Every man is worked out once a second of the scene, however often the pointer asks.
  let known: { scene: object; key: string; of: Map<string, Body | null> } | null = null;
  const body = (id: string, t = hooks.time(), m?: Moment): Body | null => {
    const [scene, key] = [hooks.scene(), `${t}/${hooks.mpu()}`];
    if (known?.scene !== scene || known.key !== key) known = { scene, key, of: new Map() };
    if (!known.of.has(id)) known.of.set(id, bodyOf(scene, id, t, wide(), hooks.on(), m));
    return known.of.get(id)!;
  };

  /** Places on a way close enough to find a bay of the sea, without the one it sets off from. */
  const along = (points: Pair[]): Pair[] => {
    const step = wide() / 250;
    return points.slice(1).flatMap((q, i) => {
      const p = points[i]!;
      const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step));
      return Array.from({ length: n }, (_, k): Pair => [p[0] + ((q[0] - p[0]) * (k + 1)) / n, p[1] + ((q[1] - p[1]) * (k + 1)) / n]);
    });
  };
  /** Can the army halt at the end of these ways, and go them dry? The rivers they pass are written down, not refused. */
  const passable = async (id: string, ways: { points: Pair[]; from: number; to: number }[], halts: Pair[]): Promise<Op[] | null> => {
    if (halts.length && (await wet(halts, "Dort stünde das Heer im Wasser, deshalb ist nichts geändert."))) return null;
    if (await wet(ways.flatMap((w) => along(w.points)), "Der Weg führt übers Meer. Ohne Schiffe geht das nicht, deshalb ist nichts geändert.", true)) return null;
    const out: Op[] = [];
    for (const w of ways) if (await wet(along(w.points), null)) out.push(...riverOps(hooks.scene(), hooks.name, id, w.from, w.to));
    return out;
  };
  /**
   * Tries a change before anything is asked or written: has the army room wherever it then stands, by the rule every
   * picture follows (placing.ts)? Null where it has none and nothing may change; else what the studio does to give it room.
   */
  const fits = async (id: string, ops: Op[]): Promise<string | null> => {
    hooks.say(null);
    hooks.tell(null);
    let then: Scene;
    try {
      then = await hooks.trial(ops);
    } catch {
      return ""; // What does not hold at all is refused, and said, by the studio itself.
    }
    const more = newHelp(helped(hooks.scene(), id, hooks.on()), helped(then, id, hooks.on()));
    const none = more.find((q) => q.what === "none");
    if (none) {
      hooks.say(`Um ${hooks.clock(none.t)} hätte das Heer dort keinen Platz, auch nicht im Umkreis eines Lagers: Wasser, Gebirge, eine Stadt oder ein anderes Heer ist im Weg. Deshalb ist nichts geändert.`);
      return null;
    }
    const said = more.map((q) => `Ab ${hooks.clock(q.t)} ${q.what === "moved" ? `lagern die Männer rund ${Math.max(1, Math.round(q.km))} km neben dem Ort` : q.what === "closer" ? "stehen die Männer enger" : `steht ein Mann für ${q.per.toLocaleString("de-DE")} Soldaten`}, weil dort nicht für alle Platz ist.`);
    const room = [...new Set(said)].join(" ");
    // Told before the question what backs it: it may change the answer.
    if (room) hooks.tell(room);
    return room;
  };
  const act = async (ops: Op[], note: string, room: string) => {
    await hooks.act(ops, note);
    if (room) hooks.tell(room);
  };
  const change = async (id: string, target: string, label: string, ops: Op[], note: string) => {
    if (!ops.length) return;
    const room = await fits(id, ops);
    if (room === null) return;
    const backed = await hooks.backed(target, label);
    if (backed) await act([...ops, ...backed], note, room);
    else hooks.tell(null);
  };
  const near = (w: Way) => `Der Marsch von ${hooks.clock(w.from)} bis ${hooks.clock(w.to)}`;
  const long = (points: Pair[], w: Way) => `${km(lengthOf(points))} in ${Math.round(w.to - w.from)} s${tooFast(points, w.to - w.from, film((w.from + w.to) / 2)) ? " · zu schnell, gib ihm rechts mehr Zeit" : ""}`;

  /** The ways that end or begin in a halt, as they are when it lies elsewhere. */
  const round = (id: string, h: Halt, at: Pair) => {
    const s = hooks.scene();
    return waysOf(s, id).flatMap((w) => (haltAfter(s, id, w) === h ? [{ ...w, points: [...w.points.slice(0, -1), at] }] : haltBefore(s, id, w) === h ? [{ ...w, points: [at, ...w.points.slice(1)] }] : []));
  };
  const moveHalt = (e: PointerEvent, id: string, h: Halt, start: Pair, seen: Body | null) =>
    pull(e, (to) => {
      const by: Pair = [to[0] - start[0], to[1] - start[1]];
      preview = { by, body: seen, ways: round(id, h, plus(h.at, by)).map((w) => w.points) };
      return `${km(Math.hypot(...by))} nach ${towards(headingOf(start, to))}`;
    }, async (to) => {
      const by: Pair = [to[0] - start[0], to[1] - start[1]];
      const more = await passable(id, round(id, h, plus(h.at, by)), [plus(h.at, by)]);
      if (more) await change(id, `groups/${id}`, "Das Heer", [...haltOps(hooks.name, h, by), ...more], "Heer verschoben");
    });

  /** Begins to pull the army to another place; false when the hand cannot move it now. */
  const grab = (e: PointerEvent): boolean => {
    const id = hooks.picked();
    const now = id && armyAt(hooks.scene(), id, hooks.time());
    if (!id || !now || !now.halt) return false;
    const r = wrap.getBoundingClientRect();
    moveHalt(e, id, now.halt, hooks.ground([e.clientX - r.left, e.clientY - r.top]), body(id));
    return true;
  };

  /** Pulls one place of a way; `add` puts a new one before it. */
  const pullPlace = (e: PointerEvent, id: string, w: Way, i: number, add: boolean) => {
    const s = hooks.scene();
    const way = (to: Pair): Pair[] => [...w.points.slice(0, i), to, ...w.points.slice(add ? i : i + 1)];
    pull(e, (to) => {
      preview = { by: [0, 0], body: null, ways: [way(to)] };
      return long(way(to), w);
    }, async (to) => {
      const last = !add && i === w.points.length - 1;
      const halt = last ? haltAfter(s, id, w) : undefined;
      const more = await passable(id, halt ? round(id, halt, to) : [{ ...w, points: way(to) }], last ? [to] : []);
      if (!more) return;
      if (add && w.target.startsWith("groups/")) {
        const room = await fits(id, [...bendOps(s, hooks.name, w, i, to, "?"), ...more]);
        if (room === null) return;
        const why = await hooks.why("Bisher ging das Heer geradeaus. Sag in einem Satz, warum es diesen Weg nimmt, oder nenne den Fakt.");
        if (why !== null) await act([...bendOps(s, hooks.name, w, i, to, why), ...more], "Bogen im Marsch", room);
        else hooks.tell(null);
        return;
      }
      await change(id, w.target.startsWith("groups/") ? `groups/${id}` : w.target, near(w), [...(add ? bendOps(s, hooks.name, w, i, to, "") : placeOps(s, hooks.name, id, w, i, to)), ...more], "Marsch geändert");
    });
  };

  const paint = () => {
    if (preview) {
      wipe(pulling());
      const { by, body: b, ways } = preview;
      for (const w of ways) line(w);
      const r = 0.0028 * wide();
      const dot = ([x, y]: Pair): Pair[] => [[x - r, y], [x, y + r], [x + r, y], [x, y - r]];
      if (b) polygons(b.men.map((p) => dot(plus(p, by))));
      const l = b?.leader;
      if (l) {
        const { x, y } = outline([], l)!;
        polygons([([[x[0], y[0]], [x[0], y[1]], [x[1], y[1]], [x[1], y[0]]] as Pair[]).map((q) => plus(q, by))]);
      }
      return;
    }
    wipe();
    const id = hooks.picked();
    if (!id || !hooks.idle()) return;
    const [s, t] = [hooks.scene(), hooks.time()];
    const now = armyAt(s, id, t);
    // Before it is there its first way can be looked at, but nobody stands there to be moved.
    const w = now ? now.shown : (waysOf(s, id).find((q) => q.from >= t) ?? null);
    if (w) {
      line(w.points, w.from > t + 0.05 ? "later" : "");
      w.points.forEach((p, i) => {
        if (!i) return;
        const last = i === w.points.length - 1;
        const b = grip(last ? "end" : "", String(i), last ? `Ziel des Marsches, an um ${hooks.clock(w.to)}. Ziehen verschiebt es` : "Ziehen verschiebt den Ort, Doppelklick nimmt ihn weg", p, (e) => pullPlace(e, id, w, i, false));
        if (!last) b.addEventListener("dblclick", () => void change(id, w.target, near(w), straightOps(s, hooks.name, w, i), "Ort aus dem Marsch genommen"));
        const q = w.points[i - 1]!;
        const [a, z] = [hooks.px(q), hooks.px(p)];
        if (Math.hypot(a[0] - z[0], a[1] - z[1]) > 44) grip("more", "", "Ziehen macht hier einen Bogen", [(q[0] + p[0]) / 2, (q[1] + p[1]) / 2], (e) => pullPlace(e, id, w, i, true));
      });
    }
    const h = now?.halt;
    // A way already begins here: its own places are pulled.
    if (!h || waysOf(s, id).some((q) => Math.abs(q.from - t) < 0.3) || arrival(s, id, t, [h.at, plus(h.at, [film(t) * 40, 0])], film(t)) === null) return;
    const l = body(id)?.leader;
    const tip: Pair = l ? [l.x + 0.55 * l.side + 0.02 * wide(), l.y + 0.35 * l.side] : plus(h.at, [0.05 * wide(), 0]);
    grip("go", "➤", `Ziehen schickt das Heer auf den Marsch, ab ${hooks.clock(t)}`, tip, (e) =>
      pull(e, (to) => {
        preview = { by: [0, 0], body: null, ways: [[h.at, to]] };
        const end = arrival(s, id, t, [h.at, to], film(t));
        return end === null ? `${km(lengthOf([h.at, to]))} · zu weit: So schnell kommt es dort nicht an` : `${km(lengthOf([h.at, to]))} · kommt ${hooks.clock(end)} an`;
      }, async (to) => {
        const end = arrival(s, id, t, [h.at, to], film(t));
        if (end === null) return hooks.say("So weit kommt das Heer nicht, bevor es wieder aufbricht oder die Szene endet. Es ist nichts geändert.");
        const more = await passable(id, [{ points: [h.at, to], from: t, to: end }], [to]);
        if (!more) return;
        const room = await fits(id, [...sendOps(s, hooks.name, id, h, t, end, to, "?"), ...more]);
        if (room === null) return;
        const why = await hooks.why(`Ein neuer Marsch von ${hooks.clock(t)} bis ${hooks.clock(end)}. Sag in einem Satz, warum das Heer dorthin geht, oder nenne den Fakt.`);
        if (why !== null) await act([...sendOps(s, hooks.name, id, h, t, end, to, why), ...more], "Heer auf den Marsch geschickt", room);
        else hooks.tell(null);
      }));
  };

  // ---- The panel -------------------------------------------------------------------------------------------------------
  const onlyWithRoom = async (id: string, ops: Op[], note: string) => {
    const room = await fits(id, ops);
    if (room !== null) await act(ops, note, room);
    else hooks.redraw();
  };
  const retime = (id: string, w: Way, from: number, to: number) => {
    const ops = whenOps(hooks.scene(), hooks.name, id, w, from, to);
    if (!ops.length) return hooks.say("Davor oder danach steht schon etwas anderes, deshalb bleibt die Zeit, wie sie ist.");
    void onlyWithRoom(id, ops, `Marsch von ${hooks.clock(from)} bis ${hooks.clock(to)}`);
  };
  const timeRow = (id: string, w: Way, which: "from" | "to") => {
    const set = (to: number) => retime(id, w, which === "from" ? to : w.from, which === "to" ? to : w.to);
    const b = (text: string, title: string, to: () => number) => button(text, () => set(to()), { class: "mini", title });
    return el("span", {}, `${hooks.clock(w[which])} `, b("−0,5", "eine halbe Sekunde früher", () => w[which] - 0.5), b("+0,5", "eine halbe Sekunde später", () => w[which] + 0.5), b("jetzt", "auf die Sekunde des Schiebers", () => hooks.time()));
  };
  /** A choice that holds from this second on, and below it when it changes. */
  const choice = <T extends string>(id: string, names: Record<T, string>, all: Turn<T>[], first: T, title: string, ops: (v: T) => Op[]) => {
    const t = hooks.time();
    const now = all.findLast((x) => x.second <= t + 0.05)?.value ?? first;
    const pick = el("select", { title, "aria-label": title }, ...(Object.entries(names) as [T, string][]).map(([k, v]) => el("option", { value: k, ...(k === now ? { selected: "" } : {}) }, v)));
    pick.addEventListener("change", () => void onlyWithRoom(id, ops(pick.value as T), `${names[pick.value as T]} ab ${hooks.clock(t)}`));
    const list = all.map((x) => el("div", { class: "dim" }, `ab ${hooks.clock(x.second)} ${names[x.value]} `, button("×", () => void hooks.act([{ op: "remove", scene: hooks.name, target: x.target }], "Wechsel gelöscht"), { class: "mini", title: "Diesen Wechsel löschen" })));
    return el("div", {}, pick, ` ab ${hooks.clock(t)}`, ...list);
  };
  const panel = (id: string): { rows: [string, string | Node][]; actions: HTMLElement[]; words: string } => {
    const [s, t] = [hooks.scene(), hooks.time()];
    const now = armyAt(s, id, t);
    const g = armyOf(s, id)!;
    const rows: [string, string | Node][] = [];
    const actions: HTMLElement[] = [];
    rows.push(["Tut jetzt", !now ? "ist nicht da" : now.way ? `marschiert, ${km(lengthOf(now.way.points))}` : now.halt ? `hält seit ${hooks.clock(now.halt.from)}` : "steht, wo ein Schlüssel es hinstellt"]);
    const w = now?.shown;
    if (w) {
      const when = w.to <= t ? " (vorbei)" : w.from > t ? " (kommt noch)" : "";
      rows.push([`Bricht auf${when}`, timeRow(id, w, "from")], ["Kommt an", timeRow(id, w, "to")]);
      if (tooFast(w.points, w.to - w.from, film((w.from + w.to) / 2))) rows.push(["⚠ Tempo", "Bei diesem Bildausschnitt zu schnell für das Auge. Gib dem Marsch mehr Zeit"]);
      const raw = s.file.intents.find((x) => `intents/${x.id}` === w.target);
      if (raw) rows.push(["Marsch belegt", raw.facts?.length ? raw.facts.join(", ") : (raw.why ?? raw.assume ?? "durch nichts")]);
      if (canDrop(s, id, w)) actions.push(button("Diesen Marsch löschen", () => void hooks.act(dropOps(s, hooks.name, id, w), "Marsch gelöscht"), { title: "Das Heer bleibt, wo es war, und bricht von dort zum nächsten auf" }));
    }
    const men = menAt(s, id, t).k;
    rows.push(["Männer", el("span", { title: "Eine Zahl ändert nur ein Fakt" }, `${countOf(men)}${men.facts?.length ? `. Belegt durch: ${men.facts.join(", ")}` : ". Angenommen"}`)]);
    rows.push(["Ordnung", choice(id, ORDER, ordersOf(s, id), NORMAL, "Wie es geht und lagert", (v) => orderOps(s, hooks.name, id, t, v))]);
    if (g.leader) rows.push(["Feldherr", choice(id, SHOW, showsOf(s, id), "large", "Wie groß er bei seinem Heer steht", (v) => showOps(s, hooks.name, id, t, v))]);
    const words = !now
      ? "Jetzt ist das Heer nicht im Bild."
      : now.way
        ? "Das Heer ist unterwegs: Zieh die Orte seines Marsches. Die kleinen Punkte dazwischen machen einen Bogen, ein Doppelklick nimmt einen Ort weg."
        : now.halt
          ? "Zieh den Feldherrn oder seine Männer an eine andere Stelle: Der Marsch hierher und der Marsch von hier gehen mit. Der gelbe Pfeil schickt das Heer ab jetzt auf einen neuen Marsch."
          : "Hier lässt es sich nicht ziehen.";
    return { rows, actions, words };
  };
  return {
    draw: () => {
      if (!pulling()) paint();
    },
    grab,
    pulling,
    panel,
    body,
    /** Can it be moved where it stands now? */
    free: () => !!hooks.picked() && !!armyAt(hooks.scene(), hooks.picked()!, hooks.time())?.halt,
    /** Where a click means the army: its commander, and every man (`others` stand elsewhere). */
    points: (id: string, m: Moment) => {
      const b = body(id, m.t, m);
      return b ? { near: [...b.men, ...(b.leader ? portrait(b.leader) : [])], others: b.others } : { near: [], others: [] };
    },
    /** A bar of the timeline was pulled by so many seconds: the whole march, or one of its ends. */
    pulled: (id: string, d: Deed, part: "move" | "start" | "end", by: number) => {
      const w = waysOf(hooks.scene(), id).find((x) => x.from === d.from && x.to === d.to);
      if (w) retime(id, w, part === "end" ? w.from : w.from + by, part === "start" ? w.to : w.to + by);
    },
  };
}
