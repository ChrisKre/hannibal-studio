/**
 * Docs and repo must agree, so that an agent with only a clone is not misled.
 * Checks what can be checked without judgement: links between files resolve, and the command table in AGENTS.md
 * matches package.json. Old docs in docs/history/ describe a build that no longer exists and are skipped.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import type { Issue } from "./content.ts";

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

/** Every relative link [text](path) points to a file or folder that exists. Anchors and web links are not followed. */
export function checkLinks(root: string): Issue[] {
  const out: Issue[] = [];
  for (const file of liveDocs(root)) {
    const text = readFileSync(file, "utf8").replace(/```[\s\S]*?```/g, "");
    for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = m[1].split("#")[0];
      if (!target || /^[a-z]+:/i.test(target)) continue;
      if (!existsSync(join(dirname(file), decodeURIComponent(target))))
        out.push({ level: "error", where: rel(root, file), text: `links to ${m[1]}, which does not exist` });
    }
  }
  return out;
}

/** The commands AGENTS.md lists are the scripts package.json has, no more and no fewer. */
export function checkCommands(root: string): Issue[] {
  const agents = join(root, "AGENTS.md");
  const pkg = join(root, "package.json");
  if (!existsSync(agents) || !existsSync(pkg)) return [];
  const scripts = Object.keys((JSON.parse(readFileSync(pkg, "utf8")) as { scripts?: Record<string, string> }).scripts ?? {});
  const listed = new Set<string>();
  for (const m of readFileSync(agents, "utf8").matchAll(/^\|\s*`npm (?:run )?([a-z-]+)/gm)) listed.add(m[1]);
  const out: Issue[] = [];
  for (const s of scripts) if (!listed.has(s)) out.push({ level: "error", where: "AGENTS.md", text: `the command table lacks \`npm run ${s}\` from package.json` });
  for (const s of listed) if (!scripts.includes(s)) out.push({ level: "error", where: "AGENTS.md", text: `lists \`npm run ${s}\`, which package.json does not have` });
  return out;
}

export const checkDocs = (root: string): Issue[] => [...checkLinks(root), ...checkCommands(root)];
