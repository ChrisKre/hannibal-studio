/**
 * Where the notes and choices of the map preview are kept: in the repository through the studio's server, or, on the
 * published page, in the page's own store. The page itself knows only this.
 */
import { type Notebook, noteStep, type NoteStep } from "../studio/note-format.ts";

export interface Store {
  read(): Promise<Notebook>;
  /** Does the step and gives the notebook after it; sending also says where the notes went. */
  step(s: NoteStep): Promise<{ book: Notebook; said?: string }>;
}

const WHERE = "map/campaign";

/** The studio's server: content/notes/map~campaign.json; sending makes the pull request. */
export function serverStore(): Store {
  const ask = async (init?: RequestInit) => {
    const r = await fetch(`/notes?in=${WHERE}`, init);
    const a = (await r.json()) as { book: Notebook; refused?: string; sent?: { branch: string; url: string | null; problems: string[] } };
    if (!r.ok) throw new Error(a.refused ?? `Antwort ${r.status}`);
    return a;
  };
  return {
    read: async () => (await ask()).book,
    step: async (s) => {
      const { book, sent } = await ask({ method: "POST", body: JSON.stringify(s) });
      return { book, ...(sent ? { said: sent.url ? `Geschickt: ${sent.url}` : `Liegt im Branch ${sent.branch}, ist aber nicht hochgeladen: ${sent.problems.join("; ")}` } : {}) };
    },
  };
}

/** The published page's store, as far as it is used here. */
interface Docs {
  doc(path: string): { get(): Promise<{ exists: boolean; data(): unknown; metadata?: { fromCache?: boolean } }>; set(data: unknown): Promise<unknown> };
}
/** The published page: the whole notebook in one document, which the agent reads from there. */
export function pageStore(docs: Docs): Store {
  const doc = docs.doc("notes/campaign");
  const read = async (): Promise<Notebook> => {
    const got = await doc.get();
    if (got.exists) return got.data() as Notebook;
    // Nothing found while offline does not mean nothing is there: writing now could wipe the notes.
    if (got.metadata?.fromCache) throw new Error("keine Verbindung");
    return { in: WHERE, notes: [] };
  };
  return {
    read,
    step: async (s) => {
      const book = noteStep(await read(), s);
      await doc.set(book);
      return { book, ...("send" in s ? { said: "Vorgemerkt. Sag im Chat Bescheid, dann liest der Agent die Notizen." } : {}) };
    },
  };
}
