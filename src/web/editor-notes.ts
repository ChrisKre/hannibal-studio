/**
 * The editor's notes for the agent (#398): the owner writes at a spot of the picture; drafts go to the agent together;
 * its answer stands on the note, and the owner keeps or refuses it. The format is shared with the map over time
 * (src/studio/note-format.ts), the files are content/notes/.
 */
import type { Note, Notebook, NoteStep } from "../studio/note-format.ts";
import { button, el } from "./dom.ts";

const STATES: Record<Note["state"], string> = { draft: "Entwurf", sent: "beim Agenten", answered: "beantwortet", kept: "übernommen", refused: "verworfen" };
/** What waits for the owner first, what is settled last. */
const ORDER: Note["state"][] = ["answered", "draft", "sent", "refused", "kept"];

export interface NoteHooks {
  /** The moment the page stands at, as sentence and offset. */
  when(): string;
  /** A moment in the owner's words. */
  moment(when: string): string;
  nameOf(on: string): string;
  /** Takes the page to a note. */
  go(n: Note): void;
  /** Shows what an answer names: takes, or the changes of this session. */
  changes(): void;
  /** The owner wants to pick the spot of a new note. */
  pick(): void;
  say(what: string, bad?: boolean): void;
  /** Notes came, went or changed: the pins too. */
  changed(): void;
}

type Writing = Pick<Note, "on" | "when" | "text"> & { id?: string; spot?: Note["spot"] };

export function mountNotes(scene: string, panel: HTMLElement, hooks: NoteHooks) {
  const where = `scenes/${scene}`;
  let book: Notebook = { in: where, notes: [] };
  let writing: Writing | null = null;

  const ask = async (step?: NoteStep) => {
    const r = await fetch(`/notes?in=${where}`, step ? { method: "POST", body: JSON.stringify(step) } : {});
    const a = (await r.json()) as { book: Notebook; refused?: string; sent?: { branch: string; url: string | null; problems: string[] } };
    if (!r.ok) throw new Error(a.refused ?? `Antwort ${r.status}`);
    return a;
  };
  const step = async (s: NoteStep): Promise<boolean> => {
    try {
      const a = await ask(s);
      book = a.book;
      if (a.sent) hooks.say(a.sent.url ? `Geschickt: ${a.sent.url}` : `Die Notizen liegen im Branch ${a.sent.branch}, sind aber nicht hochgeladen: ${a.sent.problems.join("; ")}`, !a.sent.url);
      return true;
    } catch (e) {
      hooks.say(`Nicht gespeichert: ${e instanceof TypeError ? "Das Studio antwortet nicht." : (e as Error).message}`, true);
      return false;
    } finally {
      draw();
      hooks.changed();
    }
  };

  const box = (w: Writing) => {
    const area = el("textarea", { rows: "4", placeholder: "Was soll hier anders sein? Zum Beispiel: Die Flucht beginnt zu früh.", "aria-label": "Notiz an den Agenten" });
    area.value = w.text;
    const save = button("Notiz speichern", () => void store(), { class: "go" });
    const store = async () => {
      if (!area.value.trim()) return;
      const n: Note = { id: w.id ?? `n${Date.now().toString(36)}`, on: w.on, when: w.when, ...(w.spot ? { spot: w.spot } : {}), text: area.value.trim(), state: "draft", saved: new Date().toISOString() };
      writing = null;
      // What could not be saved stays in the box.
      if (!(await step({ put: n }))) (writing = { ...w, text: n.text }), draw();
    };
    const ready = () => save.toggleAttribute("disabled", !area.value.trim());
    area.addEventListener("input", () => {
      w.text = area.value;
      ready();
    });
    // As in every other box here; Shift+Enter begins a new line.
    area.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || e.shiftKey || e.isComposing) return;
      e.preventDefault();
      void store();
    });
    ready();
    return el(
      "div",
      { class: "card on", id: "note" },
      el("b", {}, w.on === "map" ? "Notiz an dieser Stelle" : `Notiz zu: ${hooks.nameOf(w.on)}`),
      el("div", { class: "dim" }, hooks.moment(w.when)),
      area,
      el("div", { class: "row" }, save, button("Abbrechen", () => ((writing = null), draw(), hooks.changed())), ...(w.id ? [button("Löschen", () => ((writing = null), void step({ drop: w.id! })))] : [])),
    );
  };
  const card = (n: Note) => {
    const decide = (state: "kept" | "refused") => void step({ put: { ...n, state, saved: new Date().toISOString() } });
    const what = n.answer?.what ?? "";
    return el(
      "div",
      { class: `card${n.state === "answered" ? " on" : ""}`, "data-note": n.id },
      el("div", { class: "dim" }, `${STATES[n.state]} · ${n.on === "map" ? "" : `${hooks.nameOf(n.on)} · `}${hooks.moment(n.when)}`),
      button(n.text, () => hooks.go(n), { class: "link", title: "Dorthin springen" }),
      ...(n.answer ? [el("div", { class: "answer" }, el("b", {}, "Agent: "), n.answer.text, ...(/^https:/.test(what) ? [" ", el("a", { href: what, target: "_blank", rel: "noopener" }, "Ansehen")] : []))] : []),
      el(
        "div",
        { class: "row" },
        ...(n.state === "draft" ? [button("Ändern", () => edit(n))] : []),
        ...(n.answer && what && !/^https:/.test(what) ? [button("Änderungen ansehen", () => hooks.changes(), { title: what })] : []),
        ...(n.state === "answered" ? [button("Passt", () => decide("kept"), { class: "go" }), button("Passt nicht", () => decide("refused"))] : []),
      ),
    );
  };
  const edit = (n: Note) => {
    writing = { id: n.id, on: n.on, when: n.when, text: n.text, ...(n.spot ? { spot: n.spot } : {}) };
    hooks.go(n);
    draw();
  };
  const draw = () => {
    const drafts = book.notes.filter((n) => n.state === "draft").length;
    const list = [...book.notes].sort((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state));
    panel.replaceChildren(
      writing ? box(writing) : el("div", { class: "row" }, button("Neue Notiz (N)", () => hooks.pick(), { class: "go" })),
      ...(drafts ? [el("div", { class: "row" }, button(`${drafts} ${drafts === 1 ? "Notiz" : "Notizen"} an den Agenten schicken`, () => void step({ send: true })))] : []),
      ...(list.length ? list.map(card) : [el("p", { class: "dim" }, "Noch keine Notiz. Der Agent liest alle zusammen, sobald du sie schickst, und antwortet hier.")]),
    );
  };

  return {
    /** Opens the box for a note at a spot, or about a thing. */
    write(on: string, spot?: Note["spot"]) {
      writing = { on, when: hooks.when(), text: writing && !writing.id ? writing.text : "", ...(spot ? { spot } : {}) };
      draw();
      hooks.changed();
      panel.querySelector("textarea")?.focus();
    },
    stop() {
      if (writing && !writing.text.trim()) (writing = null), draw(), hooks.changed();
    },
    /** Reads the file again: the agent may have answered. */
    async load() {
      const now = JSON.stringify(book);
      try {
        book = (await ask()).book;
      } catch {
        // The page says elsewhere that the studio is silent.
      }
      if (JSON.stringify(book) !== now || !panel.childElementCount) draw(), hooks.changed();
    },
    notes: () => book.notes,
    writing: () => writing,
  };
}
