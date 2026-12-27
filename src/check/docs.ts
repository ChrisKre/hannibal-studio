/**
 * Docs and repo must agree, so that an agent with only a clone is not misled.
 * Checks what can be checked without judgement: links lead to files and sections that exist, and the command
 * table in docs/commands.md matches package.json. Old docs in docs/history/ describe a build that no longer exists and are skipped.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { headingAnchor, type Issue } from "./content.ts";

const rel = (root: string, p: string) => relative(root, p).split(sep).join("/");

/** Markdown files that describe the present: AGENTS.md, CLAUDE.md, docs/ without docs/history/, .claude/. */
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

export const checkDocs = (root: string): Issue[] => [...checkLinks(root), ...checkCommands(root)];
