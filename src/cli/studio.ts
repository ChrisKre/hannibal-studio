/**
 * The studio's command line.
 *
 *   node src/cli/studio.ts check [FILE…]   the evidence rules, for everything or the given files
 *   node src/cli/studio.ts status          current step, open questions, what is not yet checked
 *   node src/cli/studio.ts sign FACT       the owner marks a fact as checked (needs a terminal)
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { checkProject, type Fact, type Issue, Project, type Source } from "../check/content.ts";
import { rebuild } from "../library/fetch.ts";

const ROOT = process.env.HANNIBAL_ROOT ? resolve(process.env.HANNIBAL_ROOT) : resolve(dirname(fileURLToPath(import.meta.url)), "../..");

function report(issues: Issue[]): number {
  for (const i of issues) console.log(`${i.level === "error" ? "error  " : "warning"} ${i.where}: ${i.text}`);
  const errors = issues.filter((i) => i.level === "error").length;
  const warnings = issues.length - errors;
  console.log(errors || warnings ? `${errors} errors, ${warnings} warnings` : "All content passes.");
  return errors ? 1 : 0;
}

/** A section of a markdown file, from its heading to the next of the same depth. */
function section(file: string, heading: string): string | undefined {
  if (!existsSync(file)) return undefined;
  const lines = readFileSync(file, "utf8").split(/\r?\n/);
  const start = lines.findIndex((l) => l.trim() === heading);
  if (start < 0) return undefined;
  const depth = heading.match(/^#+/)![0].length;
  const end = lines.findIndex((l, i) => i > start && new RegExp(`^#{1,${depth}} `).test(l));
  return lines.slice(start + 1, end < 0 ? undefined : end).join("\n").trim();
}

function status(): number {
  const plan = join(ROOT, "docs", "plan.md");
  const step = existsSync(plan) ? readFileSync(plan, "utf8").match(/^\*\*Current step:\*\*\s*(.+)$/m)?.[1] : undefined;
  console.log(`Current step: ${step ?? "(docs/plan.md names none)"}`);
  const open = section(join(ROOT, "docs", "handover.md"), "## Open questions");
  console.log(`\nOpen questions:\n${open ?? "(none listed in docs/handover.md)"}`);
  const p = new Project(ROOT);
  const facts = p.ids("facts");
  const by = new Map<string, string[]>();
  for (const id of facts) {
    const f = p.read<Fact>("facts", id)!;
    const s = p.isChecked(id) ? "checked" : String(f.status);
    by.set(s, [...(by.get(s) ?? []), id]);
  }
  const unchecked = facts.filter((id) => !p.isChecked(id));
  console.log(`\nFacts: ${facts.length}, checked by the owner: ${facts.length - unchecked.length}`);
  for (const [s, ids] of by) if (s !== "checked") console.log(`  ${s}: ${ids.length}${ids.length <= 12 ? ` (${ids.join(", ")})` : ""}`);
  const missing = p.ids("sources").filter((id) => p.passageText(id) === undefined);
  if (missing.length) console.log(`Sources without their text: ${missing.join(", ")}`);
  const errors = checkProject(ROOT).filter((i) => i.level === "error").length;
  if (errors) console.log(`\n${errors} errors in content. Run: npm run check`);
  return 0;
}

async function sign(id: string | undefined): Promise<number> {
  if (!id) return fail("Name the fact: npm run sign -- FACT");
  if (!process.stdin.isTTY || !process.stdout.isTTY) return fail("sign needs the owner's own terminal, and refuses to run without one.");
  const p = new Project(ROOT);
  const f = p.read<Fact>("facts", id);
  if (!f) return fail(`There is no fact called "${id}".`);
  const hash = p.factHash(f);
  if (!hash) return fail("A check without a source text is refused. Bring the text into the library first.");
  console.log(`\nCLAIM   ${f.claim}\nSTATUS  ${f.status}\n`);
  for (const s of f.sources ?? []) {
    const src = p.read<Source>("sources", s.source)!;
    console.log(`── ${src.document} ${src.passage}${s.words ? `\nWORDS   "${s.words}"` : ""}\n${p.passageText(s.source)!.trim()}\n`);
  }
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(`Have you compared this claim with these passages yourself? Type the fact's name to sign: `);
  rl.close();
  if (answer.trim() !== id) return fail("Not signed.");
  const file = join(ROOT, "content", "checks", `${id}.json`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify({ fact: id, hash, date: new Date().toISOString().slice(0, 10) }, null, 2)}\n`);
  console.log(`Signed: content/checks/${id}.json. It lapses when the claim, its words or its passage change.`);
  return 0;
}

function fail(text: string): number {
  console.error(text);
  return 1;
}

/** `library rebuild [DOC…] [--offline]`: passages of free documents, again from their recorded downloads. */
async function library(args: string[]): Promise<number> {
  const [sub, ...more] = args;
  if (sub !== "rebuild") return fail("Usage: library rebuild [DOC…] [--offline]");
  const offline = more.includes("--offline");
  const free = join(ROOT, "library", "free");
  const docs = more.filter((a) => !a.startsWith("--"));
  const all = existsSync(free) ? readdirSync(free, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name) : [];
  let code = 0;
  for (const doc of docs.length ? docs : all) {
    try {
      console.log(await rebuild(ROOT, doc, { offline }));
    } catch (e) {
      console.error((e as Error).message);
      code = 1;
    }
  }
  return code;
}

const [cmd, ...rest] = process.argv.slice(2);
const code =
  cmd === "check" ? report(checkProject(ROOT, rest.length ? rest : undefined))
  : cmd === "status" ? status()
  : cmd === "sign" ? await sign(rest[0])
  : cmd === "library" ? await library(rest)
  : fail("Commands: check [FILE…], status, sign FACT, library rebuild [DOC…]");
process.exit(code);
