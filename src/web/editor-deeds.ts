/**
 * What the panel offers for a unit of a fight (#457): how wide it stands and what kind of troops it is, what it does at
 * this second with its times, how a march takes its bends, and what it can do from now on. Every choice is one step to undo.
 */
import type { BattleStep } from "../scene/battle.ts";
import { battleDeeds, type Deed } from "../scene/deeds.ts";
import type { End } from "../scene/encounter.ts";
import { breaksAt, meetingsOf } from "../scene/foe-hand.ts";
import type { Bends } from "../scene/lead.ts";
import { type Scene, timeOf } from "../scene/model.ts";
import { type March, marchOf, passes, pieceOfUnit, type Ref, type Source, sourceOf, standing, unitOf } from "../scene/unit-hand.ts";
import { kindOfPiece } from "../scene/pieces.ts";
import { BEND, DEED, PIECE } from "../studio/names.ts";
import type { Op } from "../studio/ops.ts";
import { aloneOps, endOps, giveOps, removeOps, shiftOps, splitWay, timeOps, unitField, versionOps } from "../studio/unit-ops.ts";
import { button, el } from "./dom.ts";
import { FROM, unitAt } from "./editor-units.ts";

export interface DeedHooks {
  name: string;
  scene(): Scene;
  time(): number;
  act(ops: Op[], note: string): Promise<unknown>;
  /** Asks for a reason in one line; null when the owner cancels. */
  why(question: string): Promise<string | null>;
  seek(second: number): void;
  clock(s: number): string;
  nameOf(target: string): string;
  /** Shows other versions of a fight side by side. */
  versions(battle: number): void;
}
/** What of a bar can be pulled. */
export interface Hold {
  move: boolean;
  start: boolean;
  end: boolean;
}

/** "Fußvolk der Volker, 1. und 2. von 3" as one name, whatever the order. */
export function together(names: string[]): string {
  const lines = new Map<string, { of: string; places: number[] }>();
  for (const name of names) {
    const [, line, place, of] = /^(.*), (\d+)\. von (\d+)$/.exec(name) ?? [];
    if (line) lines.set(line, { of: of!, places: [...(lines.get(line)?.places ?? []), Number(place)].sort((p, q) => p - q) });
    else lines.set(name, { of: "", places: [] });
  }
  return [...lines].map(([line, { of, places }]) => (!of ? line : places.length === Number(of) ? `${line}, alle ${of}` : `${line}, ${places.map((p) => `${p}.`).join(" und ")} von ${of}`)).join("; ");
}

export function mountDeeds(hooks: DeedHooks) {
  const at = (target: string) => {
    const u = unitAt(target)!;
    return { ...u, b: hooks.scene().file.battles[u.battle]! };
  };
  const from = (target: string, d: Deed): Source => sourceOf(hooks.scene(), at(target).battle, at(target).id, d);
  const things = (n: number) => (n > 1 ? ` (${n} Einheiten zusammen)` : "");
  /** Who gives way or breaks is an event: set by hand it needs a fact or a reason. Null when the owner cancels. */
  const reasoned = async (target: string, thing: string | null, ops: Op[], what: string): Promise<Op[] | null> => {
    const [, battle, list, i] = (thing ?? "").split("/") as [string, string, "steps" | "ends" | "meet" | undefined, string | undefined];
    // From which side they came may be what a source says.
    if (list === "meet" && ops.some((o) => o.op === "set" && o.field === "from") && !hooks.scene().file.battles[Number(battle)]!.meet![Number(i)]!.why) {
      const why = await hooks.why("Von welcher Seite jemand angreift, kann eine Quelle sagen. Sag in einem Satz, warum es so ist, oder nenne den Fakt.");
      return why === null ? null : [{ op: "set", scene: hooks.name, target: thing!, field: "why", value: why }, ...ops];
    }
    const x = list === "steps" || list === "ends" ? (at(target).b[list]?.[Number(i)] as (BattleStep | End) | undefined) : undefined;
    if (!x || x.why || !("how" in x || x.do === "give" || x.do === "flee")) return ops;
    const why = await hooks.why(`${what}. Wann jemand weicht oder flieht, ist ein Ereignis. Sag in einem Satz, warum es so ist, oder nenne den Fakt.`);
    return why === null ? null : [{ op: "set", scene: hooks.name, target: thing!, field: "why", value: why }, ...ops];
  };
  const change = async (target: string, thing: string | null, ops: Op[], note: string) => {
    const all = await reasoned(target, thing, ops, note);
    if (all?.length) await hooks.act(all, note);
  };

  const who = (target: string, units: string[]) => together((units.length ? units : [at(target).id]).map((u) => hooks.nameOf(`battles/${at(target).battle}/units/${u}`)));
  const holdOf = (target: string, d: Deed): Hold => {
    const s = from(target, d);
    const thing = s.list === "steps" || s.list === "ends" || (s.list === "meet" && !!s.start);
    return { move: thing, start: !!s.start, end: !!s.end || (thing && d.do === "march") };
  };
  /** A bar was pulled by so many seconds: the whole of it, or one of its ends. */
  const pulled = (target: string, d: Deed, part: keyof Hold, by: number): Promise<unknown> => {
    const [s, scene] = [from(target, d), hooks.scene()];
    const ref = part === "start" ? s.start : part === "end" ? s.end : null;
    // Who else does it goes along, and is named.
    const said = `${who(target, s.units)}: ${DEED[d.do]} ${part === "end" ? `bis ${hooks.clock(d.to + by)}` : `ab ${hooks.clock(d.from + by)}`}`;
    if (ref && !(part === "start" && s.list === "steps" && s.end === null)) return change(target, ref.target, timeOps(scene, hooks.name, ref, ref.second + by), said);
    // The pace is fixed: who is to arrive later sets off later.
    return change(target, s.target, shiftOps(hooks.name, s, by), said);
  };

  const pick = <T extends string>(now: T, names: Record<T, string>, title: string, then: (v: T) => void) => {
    const p = el("select", { title, "aria-label": title }, ...(Object.entries(names) as [T, string][]).map(([k, v]) => el("option", { value: k, ...(k === now ? { selected: "" } : {}) }, v)));
    p.addEventListener("change", () => then(p.value as T));
    return p;
  };
  const timeRow = (target: string, ref: Ref, what: string, units: string[]) => {
    const set = (to: number) => change(target, ref.target, timeOps(hooks.scene(), hooks.name, ref, to), `${who(target, units)}: ${what} ${hooks.clock(to)}`);
    const b = (text: string, title: string, to: () => number) => button(text, () => void set(to()), { class: "mini", title });
    return el("span", {}, `${hooks.clock(ref.second)} `, b("−0,5", "eine halbe Sekunde früher", () => ref.second - 0.5), b("+0,5", "eine halbe Sekunde später", () => ref.second + 0.5), b("jetzt", "auf die Sekunde des Schiebers", () => hooks.time()));
  };

  const marchRows = (battle: number, step: number, w: March): [string, Node][] => {
    const scene = hooks.scene();
    const q = scene.file.battles[battle]!.steps[step] as BattleStep & { do: "march" };
    const target = `battles/${battle}/steps/${step}`;
    const now: Bends = q.bends ?? "wheel";
    const set = (field: string, value: unknown, note: string) => void hooks.act([{ op: "set", scene: hooks.name, target, field, value }], note);
    const rows: [string, Node][] = [];
    if (scene.file.battles[battle]!.version !== undefined && !q.column) {
      rows.push(["Kurven", pick(now, BEND, "Wie sie eine Kurve nehmen, auf dem ganzen Weg", (v) => set("bends", v === "wheel" ? null : v, `Kurven: ${BEND[v]}`))]);
      // From one of the places on in another way: the march becomes two.
      w.points.slice(1, -1).forEach((p, i) =>
        rows.push([`ab Punkt ${i + 1}`, pick(now, { ...BEND, [now]: "genauso weiter" }, `Wie sie ab Punkt ${i + 1} weitergehen`, (v) => v !== now && void hooks.act(splitWay(scene, hooks.name, battle, w, i + 1, passes(scene, battle, w, p), v), `Ab Punkt ${i + 1}: ${BEND[v]}`))]),
      );
    }
    rows.push(["Tempo", pick(q.pace ?? "walk", { walk: "im Schritt", charge: "im Sturm" }, "Wie schnell sie gehen", (v) => set("pace", v === "walk" ? null : v, "Neues Tempo"))]);
    return rows;
  };

  /** Which version of the fight plays, another one, and three beside each other. */
  const versionRow = (battle: number): [string, Node][] => {
    const now = hooks.scene().file.battles[battle]!.version;
    if (now === undefined) return [];
    const other = button("Andere", () => void hooks.act(versionOps(hooks.name, battle, now + 1), `Fassung ${now + 1}`), { class: "mini", title: "Dasselbe Ereignis, anders gespielt: wo die Reihe sich biegt, wo Blöcke fallen, wohin sie fliehen. Wer gewinnt und wann, bleibt" });
    return [["Fassung", el("span", {}, `${now} `, other, button("Drei vergleichen", () => hooks.versions(battle), { class: "mini", title: "Drei Fassungen nebeneinander, zur selben Sekunde" }))]];
  };
  /** Who takes part in the fight a unit is in, from which side, and how it ends for them. */
  const meetingRows = (battle: number, id: string, d: Deed): [string, string | Node][] => {
    const [scene, name] = [hooks.scene(), (u: string) => hooks.nameOf(`battles/${battle}/units/${u}`)];
    const b = scene.file.battles[battle]!;
    const list = (ids: string[]) => together(ids.map(name));
    const rows: [string, string | Node][] = meetingsOf(b, id).filter(({ m }) => timeOf(m.contact, scene.beats) < d.to + 0.5).flatMap(({ m, i }): [string, string | Node][] => {
      const mine = m.units.includes(id);
      const target = `battles/${battle}/meet/${i}`;
      const from = pick(m.from ?? "front", FROM, "Von welcher Seite sie angreifen, vom Gegner aus gesehen", (v) => void change(target, target, [{ op: "set", scene: hooks.name, target, field: "from", value: v === "front" ? null : v }], `Angriff ${FROM[v]}`));
      return [[mine ? "Greift an" : "Angegriffen", el("span", {}, `${mine ? list(m.on) : `von ${list(m.units)}`}, `, from)], ["Angriff belegt", m.why ?? (b.facts?.length ? b.facts.join(", ") : "angenommen, siehe unten")]];
    });
    const all = [...new Set(meetingsOf(b, id).flatMap(({ m }) => [...m.units, ...m.on]))];
    const gone = all.map((u) => ({ u, t: breaksAt(scene, b, u), how: b.ends?.find((e) => e.units.includes(u))?.how })).filter((q) => q.t < Infinity);
    const ends = new Map<string, string[]>();
    for (const q of gone) {
      const how = `${q.how === "withdraw" ? "Rückzug" : "Flucht"} um ${hooks.clock(q.t)}`;
      ends.set(how, [...(ends.get(how) ?? []), q.u]);
    }
    if (all.length) rows.push(["Ausgang", ends.size ? [...ends].map(([how, us]) => `${how}: ${list(us)}`).join("; ") : "noch gibt niemand auf. Wähl den, der verliert, geh zu der Sekunde und drück „Fliehen“ oder „Zurückziehen“"]);
    return rows;
  };

  /** The rows and buttons for the unit at this second. */
  const panel = (target: string): { rows: [string, string | Node][]; actions: HTMLElement[]; words: string } => {
    const { battle, id, b } = at(target);
    const [scene, t] = [hooks.scene(), hooks.time()];
    const [on, d, u] = [standing(scene, battle, id, t), battleDeeds(scene, battle).get(id)?.find((q) => t >= q.from && t < q.to), unitOf(b, id)];
    const rows: [string, string | Node][] = [];
    const actions: HTMLElement[] = [];
    if (u?.id === id) {
      const to = (files: number) => void hooks.act(unitField(hooks.name, battle, id, "files", files), "Front geändert");
      const [less, more] = [button("−", () => to(u.files - 1), { class: "mini", title: "Schmaler" }), button("+", () => to(u.files + 1), { class: "mini", title: "Breiter" })];
      less.toggleAttribute("disabled", u.files < 2);
      more.toggleAttribute("disabled", u.files >= u.blocks);
      rows.push(["Front", el("span", { title: "Gilt für das ganze Gefecht" }, less, ` ${u.files} breit, ${Math.ceil(u.blocks / u.files)} tief `, more)]);
      rows.push(["Truppen", pick(kindOfPiece(pieceOfUnit(scene, b, id)), PIECE, "Als was sie gezeichnet werden, im ganzen Gefecht", (v) => void hooks.act(unitField(hooks.name, battle, id, "piece", v), `Truppen: ${PIECE[v]}`))]);
    }
    if (d) {
      const s = sourceOf(scene, battle, id, d);
      if (s.start) rows.push([s.list === "meet" ? "Berührung" : "Beginnt", timeRow(target, s.start, s.list === "meet" ? "Berührung" : `${DEED[d.do]} ab`, s.units)]);
      if (s.end) rows.push([d.do === "fight" ? "Bis einer geht" : "Endet", timeRow(target, s.end, `${DEED[d.do]} bis`, s.units)]);
      if (s.list === "steps" && d.do === "march") {
        const w = marchOf(scene, battle, s.index);
        if (w) rows.push(...marchRows(battle, s.index, w));
      }
      // Pushed or giving way because the version plays it so, they are still in the fight.
      const inFight = d.do === "fight" || (!s.target && (d.do === "push" || d.do === "give"));
      if (d.do === "attack" || inFight) rows.push(...meetingRows(battle, id, d), ...versionRow(battle));
      if (s.list === "ends") rows.push(["Wie", pick(b.ends![s.index]!.how, { withdraw: "geordnet zurück", flee: "in alle Richtungen" }, "Wie sie den Kampf verlassen", (v) => void change(target, s.target, [{ op: "set", scene: hooks.name, target: s.target!, field: "how", value: v }], v === "flee" ? "Fliehen" : "Ziehen sich zurück"))]);
      const give = s.list === "steps" ? b.steps[s.index] : undefined;
      if (give?.do === "give")
        rows.push(["Wie weit", pick(String(give.lengths), Object.fromEntries([...new Set([4, 3, 2, 1, -1, -2, -3, -4, give.lengths])].sort((p, q) => q - p).map((n) => [String(n), `${Math.abs(n)} ${Math.abs(n) === 1 ? "Blocklänge" : "Blocklängen"} ${n > 0 ? "zurück" : "vor"}`])), "Wie weit sie weichen oder vorstoßen", (v) => void change(target, s.target, [{ op: "set", scene: hooks.name, target: s.target!, field: "lengths", value: Number(v) }], "Neue Strecke"))]);
      if (s.units.length > 1 && s.list) rows.push(["Gilt für", `${s.units.length} Einheiten, die das zusammen tun`]);
      const alone = aloneOps(b, hooks.name, battle, s, id);
      if (alone.length) actions.push(button("Nur diese Einheit für sich", () => void change(target, s.target, alone, "Einheit für sich genommen"), { title: "Danach änderst du nur noch, was diese eine tut" }));
      if (s.target && d.do !== "land") actions.push(button("Das hier löschen", () => void hooks.act(removeOps(b, hooks.name, battle, s), `Gelöscht${things(s.units.length)}`), { title: `Nimmt weg, was sie jetzt tut${things(s.units.length)}` }));
      if (!s.target && !["stand", "fight"].includes(d.do)) rows.push(["Woher", "Das macht die Fassung des Gefechts. Es hat keinen eigenen Balken zum Ziehen"]);
      if (inFight && b.version !== undefined) {
        const doing = (text: string, title: string, make: (why: string) => Op[]) =>
          button(text, async () => {
            const why = await hooks.why(`${text}, ab ${hooks.clock(t)}: Das ist ein Ereignis. Sag in einem Satz, warum es so ist, oder nenne den Fakt.`);
            if (why !== null) await hooks.act(make(why), `${text} ab ${hooks.clock(t)}`);
          }, { title });
        actions.push(doing("Weichen", "Zwei Blocklängen zurück, acht Sekunden lang", (w) => giveOps(scene, hooks.name, battle, [id], t, 2, w)), doing("Vorstoßen", "Zwei Blocklängen vor, acht Sekunden lang", (w) => giveOps(scene, hooks.name, battle, [id], t, -2, w)));
        if (b.meet?.length) actions.push(doing("Zurückziehen", "Geordnet aus dem Kampf", (w) => endOps(scene, hooks.name, battle, [id], t, "withdraw", w)), doing("Fliehen", "Sie laufen davon", (w) => endOps(scene, hooks.name, battle, [id], t, "flee", w)));
      }
    }
    // Who never marched is held by the place it began at; the last second it stood there is where a pull can be seen.
    const stood = on && !on.anchor ? on.last : d && ["fight", "push", "give", "flee"].includes(d.do) ? (battleDeeds(scene, battle).get(id)?.findLast((q) => q.to <= d.from + 0.01 && ["stand", "land"].includes(q.do))?.to ?? null) : null;
    if (stood !== null) actions.push(button(`Zu ${hooks.clock(stood - 0.1)} gehen`, () => hooks.seek(stood - 0.1), { title: "Dort lässt sie sich verschieben und drehen" }));
    const words = !on
      ? "Jetzt ist sie nicht da."
      : on.anchor && d && ["stand", "land"].includes(d.do)
        ? "Zieh sie im Bild an eine andere Stelle. Der Griff hinter ihr dreht sie, die blauen machen sie breiter, der gelbe Pfeil gibt ihr ab jetzt einen Weg; zieh ihn auf einen Gegner, und sie greift an. Umschalt + Klick nimmt weitere Einheiten dazu."
        : d?.do === "march"
          ? "Sie ist unterwegs: Zieh die Punkte ihres Weges. Die kleinen Punkte dazwischen machen einen Bogen, ein Doppelklick nimmt einen Punkt weg."
          : "Jetzt bestimmt der Kampf, wo sie steht. Verschieben und drehen geht, solange sie noch steht, wo du sie hingestellt hast.";
    return { rows, actions, words };
  };
  return { panel, holdOf, pulled, versionRow };
}
