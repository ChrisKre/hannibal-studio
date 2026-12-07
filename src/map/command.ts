/**
 * `npm run map -- fetch [--record] [--offline]`   inputs from data/provenance.json into data/cache/dem
 * `npm run map -- build [STAGE]`                   relief, rivers and saddle into data/cache/map/STAGE, record in data/map
 * `npm run map -- stills [STAGE [SHOT…]]`          the owner's stills, drawn by headless Chrome, into renders/map
 *      `--look painted [--light R]`                 in the painted look (docs/style.md) instead of fresco
 */
import { fetchInputs } from "./provenance.ts";

export async function map(root: string, args: string[]): Promise<number> {
  const [sub, ...more] = args;
  // --look and --light take a value; every other --word is a flag.
  const valued: Record<string, string> = {};
  const rest: string[] = [];
  for (let i = 0; i < more.length; i++) {
    if (more[i] === "--look" || more[i] === "--light") valued[more[i]!.slice(2)] = more[++i] ?? "";
    else rest.push(more[i]!);
  }
  const flags = new Set(rest.filter((a) => a.startsWith("--")));
  const names = rest.filter((a) => !a.startsWith("--"));
  try {
    if (sub === "fetch") {
      for (const line of await fetchInputs(root, { record: flags.has("--record"), offline: flags.has("--offline") })) console.log(line);
      return 0;
    }
    if (sub === "build") {
      const { buildStage } = await import("./build.ts");
      for (const line of buildStage(root, names[0] ?? "alps")) console.log(line);
      return 0;
    }
    if (sub === "route") {
      const { buildRoutes } = await import("./route.ts");
      for (const line of buildRoutes(root, names[0] ?? "alps")) console.log(line);
      return 0;
    }
    if (sub === "stills") {
      const { stills } = await import("./stills.ts");
      for (const line of await stills(root, names[0] ?? "alps", { only: names.slice(1), look: valued.look, light: valued.light })) console.log(line);
      return 0;
    }
  } catch (e) {
    console.error((e as Error).message);
    return 1;
  }
  console.error("Usage: map fetch [--record] [--offline] | map build [STAGE] | map route [STAGE] | map stills [STAGE [SHOT…]] [--look painted [--light day|evening|golden]]");
  return 1;
}
