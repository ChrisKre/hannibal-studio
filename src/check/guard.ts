/**
 * What an assistant may not change: the owner's checks, and objects the owner locked.
 * The editing hook asks this before an edit is made. `studio check` and the pre-commit hook repeat what can be
 * repeated without knowing who made a change.
 */

/** A path as its own series sees it: `series/NAME/` before it changes no rule (docs/features/shared-studio/README.md). */
export const inSeries = (rel: string): string => rel.replace(/^series\/[^/]+\//, "");
/** Paths relative to the project root, with forward slashes. */
export const isChecksPath = (rel: string): boolean => /^content\/checks(\/|$)/.test(inSeries(rel));

/** Every object marked `"locked": true`, by its id, or by where it sits if it has none. */
export function lockedObjects(doc: unknown): Map<string, string> {
  const out = new Map<string, string>();
  const walk = (v: unknown, path: string) => {
    if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}/${i}`));
    else if (v && typeof v === "object") {
      const o = v as Record<string, unknown>;
      if (o.locked === true) out.set(typeof o.id === "string" ? `id:${o.id}` : path, JSON.stringify(o));
      for (const [k, x] of Object.entries(o)) walk(x, `${path}/${k}`);
    }
  };
  walk(doc, "");
  return out;
}

const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;
const CHECKED = /"status"\s*:\s*"checked"/g;

/** Why this edit must not happen, or undefined if it may. `before` is undefined for a new file. */
export function refuseEdit(path: string, before: string | undefined, after: string): string | undefined {
  const rel = inSeries(path);
  if (isChecksPath(rel)) return "content/checks/ belongs to the owner. Only `npm run sign` writes there, from the owner's own terminal.";
  if (/^content\/releases(\/|$)/.test(rel)) return "content/releases/ holds the owner's releases of element looks and sounds. Only `npm run release` writes there, from the owner's own terminal.";
  if (/^content\/verdicts(\/|$)/.test(rel)) return "content/verdicts/ holds the fact-verifier's judgements. Only `npm run verdict` writes there, from the verifier's own report.";
  if (/^content\/reviews(\/|$)/.test(rel)) return "content/reviews/ holds the fact-checker's reviews of scripts. Only `npm run review` writes there, from the checker's own report.";
  if (!rel.startsWith("content/")) return undefined;
  if (count(after, CHECKED) > count(before ?? "", CHECKED)) return 'Only the owner sets "checked", with `npm run sign`. Never set it for them.';
  if (before === undefined) return undefined;
  let a: unknown, b: unknown;
  try {
    b = JSON.parse(before);
  } catch {
    return undefined;
  }
  try {
    a = JSON.parse(after);
  } catch {
    // A broken file is caught by the check after the edit. But a locked object must not be lost on the way.
    return lockedObjects(b).size ? "This file holds locked objects, and the edit would leave it unreadable." : undefined;
  }
  const was = lockedObjects(b);
  const now = lockedObjects(a);
  for (const [key, value] of was) {
    if (!now.has(key)) return `The locked object ${key} would be removed or unlocked. Locked objects belong to the owner.`;
    if (now.get(key) !== value) return `The locked object ${key} would change. Locked objects belong to the owner.`;
  }
  return undefined;
}

/** A `git push` whose destination is main or master, by name or as refs/heads/…, in any part of a command line. */
export function pushesToMain(command: string): boolean {
  for (const part of command.split(/&&|\|\||;|\|/)) {
    const m = part.match(/\bgit\s+(?:-\S+\s+)*push\b(.*)$/);
    if (!m) continue;
    const words = m[1].trim().split(/\s+/).filter((w) => w && !w.startsWith("-"));
    // words[0] is the remote; the rest are refspecs. A refspec's destination is after its colon.
    for (const spec of words.slice(1)) {
      const dest = spec.replace(/^\+/, "").split(":").pop()!.replace(/^refs\/heads\//, "");
      if (dest === "main" || dest === "master") return true;
    }
  }
  return false;
}

/** Shell commands that reach for the owner's checks. This is a speed bump; the real guard is `sign`'s terminal and the hash. */
export function refuseCommand(command: string): string | undefined {
  if (/content[\\/]+checks/.test(command)) return "content/checks/ belongs to the owner. Do not write there through the shell.";
  if (/content[\\/]+verdicts/.test(command)) return "content/verdicts/ is written only by `npm run verdict`, from the fact-verifier's report.";
  if (/content[\\/]+reviews/.test(command)) return "content/reviews/ is written only by `npm run review`, from the fact-checker's report.";
  if (/\b(npm\s+run\s+sign|studio(\.ts)?\s+(--series[\s=]+\S+\s+)?sign)\b/.test(command)) return "`sign` is the owner's command. Ask the owner to run it.";
  if (/content[\\/]+releases/.test(command)) return "content/releases/ belongs to the owner. Only `npm run release` writes there.";
  if (/\b(npm\s+run\s+release|studio(\.ts)?\s+(--series[\s=]+\S+\s+)?release)\b/.test(command)) return "`release` is the owner's command. Ask the owner to run it.";
  if (/--no-verify\b/.test(command)) return "Do not skip the commit checks.";
  if (pushesToMain(command)) return "Never push to main. Push your branch and open a pull request (docs/lanes.md).";
  if (/\bgh\s+pr\s+merge\b/.test(command) || /pulls\/\d+\/merge\b/.test(command) || /repos\/[^\s/]+\/[^\s/]+\/merges\b/.test(command))
    return "Only the owner merges, or CI for small and routine pull requests. Do not merge yourself.";
  return undefined;
}
