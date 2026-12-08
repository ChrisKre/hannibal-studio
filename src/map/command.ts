/**
 * `npm run map -- fetch [--record] [--offline]`   inputs from data/provenance.json into data/cache/dem
 * `npm run map -- build [STAGE]`                   relief, rivers and saddle into data/cache/map/STAGE, record in data/map
 * `npm run map -- stills [STAGE [SHOT…]]`          the owner's stills, drawn by headless Chrome, into renders/map
 *      `--look painted [--light R]`                 in the painted look (docs/style.md) instead of fresco
 *      `--realms YEAR`                              with the realms of that year BC (data/map/realms/hannibal.json over data/map/borders.json), painted only
 */
import { lookArgs } from "../scene/command.ts";
import { fetchInputs } from "./provenance.ts";

export async function map(root: string, args: string[]): Promise<number> {
  const [sub, ...all] = args;
  // --realms YEAR: the realms of a year BC on painted stills.
  const at = all.indexOf("--realms");
  const realms = at >= 0 ? all[at + 1] : undefined;
  if (at >= 0 && !/^\d+$/.test(realms ?? "")) {
    console.error("--realms takes a year BC, such as --realms 218");
    return 1;
  }
  const more = at >= 0 ? [...all.slice(0, at), ...all.slice(at + 2)] : all;
  // --look and --light take a value (also when npm kept the option for itself); every other --word is a flag.
  let valued: { look?: string; light?: string } = {};
  let rest = more;
  try {
    ({ look: valued, rest } = lookArgs(more));
  } catch (e) {
    console.error((e as Error).message);
    return 1;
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
    if (sub === "sites") {
      const { writeSites } = await import("./sites.ts");
      for (const line of writeSites(root)) console.log(line);
      return 0;
    }
    if (sub === "upriver" && names.length > 1) {
      const { upriverLines } = await import("./upriver.ts");
      for (const line of upriverLines(root, names[0]!, names.slice(1).map(Number))) console.log(line);
      return 0;
    }
    if (sub === "stills") {
      const { stills } = await import("./stills.ts");
      for (const line of await stills(root, names[0] ?? "alps", { only: names.slice(1), look: valued.look, light: valued.light, realms })) console.log(line);
      return 0;
    }
  } catch (e) {
    console.error((e as Error).message);
    return 1;
  }
  console.error("Usage: map fetch [--record] [--offline] | map build [STAGE] | map route [STAGE] | map upriver STAGE KM… | map sites | map stills [STAGE [SHOT…]] [--look painted [--light day|evening|golden] [--realms YEAR]]");
  return 1;
}
