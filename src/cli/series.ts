/**
 * Which series a command works on. Hannibal is at home in the repository's own folders; every other series lives in `series/NAME/` with
 * a `content/` and a `data/` of its own, and `--series NAME` before or after any command works there. The first import of
 * src/cli/studio.ts, because the settings (src/scene/settings.ts) are read as soon as they are imported.
 */
import { existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";

/** The repository: the code, and Hannibal. */
export const REPO = resolve(import.meta.dirname, "../..");
/** The series with a folder of their own. */
export const seriesIn = (repo: string): string[] =>
  existsSync(join(repo, "series")) ? readdirSync(join(repo, "series"), { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(join(repo, "series", d.name, "data", "series.json"))).map((d) => d.name).sort() : [];

const i = process.argv.indexOf("--series");
if (i > 0) {
  const [, name] = process.argv.splice(i, 2);
  const all = seriesIn(REPO);
  if (!name || !all.includes(name)) {
    console.error(`No series "${name ?? ""}". ${all.length ? `There are: ${all.join(", ")}` : "None has a folder yet"}. A series is a folder series/NAME/ with data/series.json (docs/features/shared-studio/README.md).`);
    process.exit(1);
  }
  process.env.HANNIBAL_ROOT = join(REPO, "series", name);
}
/** The folder of the series this command works on. */
export const ROOT = process.env.HANNIBAL_ROOT ? resolve(process.env.HANNIBAL_ROOT) : REPO;
