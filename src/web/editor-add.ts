/**
 * Adding a sign or a piece of writing by hand (#395): choose what, click where, say the words and what backs them. While
 * the form is open the picture shows it as it will be; nothing is saved before "Hinzufügen".
 */
import { type Moment, momentOf, type Pair, type Scene } from "../scene/model.ts";
import { LINES, numbersIn, type Sign, signProblems, signsAt } from "../scene/signs.ts";
import { type AddKind, addOps, chosen, counts, type Draft, kindsFor, missing, newDraft, says, spanAt, thingOf } from "../studio/add-ops.ts";
import { german } from "../studio/german.ts";
import type { Op } from "../studio/ops.ts";
import { button, el } from "./dom.ts";

export interface AddHooks {
  name: string;
  scene(): Scene;
  /** The facts each part of the script names, by its place. */
  facts(): string[][];
  campaign: boolean;
  time(): number;
  setTime(t: number): void;
  playing(): boolean;
  /** Puts the form on top of the panel. */
  box(box: HTMLElement): void;
  act(ops: Op[], note: string): Promise<{ refused?: string | undefined } | undefined>;
  nameOf(target: string): string;
  /** Its kind is chosen: the form now says what to do. */
  chosen(): void;
  /** The form is gone; `added`: the target of the new thing. */
  ended(added: string | null): void;
  redraw(): void;
  clock(s: number): string;
}
const CLICK: Record<AddKind["place"], string> = {
  ground: "Klick ins Bild, wo es stehen soll.",
  thing: "Klick auf ein Heer oder ein Schiff, dann geht es mit; oder auf eine Stelle der Karte.",
  "thing-or-spot": "Klick auf ein Heer, dann steht es daneben; oder auf eine Stelle im Bild. Ohne Klick steht es oben rechts.",
  spot: "Ein Klick ins Bild setzt es an eine andere Stelle.",
  way: "Klick, wo der Weg beginnt, dann, wo er endet. Jeder weitere Klick führt ihn weiter.",
  pair: "Klick auf das Heer, das zurückliegt, dann auf das Heer, das voraus ist.",
};

const CSS = `
#add .kind{display:grid;grid-template-columns:118px 1fr;gap:8px;align-items:center;margin:3px 0}
#add .kind button{text-align:left}
#add label.dim{display:block;margin-top:9px}
#add .facts{max-height:190px;overflow:auto}
#add .facts label{display:block;margin:5px 0}
#add .foot{position:sticky;bottom:-10px;background:#3a2417;padding:7px 0 4px}
`;

export function mountAdd(hooks: AddHooks) {
  if (!document.getElementById("add-css")) document.head.append(el("style", { id: "add-css" }, CSS));
  let box: HTMLElement | null = null;
  let draft: Draft | null = null;
  /** What the facts of the script say, once asked for. */
  let claims: Record<string, string> = {};
  /** The start of the sentence or part the form was last filled for. */
  let start = -1;
  let update = () => {};
  let saving = false;
  /** Something else took the panel: then the form is gone. */
  const on = () => !!box?.isConnected;

  const end = (added: string | null = null) => {
    box?.remove();
    [box, draft] = [null, null];
    update = () => {};
    hooks.ended(added);
    hooks.redraw();
  };
  const open = (kids: (Node | string)[]) => {
    const next = el("div", { class: "ask", id: "add" }, ...kids);
    // A key pressed in the form is no key of the page; Esc goes back.
    next.addEventListener("keydown", (e) => {
      if (e.key === "Escape") end();
      if ((e.target as HTMLElement).matches("input:not([type=checkbox]),textarea,select") || e.key === "Escape") e.stopPropagation();
    });
    box = next;
    hooks.box(next);
  };
  const palette = () => {
    draft = null;
    const kinds = kindsFor(hooks.campaign);
    const group = (list: AddKind["list"], title: string) => {
      const mine = kinds.filter((k) => k.list === list);
      return mine.length ? [el("h3", {}, title), ...mine.map((k) => el("div", { class: "kind", "data-kind": k.id }, button(k.name, () => form(k)), el("span", { class: "dim" }, k.what)))] : [];
    };
    open([el("b", {}, "Was kommt dazu?"), ...group("signs", "Zeichen auf der Karte"), ...group("texts", "Schrift"), el("div", { class: "row" }, button("Abbrechen (Esc)", () => end()))]);
    hooks.redraw();
  };

  const form = (kind: AddKind) => {
    const d = (draft = newDraft(kind));
    const text = (label: string, say: (v: string) => void, more: Record<string, string> = {}) => {
      const input = el("input", { type: "text", "aria-label": label, style: "width:100%", ...more });
      input.addEventListener("input", () => (say(input.value), update()));
      return [el("label", { class: "dim" }, label), input];
    };
    const where = el("p", { class: "dim" });
    const when = el("p", { class: "dim" });
    const needs = el("p", { class: "dim", "aria-live": "polite" });
    const warns = el("div", { class: "bad" });
    const number = el("select", { "aria-label": "Zahl" });
    number.addEventListener("change", () => ((d.number = number.value ? Number(number.value) : undefined), update()));
    // The lines of an introduction, each with its own fact among those chosen.
    const lineFacts: HTMLSelectElement[] = [];
    const lines = Array.from({ length: kind.id === "intro" ? LINES : 0 }, (_, i) => {
      d.lines![i] ??= { words: "", fact: "" };
      const pick = el("select", { "aria-label": `Fakt zu Zeile ${i + 1}` });
      pick.addEventListener("change", () => ((d.lines![i]!.fact = pick.value), update()));
      lineFacts.push(pick);
      return [...text(`Zeile ${i + 1}${i ? ", wenn du willst" : ""}`, (v) => (d.lines![i]!.words = v)), pick];
    }).flat();

    // The facts: those of this part first, then the other ones of the script.
    const search = el("input", { type: "text", placeholder: "Fakten des Skripts durchsuchen", style: "width:100%" });
    const list = el("div", { class: "facts" });
    const showFacts = () => {
      const beat = hooks.scene().beats.findLast((b) => b.start <= hooks.time() + 0.001)?.index ?? 0;
      const here = hooks.facts()[beat] ?? [];
      const want = search.value.toLowerCase().split(/\s+/).filter(Boolean);
      const all = [...new Set([...d.facts, ...here, ...hooks.facts().flat()])];
      const shown = all.filter((id) => d.facts.includes(id) || (want.length ? want.every((w) => `${id} ${claims[id] ?? ""}`.toLowerCase().includes(w)) : here.includes(id)));
      list.replaceChildren(
        ...shown.slice(0, 20).map((id) => {
          const tick = el("input", { type: "checkbox", value: id });
          tick.checked = d.facts.includes(id);
          tick.addEventListener("change", () => {
            d.facts = tick.checked ? [...d.facts, id] : d.facts.filter((x) => x !== id);
            update();
          });
          return el("label", {}, tick, el("b", {}, ` ${id} `), el("span", { class: "dim" }, claims[id] ?? ""));
        }),
        ...(shown.length ? [] : [el("span", { class: "dim" }, want.length ? "Kein Fakt des Skripts passt. Fehlt einer, schreib dem Agenten eine Notiz." : "Dieser Teil des Skripts nennt keinen Fakt. Such oben nach einem anderen.")]),
      );
    };
    search.addEventListener("input", showFacts);
    void fetch(`/claims?facts=${[...new Set(hooks.facts().flat())].join(",")}`)
      .then(async (r) => (claims = ((await r.json()) as { claims: Record<string, string> }).claims))
      .then(() => draft === d && (showFacts(), update()))
      .catch(() => {});

    const ok = button("Hinzufügen", () => void add(), { class: "go" });
    const add = async () => {
      if (missing(d).length) return update();
      const [s, t] = [hooks.scene(), hooks.time()];
      const ops = addOps(s, hooks.name, d, t);
      const thing = thingOf(s, d, t);
      const target = "sign" in thing ? `signs/${thing.id}` : `texts/${s.file.texts.length}`;
      ok.disabled = saving = true;
      const r = await hooks.act(ops, `${kind.name} dazu: „${d.words.trim()}“`);
      saving = false;
      // A refusal is said on the page; the form keeps what was written.
      if (r && !r.refused) end(target);
      else ok.disabled = false;
    };
    const way = kind.place === "way";
    const ahead = ["Zurück liegt", "Voraus ist"];
    update = () => {
      const s = hooks.scene();
      const span = spanAt(s, kind, hooks.time());
      if (span.start !== start) showFacts();
      start = span.start;
      where.textContent = `${CLICK[kind.place]}${d.on && "group" in d.on ? ` Hängt an: ${hooks.nameOf(`groups/${d.on.group}`)}.` : ""}${way && d.way.length ? ` ${d.way.length} ${d.way.length === 1 ? "Punkt" : "Punkte"} gesetzt.` : ""}${d.between.map((g, i) => ` ${ahead[i]}: ${hooks.nameOf(`groups/${g}`)}.`).join("")}`;
      when.textContent = `Steht von ${hooks.clock(span.start)} bis ${hooks.clock(span.end)}, solange ${kind.list === "signs" ? "dieser Satz" : "dieser Teil"} gesprochen wird. Auf der Zeitleiste kannst du es danach ziehen.`;
      if (counts(kind)) {
        const found = [...new Set(d.facts.flatMap((id) => [...numbersIn(claims[id] ?? "")]))];
        if (d.number !== undefined && !found.includes(d.number)) d.number = undefined;
        if (d.number === undefined && found.length === 1) d.number = found[0]!;
        number.replaceChildren(el("option", { value: "" }, found.length ? "Welche Zahl?" : d.facts.length ? "In diesen Fakten steht keine Zahl" : "Wähl erst unten den Fakt"), ...found.map((n) => el("option", { value: String(n) }, n.toLocaleString("de-DE"))));
        number.value = d.number === undefined ? "" : String(d.number);
      }
      for (const [i, pick] of lineFacts.entries()) {
        const line = d.lines![i]!;
        if (!d.facts.includes(line.fact)) line.fact = d.facts[0] ?? "";
        pick.replaceChildren(...(d.facts.length ? d.facts : [""]).map((id) => el("option", { value: id }, id || "Wähl erst unten den Fakt")));
        pick.value = line.fact;
      }
      const open = missing(d);
      needs.textContent = open.length ? `Es fehlt noch: ${open.join("; ")}.` : "";
      ok.disabled = open.length > 0;
      warns.replaceChildren(...calm(s).map((w) => el("div", {}, `⚠ ${w}`)));
      hooks.redraw();
    };
    /** What the rules of a calm map say about it, before it is there. */
    const calm = (s: Scene): string[] => {
      if (kind.list !== "signs" || !d.words.trim()) return [];
      const x = thingOf(s, d, hooks.time()) as Sign;
      return signProblems({ ...s, file: { ...s.file, signs: [...s.file.signs, x] } }, (id) => claims[id] ?? "").filter((p) => p.level === "warning" && p.text.startsWith(`sign ${x.id}:`)).map((p) => german(p.text).replace(/^Zeichen [\w-]+: /, "").replace(/(?<=im selben Satz wie )[\w-]+(?=\.)/, (id) => hooks.nameOf(`signs/${id}`)));
    };
    open([
      el("b", {}, `${kind.name} dazu`),
      where,
      when,
      ...text(kind.words, (v) => (d.words = v)),
      ...(kind.id === "word" ? text("Erklärung, ein paar Worte, wenn du willst", (v) => (d.note = v)) : []),
      ...(counts(kind) ? [el("label", { class: "dim" }, "Zahl, aus dem Fakt"), number] : []),
      ...(says(kind) ? text(kind.id === "source" ? "Wer es sagt, mit Stelle: Polybios 3,41" : "Wer es sagt", (v) => (d.source = v)) : []),
      ...lines,
      ...(kind.backing === "none" ? [] : [el("label", { class: "dim" }, kind.backing === "must" ? "Worauf es sich stützt: mindestens ein Fakt" : "Worauf es sich stützt: ein Fakt, oder unten ein Warum"), search, list]),
      ...(chosen(kind) ? text(way ? "Was an diesem Weg keine Quelle sagt" : "Was an diesem Abstand keine Quelle sagt", (v) => (d.why = v)) : kind.backing === "or-why" ? text("Ohne Fakt: warum, in einem Satz", (v) => (d.why = v)) : []),
      el("div", { class: "foot" }, warns, needs, el("div", { class: "row" }, ok, button("Anderes", palette), button("Abbrechen (Esc)", () => end()))),
    ]);
    hooks.chosen();
    showFacts();
    // It fades in with the sentence: go to where it can be seen.
    const span = spanAt(hooks.scene(), kind, hooks.time());
    if (hooks.time() < span.start + 1) hooks.setTime(Math.min(span.start + 1.2, (span.start + span.end) / 2));
    update();
    box!.querySelector<HTMLInputElement>("input[type=text]")?.focus();
  };

  return {
    open: palette,
    end: () => on() && end(),
    on,
    /** Is there something a click would place? */
    placing: () => on() && !!draft,
    /** A click: `target` is what lies under it, `ground` the place on the map, `spot` the place in the picture. */
    click: (target: string | null, ground: Pair, spot: Pair) => {
      if (!on() || !draft) return;
      const d = draft;
      const { place } = d.kind;
      const group = target?.startsWith("groups/") ? { group: target.slice(7) } : null;
      const here: Pair = [Math.round(ground[0]), Math.round(ground[1])];
      if (place === "way") d.way = [...d.way, here];
      else if (place === "pair") {
        // A third click begins again; the ground and the same troop twice mean nothing.
        if (group && !(d.between.length === 1 && d.between[0] === group.group)) d.between = [...(d.between.length < 2 ? d.between : []), group.group];
      } else if (place === "ground") d.on = here;
      else if (place === "thing") d.on = group ?? here;
      else [d.on, d.spot] = place === "thing-or-spot" && group ? [group, undefined] : [undefined, spot.map((v) => Math.round(v * 1000) / 1000) as Pair];
      update();
    },
    /** The picture with the thing in it, as far as it is known. */
    over: (m: Moment): Moment => {
      if (!on() || !draft || saving) return m;
      const [s, t, k] = [hooks.scene(), hooks.time(), draft.kind];
      // The page went to another sentence: the form speaks of that one.
      if (!hooks.playing() && spanAt(s, k, t).start !== start) queueMicrotask(update);
      const x = thingOf(s, { ...draft, words: draft.words.trim() || k.name }, t);
      if ("sign" in x) {
        if (k.place === "way" ? x.way!.length < 2 || same(x.way as Pair[]) : k.place === "pair" ? x.between!.length < 2 : !x.on && !x.screen) return m;
        const whole = { ...x, ...(counts(k) ? { number: x.number ?? 0 } : {}), ...(x.lines && !x.lines.length ? { lines: [{ words: "…", facts: [] }] } : {}) };
        return { ...m, signs: [...m.signs, ...signsAt({ ...s, file: { ...s.file, signs: [whole] } }, t)] };
      }
      if (!x.on && !x.screen) return m;
      // Only the writing of a scene without anything in it.
      const bare = { ...s.file, groups: [], intents: [], battles: [], fights: [], volleys: [], falls: [], spotlights: [], signs: [], texts: [x] };
      return { ...m, texts: [...m.texts, ...momentOf({ ...s, file: bare }, t).texts] };
    },
  };
}
/** Two points of a way in the same spot have no direction. */
const same = (way: Pair[]) => way.some((p, i) => i > 0 && p[0] === way[i - 1]![0] && p[1] === way[i - 1]![1]);
