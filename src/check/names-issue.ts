/**
 * Every pull request names its issue (docs/lanes.md, decided 27 December 2026): work that belongs to no issue is work
 * nobody can find again. CI refuses one that names none. The scheduled routines are the exception: their label
 * `routine` says where they come from. Like the size rule, CI runs this file from the base branch.
 */

export interface PullRequest {
  number: number;
  body: string | null;
  labels: { name: string }[];
}

/** An issue as `#12`, or as its address in this repository. A number beside a word ("PR #12", "pull/12") is none. */
const ISSUE = /(?:^|[^\w/&#])#(\d+)\b|\/issues\/(\d+)\b/g;

/** What is wrong, or nothing. */
export function missingIssue(pr: PullRequest): string | undefined {
  if (pr.labels.some((l) => l.name === "routine")) return undefined;
  // What a comment in the template says is not the author's word.
  const body = (pr.body ?? "").replace(/<!--[\s\S]*?-->/g, "").replace(/\b(?:PR|pull request)\s+#\d+/gi, "");
  for (const m of body.matchAll(ISSUE)) if (Number(m[1] ?? m[2]) !== pr.number) return undefined;
  return "This pull request names no issue. Write `Closes #N`, or `Part of #N` when the issue goes on, under Story. If there is no issue yet, create one first.";
}
