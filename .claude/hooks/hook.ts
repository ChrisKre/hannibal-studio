/**
 * Claude Code hooks. One script, three moments:
 *   before-edit   Edit/Write/MultiEdit: refuse changes to the owner's checks and to locked objects
 *   before-bash   Bash/PowerShell: a speed bump for the same, through the shell
 *   after-edit    Edit/Write/MultiEdit: run the check for the changed file
 * Exit code 2 blocks the tool (before) or shows the problems to the assistant (after).
 * The same rules run again in `npm run check` and in .githooks/pre-commit, because hooks can be bypassed.
 */
import { existsSync, readFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { inSeries, refuseCommand, refuseEdit } from "../../src/check/guard.ts";

interface Input {
  cwd?: string;
  tool_name?: string;
  tool_input?: {
    file_path?: string;
    content?: string;
    old_string?: string;
    new_string?: string;
    replace_all?: boolean;
    edits?: { old_string: string; new_string: string; replace_all?: boolean }[];
    command?: string;
  };
}

const mode = process.argv[2];
const input = JSON.parse(readFileSync(0, "utf8") || "{}") as Input;
const root = resolve(process.env.CLAUDE_PROJECT_DIR ?? input.cwd ?? process.cwd());
const t = input.tool_input ?? {};

const block = (why: string): never => {
  process.stderr.write(`${why}\n`);
  process.exit(2);
};

function apply(text: string, oldS: string, newS: string, all?: boolean): string {
  if (!text.includes(oldS)) return text;
  return all ? text.split(oldS).join(newS) : text.replace(oldS, () => newS);
}

if (mode === "before-bash") {
  const why = refuseCommand(t.command ?? "");
  if (why) block(why);
} else if (mode === "before-edit" || mode === "after-edit") {
  if (!t.file_path) process.exit(0);
  const abs = resolve(root, t.file_path);
  const rel = relative(root, abs).split("\\").join("/");
  if (rel.startsWith("..")) process.exit(0);
  if (mode === "before-edit") {
    const before = existsSync(abs) ? readFileSync(abs, "utf8") : undefined;
    let after: string;
    if (input.tool_name === "Write") after = t.content ?? "";
    else if (input.tool_name === "MultiEdit") after = (t.edits ?? []).reduce((s, e) => apply(s, e.old_string, e.new_string, e.replace_all), before ?? "");
    else after = apply(before ?? "", t.old_string ?? "", t.new_string ?? "", t.replace_all);
    const why = refuseEdit(rel, before, after);
    if (why) block(why);
  } else if (/^(content|library)\//.test(inSeries(rel))) {
    // A file of another series is checked by that series' settings, which are read on import.
    const path = inSeries(rel);
    const home = resolve(root, rel.slice(0, rel.length - path.length));
    if (home !== root) process.env.HANNIBAL_ROOT = home;
    const { checkProject } = await import("../../src/check/content.ts");
    // A changed source or passage can lapse the facts that use it, so library and sources are checked whole.
    const whole = path.startsWith("library/") || path.startsWith("content/sources/");
    const issues = checkProject(home, whole ? undefined : [path]);
    if (issues.length) block(issues.map((i) => `${i.level} ${i.where}: ${i.text}`).join("\n"));
  }
}
process.exit(0);
