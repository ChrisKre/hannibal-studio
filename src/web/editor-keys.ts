/**
 * The editor's tools, its keys and what the mouse does (#390, #391): one table. The page binds the keys from it and
 * builds the help page from it, so the two cannot say different things.
 */
import { el } from "./dom.ts";

export const TOOLS = [
  { id: "select", name: "Auswahl", key: "V", icon: "M5 3l13 8-6 1.5L9 19z", hint: "Klick auf eine Einheit, ein Boot oder ein Wort im Bild: rechts steht dann, was es ist und was es belegt." },
  { id: "note", name: "Notiz", key: "N", icon: "M4 5h16v11H11l-4 4v-4H4z", hint: "Klick auf die Stelle, die nicht stimmt, und schreib dem Agenten in einem Satz, was anders sein soll." },
  { id: "add", name: "Dazu", key: "A", icon: "M12 4v16M4 12h16", hint: "Wähl rechts, was dazukommt, und klick ins Bild, wo es stehen soll. Gespeichert wird erst mit „Hinzufügen“." },
  { id: "look", name: "Umsehen", key: "C", icon: "M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3", hint: "Zieh die Karte, oder dreh das Mausrad. Der Film ändert sich dabei nicht; C bringt dich zurück." },
] as const;
export type Tool = (typeof TOOLS)[number]["id"];

interface Key {
  id: string;
  /** `KeyboardEvent.key`, in lower case. */
  key: string;
  ctrl?: true;
  /** Left out where Shift makes no difference (the question mark needs it on some keyboards). */
  shift?: boolean;
  label: string;
  what: string;
}
export const KEYS = [
  { id: "play", key: " ", shift: false, label: "Leertaste", what: "Abspielen und anhalten, so wie es der Zuschauer sieht" },
  { id: "playFree", key: " ", shift: true, label: "Umschalt + Leertaste", what: "Abspielen, ohne die freie Ansicht zu verlassen" },
  { id: "again", key: "s", shift: false, label: "S", what: "Diesen Satz noch einmal" },
  { id: "back", key: "arrowleft", shift: false, label: "←", what: "0,1 Sekunden zurück" },
  { id: "on", key: "arrowright", shift: false, label: "→", what: "0,1 Sekunden vor" },
  { id: "backFar", key: "arrowleft", shift: true, label: "Umschalt + ←", what: "1 Sekunde zurück" },
  { id: "onFar", key: "arrowright", shift: true, label: "Umschalt + →", what: "1 Sekunde vor" },
  { id: "select", key: "v", shift: false, label: "V", what: "Auswählen" },
  { id: "note", key: "n", shift: false, label: "N", what: "Eine Notiz an den Agenten: danach die Stelle anklicken" },
  { id: "add", key: "a", shift: false, label: "A", what: "Ein Zeichen oder eine Schrift dazusetzen" },
  { id: "look", key: "c", shift: false, label: "C", what: "Frei umsehen, und zurück zur Filmkamera" },
  { id: "none", key: "escape", label: "Esc", what: "Nichts auswählen, die Notiz oder den Vergleich verlassen" },
  { id: "remove", key: "delete", shift: false, label: "Entf", what: "Das Ausgewählte löschen. Hängt noch etwas daran, fragt es vorher" },
  { id: "undo", key: "z", ctrl: true, shift: false, label: "Strg + Z", what: "Den letzten Schritt zurücknehmen" },
  { id: "redo", key: "z", ctrl: true, shift: true, label: "Strg + Umschalt + Z", what: "Den zurückgenommenen Schritt wieder machen" },
  { id: "redoToo", key: "y", ctrl: true, label: "Strg + Y", what: "Dasselbe" },
  { id: "help", key: "?", label: "?", what: "Diese Hilfe" },
] as const satisfies readonly Key[];
export type KeyId = (typeof KEYS)[number]["id"];

export const MOUSE: readonly (readonly [string, string])[] = [
  ["Klick im Bild", "Wählt aus, was dort steht. In einem Kampf ist es die ganze Einheit"],
  ["Umschalt + Klick auf Einheiten", "Nimmt weitere Einheiten desselben Gefechts dazu, um sie zusammen loszuschicken"],
  ["Griffe an einer Einheit", "Der hinter ihr dreht sie, die blauen machen ihre Front breiter, der gelbe Pfeil gibt ihr einen Weg"],
  ["Punkte eines Weges", "Ziehen verschiebt sie, die kleinen dazwischen machen einen Bogen, ein Doppelklick nimmt einen weg"],
  ["Ausgewähltes ziehen", "Verschiebt es. Eine Gruppe bewegt sich ganz, mit Alt nur zu dieser Sekunde"],
  ["Doppelklick auf Schrift oder ein Zeichen", "Ändert die Worte"],
  ["Karte ziehen, Mausrad", "Frei umsehen. Der Film ändert sich nicht"],
  ["Klick auf Satz, Balken oder Raute unten", "Springt dorthin"],
  ["Raute, Balken oder Balkenende ziehen", "Macht es früher oder später"],
  ["Strg + Mausrad unten", "Zeitleiste größer oder kleiner"],
];

/** What a pressed key means, or null. */
export function keyOf(e: Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "altKey" | "shiftKey">): KeyId | null {
  if (e.altKey) return null;
  const k = (KEYS as readonly Key[]).find((q) => q.key === e.key.toLowerCase() && !!q.ctrl === (e.ctrlKey || e.metaKey) && (q.shift === undefined || q.shift === e.shiftKey));
  return (k?.id as KeyId | undefined) ?? null;
}

/** The help page: tools, mouse and every key, from the tables above. */
export function helpPage(): HTMLDialogElement {
  const rows = (list: readonly (readonly [string, string, string?])[], key = false) => el("table", {}, ...list.map(([a, b, id]) => el("tr", id ? { "data-key": id } : {}, el("td", {}, key ? el("kbd", {}, a) : a), el("td", {}, b))));
  const close = el("button", { type: "submit", class: "go" }, "Schließen (Esc)");
  return el(
    "dialog",
    { id: "help", "aria-label": "Hilfe" },
    el("form", { method: "dialog" }, el("h2", {}, "Hilfe"), close),
    el("h3", {}, "Werkzeuge links"),
    rows(TOOLS.map((t) => [t.name, t.hint] as const)),
    el("h3", {}, "Maus"),
    rows(MOUSE),
    el("h3", {}, "Tasten"),
    rows(KEYS.map((k) => [k.label, k.what, k.id] as const), true),
  );
}
