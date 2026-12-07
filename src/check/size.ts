/**
 * The size rule: is a pull request small (merges itself when the check passes) or big (waits for the owner)?
 * Decided by the paths and numbers a pull request changes, so that no agent judges its own pull request.
 * CI runs this file from the base branch, never from the pull request, so a pull request cannot loosen it.
 * See docs/lanes.md and docs/decisions.md (6 December 2026).
 */

/** One changed file, as GitHub's "list pull request files" gives it. */
export interface ChangedFile {
  filename: string;
  status: string; // added | removed | modified | renamed | copied | changed | unchanged
  additions: number;
  deletions: number;
  previous_filename?: string;
}

export interface Size {
  size: "small" | "big";
  reasons: string[];
}

/** Paths whose change always needs the owner: binding rules, the guards and checks, what viewers see. */
const BIG_PATHS: [RegExp, string][] = [
  [/^(AGENTS|CLAUDE)\.md$/, "binding rules"],
  [/^docs\/(decisions|evidence|storytelling|vision)\.md$/, "binding docs"],
  [/^\.claude\//, "agents, hooks, skills or settings"],
  [/^\.githooks\//, "git hooks"],
  [/^\.github\//, "CI, templates or workflows"],
  [/^src\/check\//, "the checks and guards"],
  [/^package(-lock)?\.json$/, "commands or dependencies"],
  [/^content\/(scripts|scenes|checks)\//, "what viewers hear and see, or the owner's checks"],
  [/^content\/episodes\//, "an episode's status: locked and published are the owner's"],
  [/(^|\/)(style|moods)\.ts$/, "the approved map look and moods"],
];

/** More changed lines than this outside content/ and library/ is too large to review well. */
export const MAX_CODE_LINES = 400;
/** More changed facts than this is too large to review well. */
export const MAX_FACTS = 30;

export function classify(files: ChangedFile[]): Size {
  const reasons = new Set<string>();
  let codeLines = 0;
  let facts = 0;
  for (const f of files) {
    for (const path of [f.filename, f.previous_filename].filter((x): x is string => !!x)) {
      for (const [re, why] of BIG_PATHS) if (re.test(path)) reasons.add(`${path}: ${why}`);
    }
    if (/^content\/facts\//.test(f.filename)) {
      facts++;
      if (f.status === "removed") reasons.add(`${f.filename}: a fact is withdrawn`);
    }
    if (!/^(content|library)\//.test(f.filename)) codeLines += f.additions + f.deletions;
  }
  if (codeLines > MAX_CODE_LINES) reasons.add(`${codeLines} changed lines outside content/ and library/ (more than ${MAX_CODE_LINES}): split it`);
  if (facts > MAX_FACTS) reasons.add(`${facts} facts changed (more than ${MAX_FACTS}): split it`);
  return { size: reasons.size ? "big" : "small", reasons: [...reasons] };
}
