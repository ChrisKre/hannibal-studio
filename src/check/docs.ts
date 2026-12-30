/**
 * Docs and repo must agree, so that an agent with only a clone is not misled.
 * Checks what can be checked without judgement: links lead to files and sections that exist, the command
 * table in docs/commands.md matches package.json, and every series has a start page. Old docs in docs/history/ describe a build that no longer exists and are skipped.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { headingAnchor, type Issue } from "./content.ts";

const rel = (root: string, p: string) => relative(root, p).split(sep).join("/");

/** The folders in series/, by name. */
const seriesFolders = (root: string): string[] =>
  existsSync(join(root, "series")) ? readdirSync(join(root, "series"), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort() : [];

/** The page an agent opens first in a series. */
const startPage = (series: string): string => `series/${series}/README.md`;

/** Markdown files that describe the present: AGENTS.md, CLAUDE.md, docs/ without docs/history/, .claude/, the start pages of the series. */
export function liveDocs(root: string): string[] {
  const out: string[] = [];
  for (const f of ["AGENTS.md", "CLAUDE.md"]) if (existsSync(join(root, f))) out.push(join(root, f));
  const walk = (dir: string) => {
    if (!existsSync(dir)) return;
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) {
        if (rel(root, p) !== "docs/history") walk(p);
      } else if (e.name.endsWith(".md")) out.push(p);
    }
  };
  walk(join(root, "docs"));
  walk(join(root, ".claude"));
  for (const s of seriesFolders(root)) if (existsSync(join(root, startPage(s)))) out.push(join(root, startPage(s)));
  return out;
}

const noCode = (text: string) => text.replace(/^[ \t]*```[\s\S]*?^[ \t]*```/gm, "");

/** The anchors GitHub gives a page's headings (a repeated heading gets -1, -2, ...) and the ids written by hand. */
export function pageAnchors(markdown: string): Set<string> {
  const out = new Set<string>();
  const text = noCode(markdown);
  for (const m of text.matchAll(/^#{1,6}[ \t]+(.+?)[ \t]*$/gm)) {
    const base = headingAnchor(m[1].replace(/\[([^\]]*)\]\([^)]*\)/g, "$1"));
    let anchor = base;
    for (let n = 1; out.has(anchor); n++) anchor = `${base}-${n}`;
    out.add(anchor);
  }
  for (const m of text.matchAll(/<a\s+(?:id|name)="([^"]+)"/g)) out.add(m[1]);
  return out;
}

/** Every relative link, [text](path#section) or [name]: path#section, leads to a file and a section that exist. */
export function checkLinks(root: string): Issue[] {
  const out: Issue[] = [];
  const known = new Map<string, Set<string>>();
  const anchors = (file: string): Set<string> => {
    if (!known.has(file)) known.set(file, pageAnchors(readFileSync(file, "utf8")));
    return known.get(file)!;
  };
  for (const file of liveDocs(root)) {
    const text = noCode(readFileSync(file, "utf8"));
    const links = [...text.matchAll(/\]\(([^)\s]+)\)/g), ...text.matchAll(/^\[[^\]]+\]:[ \t]+(\S+)/gm)].map((m) => m[1]);
    for (const link of links) {
      if (/^[a-z]+:/i.test(link)) continue;
      const [target, section] = link.split("#", 2);
      const page = target ? join(dirname(file), decodeURIComponent(target)) : file;
      if (!existsSync(page)) out.push({ level: "error", where: rel(root, file), text: `links to ${link}, which does not exist` });
      // The history describes a build that is gone: its pages are not kept in step.
      else if (section && page.endsWith(".md") && !rel(root, page).startsWith("docs/history/") && !anchors(page).has(decodeURIComponent(section)))
        out.push({ level: "error", where: rel(root, file), text: `links to ${link}, but that page has no such section` });
    }
  }
  return out;
}

/** The commands docs/commands.md lists are the scripts package.json has, no more and no fewer. */
export function checkCommands(root: string): Issue[] {
  const page = join(root, "docs", "commands.md");
  const pkg = join(root, "package.json");
  if (!existsSync(page) || !existsSync(pkg)) return [];
  const scripts = Object.keys((JSON.parse(readFileSync(pkg, "utf8")) as { scripts?: Record<string, string> }).scripts ?? {});
  const listed = new Set<string>();
  for (const m of readFileSync(page, "utf8").matchAll(/^\|\s*`npm (?:run )?([a-z-]+)/gm)) listed.add(m[1]);
  const out: Issue[] = [];
  for (const s of scripts) if (!listed.has(s)) out.push({ level: "error", where: "docs/commands.md", text: `the command table lacks \`npm run ${s}\` from package.json` });
  for (const s of listed) if (!scripts.includes(s)) out.push({ level: "error", where: "docs/commands.md", text: `lists \`npm run ${s}\`, which package.json does not have` });
  return out;
}

/** What every start page answers, so that no series is worked on with another one's rules. */
const START_PAGE = ["Story", "Look", "Units and map", "Files", "Not for this series"];

/** Every series has a start page with these headings, and AGENTS.md leads to it. So has the series in the repository's own folders. */
export function checkStartPages(root: string): Issue[] {
  // Only for the whole repository: a series' own folder is checked as a root of its own too (src/cli/studio.ts).
  if (!existsSync(join(root, "AGENTS.md"))) return [];
  const settings = join(root, "data", "series.json");
  const own = existsSync(settings) ? [(JSON.parse(readFileSync(settings, "utf8")) as { id: string }).id] : [];
  const agents = readFileSync(join(root, "AGENTS.md"), "utf8");
  const out: Issue[] = [];
  for (const s of new Set([...own, ...seriesFolders(root)])) {
    const where = startPage(s);
    if (!existsSync(join(root, where))) {
      out.push({ level: "error", where, text: `the series has no start page. It needs the headings: ${START_PAGE.join(", ")} (docs/features/shared-studio/README.md)` });
      continue;
    }
    const has = [...noCode(readFileSync(join(root, where), "utf8")).matchAll(/^##[ \t]+(.+?)[ \t]*$/gm)].map((m) => m[1]);
    const lacks = START_PAGE.filter((h) => !has.includes(h));
    if (lacks.length) out.push({ level: "error", where, text: `the start page lacks: ${lacks.join(", ")}` });
    if (!agents.includes(`](${where})`)) out.push({ level: "error", where: "AGENTS.md", text: `does not lead to ${where}` });
  }
  return out;
}

export const checkDocs = (root: string): Issue[] => [...checkLinks(root), ...checkCommands(root), ...checkStartPages(root)];
