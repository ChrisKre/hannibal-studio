/**
 * What the owner does to a whole thing (#392): its words, deleting it, locking it and giving it back to the agent. The
 * steps are made in src/studio/thing-ops.ts; this file asks what has to be asked first.
 */
import { TOLD } from "../studio/names.ts";
import type { SceneFile } from "../scene/model.ts";
import { STATES_NOTHING, type SignKind } from "../kits/signs/index.ts";
import type { Obj } from "../studio/inspect.ts";
import type { Op } from "../studio/ops.ts";
import { backing } from "../studio/evidence.ts";
import { getThing } from "../studio/inspect.ts";
import { deletable, deleteOps, hangsOn, lockOps, locksOf, saysTheSame, unbacked, unlockOps, type Wording, wordings, wordOps } from "../studio/thing-ops.ts";
import { button, el } from "./dom.ts";

export interface ThingHooks {
  name: string;
  file(): SceneFile;
  nameOf(target: string): string;
  act(ops: Op[], note: string): Promise<{ refused?: string | undefined } | undefined>;
  ask(question: string, yes: string, then: () => void): void;
  say(what: string): void;
  /** Lets go of the thing: after deleting, its number in the list means another one. */
  letGo(): void;
  /** Puts a box with a question on top of the panel. */
  box(box: HTMLElement): void;
}
type Rows = [string, string | Node][];

export function mountThings(hooks: ThingHooks) {
  const file = () => hooks.file();
  /** An intention has no name of its own: what it is told, and to whom. */
  const nameOf = (target: string) => {
    const x = target.startsWith("intents/") ? file().intents?.find((q) => target === `intents/${q.id}`) : undefined;
    return x ? `${TOLD[x.do] ?? x.do} (${hooks.nameOf(`groups/${x.group}`)})` : hooks.nameOf(target);
  };
  /** "a; b; 3 weitere", the same name once. */
  const list = (targets: string[]) => {
    const by = [...Map.groupBy(targets, nameOf)].map(([n, all]) => (all.length > 1 ? `${all.length} × ${n}` : n));
    return by.length > 6 ? `${by.slice(0, 5).join("; ")} und ${by.length - 5} weitere` : by.join("; ");
  };

  // ---- Words -------------------------------------------------------------------------------------------------------
  /** Do the facts carry the new words? The extra steps, or null when the owner goes back. */
  const carried = (box: HTMLElement, o: Obj, changed: Wording[]): Promise<Op[] | null> => {
    const raw = getThing(file(), o.target)!;
    const facts = [...new Set(changed.flatMap((w) => w.facts ?? o.facts))];
    if (STATES_NOTHING.includes(raw.sign as SignKind)) return Promise.resolve([]);
    return new Promise((done) => {
      const input = el("input", { type: "text", placeholder: "worauf er sich stützt, in einem Satz", style: "width:100%;margin-top:5px" });
      const finish = (v: Op[] | null) => done(v);
      const why = button("Mit diesem Warum", () => (input.value.trim() ? finish([{ op: "set", scene: hooks.name, target: o.target, field: "why", value: input.value.trim() }]) : input.focus()));
      const still = facts.length ? "Die Fakten sagen es so" : backing(raw) ? "Er behauptet nichts Neues" : null;
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") why.click();
        e.stopPropagation();
      });
      const said = el("ul", {});
      if (facts.length)
        void fetch(`/claims?facts=${facts.join(",")}`)
          .then(async (r) => ((await r.json()) as { claims: Record<string, string> }).claims)
          .then((claims) => said.replaceChildren(...Object.values(claims).map((c) => el("li", {}, c))))
          .catch(() => {});
      box.replaceChildren(
        el("div", {}, "Neu: ", el("b", {}, `„${changed.map((w) => w.text).filter(Boolean).join("“, „")}“`)),
        el("div", {}, facts.length ? `Das stützt sich auf ${facts.join(", ")}. Sagen die Fakten auch den neuen Wortlaut? Sonst sag in einem Satz, worauf er sich stützt.` : "Hinter dieser Schrift steht kein Fakt. Behauptet der neue Wortlaut etwas? Dann sag in einem Satz, worauf er sich stützt."),
        said,
        input,
        el("div", { class: "row" }, ...(still ? [button(still, () => finish([]), { class: "go" })] : []), why, button("Abbrechen", () => finish(null))),
      );
      (still ? box.querySelector<HTMLElement>("button") : input)!.focus();
    });
  };
  const change = (o: Obj) => {
    const all = wordings(file(), o.target);
    if (!all.length) return;
    const box = el("div", { class: "ask", id: "words" });
    const inputs = all.map((w) => {
      const input = el("textarea", { rows: String(Math.max(1, Math.ceil(w.text.length / 34))), "aria-label": w.name });
      input.value = w.text;
      input.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.key === "Escape") box.remove();
        if (e.key !== "Enter" || e.shiftKey) return;
        e.preventDefault();
        void take();
      });
      return input;
    });
    const take = async () => {
      const now = all.map((w, i) => ({ ...w, was: w.text, text: inputs[i]!.value.replace(/\s+/g, " ").trim() }));
      const empty = now.findIndex((w) => !w.text && !w.free);
      if (empty >= 0) {
        hooks.say(`„${now[empty]!.name}“ braucht Worte. Soll das ganze Ding weg, dann lösch es.`);
        return inputs[empty]!.focus();
      }
      const changed = now.filter((w) => w.text !== w.was);
      if (!changed.length) return box.remove();
      // A comma put right needs no reason, but what the hand changes is locked, and a locked thing says what backs it.
      const same = changed.every((w) => saysTheSame(w.was, w.text)) && !unbacked(file(), o.target).length;
      const extra = same ? [] : await carried(box, o, changed);
      box.remove();
      if (extra) await hooks.act([...wordOps(hooks.name, changed), ...extra], `Wortlaut geändert: „${changed[0]!.text}“`);
    };
    box.append(
      ...all.flatMap((w, i) => [el("label", { class: "dim" }, `${w.name}${w.facts?.length ? ` · ${w.facts.join(", ")}` : ""}`), inputs[i]!]),
      el("div", { class: "row" }, button("Übernehmen", () => void take(), { class: "go" }), button("Abbrechen", () => box.remove())),
    );
    hooks.box(box);
    inputs[0]!.focus();
    inputs[0]!.select();
  };

  // ---- Deleting ----------------------------------------------------------------------------------------------------
  const remove = (o: Obj) => {
    if (!deletable(file(), o.target)) return hooks.say(o.layer === "units" ? "Eine einzelne Einheit eines Gefechts lässt sich hier noch nicht löschen." : `${o.label}: Darauf kann die Szene nicht verzichten.`);
    const { goes, holds } = hangsOn(file(), o.target);
    if (holds.length) return hooks.say(`${o.label} lässt sich noch nicht löschen. Es wird gebraucht von: ${list(holds)}.${o.layer === "groups" ? " Lösch zuerst das Gefecht." : ""}`);
    const go = async () => {
      const ops = deleteOps(file(), hooks.name, o.target);
      hooks.letGo();
      await hooks.act(ops, `${o.label} gelöscht`);
    };
    const own = locksOf(file(), o.target).length ? " Du hattest es gesperrt." : "";
    if (o.layer === "battles") return hooks.ask(`${o.label} löschen? Alle Bewegungen und Angriffe darin gehen mit. Die Truppen bleiben und stehen wieder so da wie außerhalb des Gefechts.${own}`, "Ja, löschen", () => void go());
    if (goes.length || own) return hooks.ask(`${o.label} löschen?${goes.length ? ` Das geht mit weg: ${list(goes)}.` : ""}${own}`, "Ja, löschen", () => void go());
    void go();
  };

  // ---- Locks -------------------------------------------------------------------------------------------------------
  const lock = (o: Obj) => {
    const bare = unbacked(file(), o.target);
    const go = (why?: string) => void hooks.act(lockOps(file(), hooks.name, o.target, why), `${o.label} gesperrt`);
    if (!bare.length) return go();
    const input = el("input", { type: "text", placeholder: "in einem Satz", style: "width:100%;margin-top:5px" });
    const ok = button("Sperren", () => {
      if (!input.value.trim()) return input.focus();
      box.remove();
      go(input.value.trim());
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") ok.click();
      e.stopPropagation();
    });
    const box = el("div", { class: "ask", id: "why" }, el("div", {}, `Was du sperrst, bleibt so im Film. Für ${list(bare)} nennt die Szene noch keinen Grund: Warum ist es so?`), input, el("div", { class: "row" }, ok, button("Abbrechen", () => box.remove())));
    hooks.box(box);
    input.focus();
  };

  return {
    change,
    remove,
    canChange: (target: string) => wordings(file(), target).length > 0,
    /** Its words, whether it is locked, and the buttons for both and for deleting. */
    panel: (o: Obj): { words: Rows; lock: Rows; actions: HTMLElement[] } => {
      const all = wordings(file(), o.target).filter((w) => w.text);
      const locks = locksOf(file(), o.target);
      const whole = o.locked === "file";
      const mine = o.locked === true;
      const state = whole ? "ja, die ganze Szene" : mine ? "ja, der Agent lässt es so" : locks.length ? `zum Teil: ${locks.length} ${locks.length === 1 ? "Sache" : "Sachen"} daran, die du geändert hast` : "nein, der Agent darf es ändern";
      const free = whole
        ? button("Ganze Szene freigeben", () => void hooks.act([{ op: "unlock", scene: hooks.name, target: "" }], "Szene freigegeben"), { title: "Der Agent darf die Szene wieder ändern" })
        : locks.length
          ? button("Freigeben", () => void hooks.act(unlockOps(file(), hooks.name, o.target), `${o.label} freigegeben`), { title: "Der Agent darf es wieder ändern" })
          : null;
      const inBattle = o.layer === "units" && mine && !locks.length;
      return {
        words: all.map((w) => [w.name, w.text]),
        lock: [["Gesperrt", el("span", { class: whole || locks.length ? "lock" : "" }, inBattle ? "ja, das ganze Gefecht" : state)]],
        actions: [
          ...(all.length ? [button("Worte ändern …", () => change(o), { title: "Oder Doppelklick im Bild" })] : []),
          ...(free && !inBattle ? [free] : []),
          ...(!whole && !mine ? [button("Sperren", () => lock(o), { title: "Der Agent lässt es so, wie es ist" })] : []),
          ...(deletable(file(), o.target) ? [button("Löschen", () => remove(o), { class: "warn", title: "Entf. Strg + Z holt es zurück" })] : []),
        ],
      };
    },
  };
}
