/**
 * What changed since the session began, thing by thing, and the agent's takes (#399): each is shown before and after in
 * the picture at the same second, and kept or put back by itself. The commands behind it are those of the command line
 * (`changes`, `reject`, `takes`, `pick`: src/studio/takes.ts).
 */
import type { SceneFile } from "../scene/model.ts";
import { german } from "../studio/german.ts";
import { button, el } from "./dom.ts";

export interface Change {
  scene: string;
  object: string;
  how: "added" | "removed" | "changed";
  by: string[];
  locked: boolean;
}
interface TakeSet {
  set: string;
  takes: { label: string; note: string; seconds: number[]; errors: string[]; warnings: string[]; objects: Pick<Change, "scene" | "object" | "how">[] }[];
}
export interface ChangeHooks {
  nameOf(object: string): string;
  /** Goes to the thing and shows its settings. */
  go(object: string): void;
  /** Shows another version of the scene in the picture, or with null the scene as it is. */
  compare(label: string | null, file?: SceneFile): Promise<void>;
  act(path: string, payload: unknown): Promise<unknown>;
  seek(second: number): void;
  say(what: string): void;
}

const HOW: Record<Change["how"], string> = { added: "neu", removed: "entfernt", changed: "geändert" };
const WHO: Record<string, string> = { owner: "von dir", agent: "vom Agenten", outside: "außerhalb des Editors" };

export function mountChanges(scene: string, panel: HTMLElement, hooks: ChangeHooks) {
  let changes: Change[] = [];
  let sets: TakeSet[] = [];
  /** What the owner has looked at and lets stand, until the page is closed. */
  const fine = new Set<string>();
  let comparing: string | null = null;

  const get = async <T>(url: string): Promise<T> => {
    const r = await fetch(url);
    const a = (await r.json()) as T & { refused?: string };
    if (!r.ok) throw new Error(a.refused ?? `Antwort ${r.status}`);
    return a;
  };
  /** A button that shows a version while it is on. */
  const show = (text: string, key: string, label: string, url: string, title: string, second?: number) =>
    button(comparing === key ? `✓ ${text}` : text, async () => {
      if (comparing === key) return api.end();
      try {
        const file = await get<SceneFile>(url);
        await hooks.compare(label, file);
        if (second !== undefined) hooks.seek(second);
        comparing = key;
      } catch (e) {
        hooks.say(`Der Vergleich lässt sich nicht zeigen. ${german((e as Error).message)}`);
      }
      draw();
    }, { title, "aria-pressed": String(comparing === key) });

  const changeCard = (c: Change) => {
    const key = `${c.scene}:${c.object}`;
    const mine = c.scene === scene;
    const name = mine ? hooks.nameOf(c.object) : `${c.object} (${c.scene})`;
    const agents = c.by.some((w) => w !== "owner");
    return el(
      "div",
      { class: `card${agents && !fine.has(key) ? " on" : ""}`, "data-change": key },
      mine && c.object.includes("/") ? button(name, () => hooks.go(c.object), { class: "link" }) : el("b", {}, name),
      el("div", { class: "dim" }, `${HOW[c.how]} ${c.by.map((w) => WHO[w] ?? w).join(" und ")}${c.locked && agents ? " · Achtung, das hattest du gesperrt" : ""}`),
      el(
        "div",
        { class: "row" },
        ...(mine ? [show("Vorher zeigen", key, `Vorher: ${name}`, `/session/before?scene=${encodeURIComponent(scene)}&object=${encodeURIComponent(c.object)}`, "Dieselbe Sekunde, aber dieses Ding so, wie es zu Beginn der Sitzung war")] : []),
        ...(agents ? [button(fine.has(key) ? "✓ Bleibt" : "Bleibt", () => ((fine.has(key) ? fine.delete(key) : fine.add(key)), draw()))] : []),
        button(agents ? "Ablehnen" : "Zurücksetzen", () => void hooks.act("/session/reject", { keys: [key] }), { title: "Wieder so, wie es zu Beginn der Sitzung war. Strg+Z nimmt das zurück" }),
      ),
    );
  };
  const takeCard = (s: TakeSet) => {
    const objects = [...new Map(s.takes.flatMap((t) => t.objects.map((o) => [`${o.scene}:${o.object}`, o] as const)))];
    const good = s.takes.filter((t) => !t.errors.length);
    const picks = new Map(objects.map(([key, o]) => {
      const pick = el("select", { "aria-label": `Fassung für ${hooks.nameOf(o.object)}`, "data-pick": key }, el("option", { value: "" }, "wie jetzt"), ...good.filter((t) => t.objects.some((q) => `${q.scene}:${q.object}` === key)).map((t) => el("option", { value: t.label }, `Vorschlag ${t.label}`)));
      return [key, { pick, o }] as const;
    }));
    return el(
      "div",
      { class: "card on", "data-set": s.set },
      el("b", {}, "Vorschläge des Agenten"),
      ...s.takes.map((t) => el("div", { class: "take" }, el("div", {}, `${t.label}: ${t.note}`), ...(t.errors.length ? [el("div", { class: "bad" }, t.errors.map(german).join(" · "))] : [el("div", { class: "row" }, show(`${t.label} zeigen`, `${s.set}/${t.label}`, `Vorschlag ${t.label}`, `/takes/scene?scene=${encodeURIComponent(scene)}&set=${encodeURIComponent(s.set)}&label=${t.label}`, "Im Bild ansehen; noch einmal drücken zeigt die Szene, wie sie ist", t.seconds[0]))]))),
      ...[...picks.values()].map(({ pick, o }) => el("label", { class: "f" }, el("span", {}, o.scene === scene ? hooks.nameOf(o.object) : `${o.object} (${o.scene})`), pick)),
      ...(good.length ? [el("div", { class: "row" }, button("Auswahl übernehmen", () => {
        const chosen = Object.fromEntries([...picks].filter(([, { pick }]) => pick.value).map(([key, { pick }]) => [key, pick.value]));
        if (!Object.keys(chosen).length) return hooks.say("Wähl erst für mindestens ein Ding einen Vorschlag.");
        void hooks.act("/session/pick", { set: s.set, picks: chosen });
      }, { class: "go" }))] : []),
    );
  };
  const draw = () => {
    const kids = [...changes.map(changeCard), ...sets.map(takeCard)];
    panel.replaceChildren(...(kids.length ? kids : [el("p", { class: "dim" }, "Seit Beginn der Sitzung ist nichts geändert, und der Agent hat keine Vorschläge.")]));
  };
  const api = {
    async load() {
      try {
        const [a, b] = await Promise.all([get<{ changes: Change[] }>("/session/changes"), get<{ sets: TakeSet[] }>(`/takes?scene=${encodeURIComponent(scene)}`)]);
        [changes, sets] = [a.changes, b.sets];
      } catch {
        // The page says elsewhere that the studio is silent.
      }
      draw();
    },
    /** Back to the scene as it is. */
    end() {
      if (comparing === null) return;
      comparing = null;
      void hooks.compare(null);
      draw();
    },
    count: () => changes.length,
  };
  return api;
}
