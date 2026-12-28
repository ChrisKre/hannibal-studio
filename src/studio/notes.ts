/**
 * Notes for the agent (docs/features/scene-editor/formats.md, "Notes for the agent"): what the owner writes at a spot, in a
 * scene or on the campaign map. One format for both. They live in content/notes/, one file for each scene or map.
 *
 * With them, for the map, what the owner chose the viewer to see of a city (`shows`): the same words as `cities` in a scene.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { branchName, commitBeside, type Kept, offer, run, type Run } from "./keep.ts";
import { noteProblems, type Notebook } from "./note-format.ts";

export const notesFile = (root: string, where: string) => join(root, "content", "notes", `${where.replace("/", "~")}.json`);

export function readNotes(root: string, where: string): Notebook {
  const f = notesFile(root, where);
  return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as Notebook) : { in: where, notes: [] };
}
export function allNotes(root: string): Notebook[] {
  const dir = join(root, "content", "notes");
  return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as Notebook) : [];
}
export function writeNotes(root: string, book: Notebook): void {
  const wrong = noteProblems(book);
  if (wrong.length) throw new Error(wrong.join("; "));
  mkdirSync(join(root, "content", "notes"), { recursive: true });
  writeFileSync(notesFile(root, book.in), JSON.stringify(book, null, 2) + "\n");
}

/** `studio -- notes`: what waits for the agent, one block each. Drafts are the owner's and are only counted. */
export function noteLines(books: readonly Notebook[]): string[] {
  const out: string[] = [];
  for (const b of books) {
    for (const n of b.notes.filter((x) => x.state === "sent")) out.push(`${b.in} ${n.id}  on ${n.on}  when ${n.when}${n.spot ? `  at ${n.spot.at.join(", ")} m on ${n.spot.stage}` : ""}`, `  ${n.text.replaceAll("\n", "\n  ")}`);
    for (const s of b.shows ?? []) out.push(`${b.in}  the owner wants ${Object.entries(s.show).map(([c, how]) => `${c} ${how}`).join(", ")} from ${s.after} on`);
    const drafts = b.notes.filter((x) => x.state === "draft").length;
    if (drafts) out.push(`${b.in}: ${drafts} not sent yet`);
  }
  return out.length ? out : ["No notes wait for the agent."];
}

/** The notes as a pull request of their own, so that the agent finds them on `main`. */
export function handIn(root: string, where: string, opts: { git?: Run; push?: boolean; pr?: boolean } = {}): Omit<Kept, "scenes" | "corrections"> {
  const git = opts.git ?? run(root);
  const branch = branchName(git, [`notes-${where.replace("/", "-")}`], new Date().toISOString().slice(0, 10));
  const title = `Notes for the agent: ${where}`;
  const text = noteLines([readNotes(root, where)]).join("\n");
  const commit = commitBeside(git, root, branch, [`content/notes/${where.replace("/", "~")}.json`], `${title}\n\n${text}\n`);
  return { branch, commit, ...offer(git, branch, title, `${text}\n\nWritten in the studio (\`npm run studio\`). Part of #553`, opts) };
}

export const noteFileProblems = (root: string) => allNotes(root).flatMap((b) => noteProblems(b).map((text) => ({ level: "error" as const, where: `notes/${b.in}`, text })));
