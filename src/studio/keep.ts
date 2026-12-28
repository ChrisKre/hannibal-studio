/**
 * Keep (#248): a session's touched scenes become one commit on a branch `edit/SCENE-DATE`, pushed and offered as a pull
 * request; the session ends. Nothing reaches `main` otherwise.
 *
 * The commit is made beside the owner's checkout, not in it: from HEAD's tree with the scene files as they are now, in
 * a separate index, so the checked-out branch and any other changes stay as they were. The kept scene files are then
 * staged in the checkout, so that pulling `main` once the pull request is merged goes through without a complaint
 * about local changes (the staged files equal what arrives).
 */
import { spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Entry, Studio } from "./journal.ts";
import { Refused } from "./ops.ts";
import { recordCorrections } from "./corrections.ts";

/** Runs git (or gh) in the root; throws with its words when it fails. */
export type Run = (cmd: string, args: string[], opts?: { input?: string; env?: Record<string, string> }) => string;

export const run =
  (root: string): Run =>
  (cmd, args, opts = {}) => {
    const r = spawnSync(cmd, args, { cwd: root, input: opts.input, encoding: "utf8", env: { ...process.env, ...opts.env } });
    if (r.error) throw new Refused(`${cmd} ${args[0]}: ${r.error.message}`);
    if (r.status !== 0) throw new Refused(`${cmd} ${args.join(" ")}: ${(r.stderr || r.stdout).trim()}`);
    return r.stdout.trim();
  };

export interface Kept {
  branch: string;
  commit: string;
  scenes: string[];
  /** Pushed to origin. */
  pushed: boolean;
  /** The pull request, or the page that opens one when `gh` could not. */
  url: string | null;
  /** The owner's corrections recorded for the scene designer with this keep (#260), in content/corrections/. */
  corrections: number;
  /** What did not work after the commit (push, pull request), in words; the branch is made all the same. */
  problems: string[];
}

/** The commit message: one line per step, oldest first, the owner's words where he gave them. */
export function keepMessage(scenes: string[], entries: Entry[]): string {
  const step = (e: Entry) => `- ${e.who}: ${e.op.op}${"target" in e.op ? ` ${e.op.target}` : ""} (${e.op.scene})${e.note ? `: ${e.note}` : ""}`;
  return `Editor: ${scenes.join(", ")}, ${entries.length} ${entries.length === 1 ? "step" : "steps"} by hand\n\n${entries.map(step).join("\n")}\n`;
}

/** The branch for a session: `edit/SCENE-DATE`, with -2, -3 … when that name is taken. */
export function branchName(git: Run, scenes: string[], date: string): string {
  const base = `edit/${scenes.length === 1 ? scenes[0] : `${scenes[0]}-and-${scenes.length - 1}`}-${date}`;
  const taken = (b: string) => {
    try {
      git("git", ["rev-parse", "--verify", "--quiet", `refs/heads/${b}`]);
      return true;
    } catch {
      return false;
    }
  };
  let name = base;
  for (let i = 2; taken(name); i++) name = `${base}-${i}`;
  return name;
}

/** Commits files as they are now on a new branch from HEAD, in an index of its own: the checkout stays as it was. */
export function commitBeside(git: Run, root: string, branch: string, files: readonly string[], message: string): string {
  const index = join(tmpdir(), `studio-keep-${process.pid}-${Date.now()}.index`);
  try {
    const env = { GIT_INDEX_FILE: index };
    git("git", ["read-tree", "HEAD"], { env });
    for (const f of files) {
      const blob = git("git", ["hash-object", "-w", "--path", f, join(root, f)]);
      git("git", ["update-index", "--add", "--cacheinfo", `100644,${blob},${f}`], { env });
    }
    const tree = git("git", ["write-tree"], { env });
    const commit = git("git", ["commit-tree", tree, "-p", "HEAD", "-F", "-"], { input: message, env });
    git("git", ["update-ref", `refs/heads/${branch}`, commit]);
    return commit;
  } finally {
    rmSync(index, { force: true });
  }
}

/** Pushes a branch and opens its pull request; what does not work is said in `problems`, and the branch is there all the same. */
export function offer(git: Run, branch: string, title: string, body: string, opts: { push?: boolean; pr?: boolean } = {}): Pick<Kept, "pushed" | "url" | "problems"> {
  const problems: string[] = [];
  let pushed = false;
  let url: string | null = null;
  if (opts.push ?? true) {
    try {
      git("git", ["push", "-u", "origin", `${branch}:${branch}`]);
      pushed = true;
    } catch (e) {
      problems.push(`push: ${(e as Error).message}`);
    }
  }
  if (pushed && (opts.pr ?? true)) {
    try {
      url = git("gh", ["pr", "create", "--head", branch, "--base", "main", "--title", title, "--body", body]);
    } catch (e) {
      problems.push(`pull request: ${(e as Error).message}`);
      try {
        const remote = git("git", ["remote", "get-url", "origin"]);
        const m = /github\.com[:/](.+?)(\.git)?$/.exec(remote);
        if (m) url = `https://github.com/${m[1]}/compare/main...${branch}?expand=1`;
      } catch {
        // No remote to name: the branch is there all the same.
      }
    }
  }
  return { pushed, url, problems };
}

export function keep(studio: Studio, opts: { push?: boolean; pr?: boolean; git?: Run; date?: string; why?: string } = {}): Kept {
  if (!studio.open()) throw new Refused("no session to keep");
  const outside = studio.changedOutside();
  if (outside.length) throw new Refused(`changed outside the session: ${outside.join(", ")}. Look at them first, or discard`);
  const git = opts.git ?? run(studio.root);
  const snap = studio.snapshot();
  const entries = studio.history();
  const files = Object.entries(snap.files).filter(([, s]) => s.current !== s.sha256);
  if (!entries.length || !files.length) {
    // Every step was undone: nothing to keep, and the files are as they began.
    studio.end();
    throw new Refused("nothing changed in this session; it is closed");
  }
  const scenes = files.map(([id]) => id).sort();
  const branch = branchName(git, scenes, opts.date ?? new Date().toISOString().slice(0, 10));
  // The owner's corrections teach the scene designer (#260): recorded beside the scenes, in the same commit.
  const fixes = recordCorrections(studio.root, studio, opts.why);
  const extra = [...new Set(fixes.map((c) => `content/corrections/${c.brief}.json`))];
  const said = fixes.length ? `\n${fixes.length} correction${fixes.length === 1 ? "" : "s"} recorded for the scene designer (${extra.join(", ")}).\n` : "";
  const commit = commitBeside(git, studio.root, branch, [...files.map(([, s]) => s.file), ...extra], keepMessage(scenes, entries) + said);
  git("git", ["add", "--", ...files.map(([, s]) => s.file), ...extra]);
  studio.end();
  const title = keepMessage(scenes, entries).split("\n")[0]!;
  const { pushed, url, problems } = offer(git, branch, title, `${keepMessage(scenes, entries)}\nMade in the editor (\`npm run studio\`).`, opts);
  return { branch, commit, scenes, pushed, url, corrections: fixes.length, problems };
}
