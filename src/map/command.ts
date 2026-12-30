/**
 * `npm run map -- fetch [--record] [--offline]`   inputs from data/provenance.json into data/cache/dem
 * `npm run map -- build [STAGE]`                   relief, rivers and saddle into data/cache/map/STAGE, record in data/map
 * `npm run map -- growth STAGE`                     how the built-up land of a stage grew, from satellite data and the choices in data/map/STAGE.growth.json
 * `npm run map -- stills [STAGE [SHOT…]]`          the owner's stills, drawn by headless Chrome, into renders/map
 *      `--light day|evening|golden`                 in that light instead of evening
 *      `--realms YEAR`                              the campaign map with the realms of that year BC (data/map/realms/hannibal.json over data/map/borders.json)
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { lightArg, lightQuery, needsThree, sceneSite } from "../scene/command.ts";
import { fetchInputs } from "./provenance.ts";
import { drawInChrome } from "./stills.ts";

/** The shots of a stage into renders/map/STAGE (outside git), drawn as the film draws the stage, with the owner's notes over them. */
async function stills(root: string, stage: string, o: { only: string[]; light?: string; realms?: string }): Promise<string[]> {
  if (!existsSync(join(root, "data", "cache", "map", stage, "stage.json"))) throw new Error(`stage ${stage} is not built. Run: npm run map -- build ${stage}`);
  const site = sceneSite(root, "/web/still.ts");
  needsThree(site);
  const query = `stage=${stage}${o.only.length ? `&shots=${o.only.join(",")}` : ""}${lightQuery(o.light)}${o.realms ? `&realms=${o.realms}` : ""}`;
  return (await drawInChrome(site, join(root, "renders", "map", stage), query)).map((w) => `renders/map/${stage}/${w}`);
}

export async function map(root: string, args: string[]): Promise<number> {
  const [sub, ...all] = args;
  // --realms YEAR: the realms of a year BC on the campaign map's stills.
  const at = all.indexOf("--realms");
  const realms = at >= 0 ? all[at + 1] : undefined;
  if (at >= 0 && !/^\d+$/.test(realms ?? "")) {
    console.error("--realms takes a year BC, such as --realms 218");
    return 1;
  }
  const more = at >= 0 ? [...all.slice(0, at), ...all.slice(at + 2)] : all;
  // --light takes a value (also when npm kept the option for itself); every other --word is a flag.
  let light: string | undefined;
  let rest = more;
  try {
    ({ light, rest } = lightArg(more));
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
    if (sub === "land" && names[0]) {
      const { buildLand } = await import("./land.ts");
      for (const line of buildLand(root, names[0])) console.log(line);
      return 0;
    }
    if (sub === "growth" && names[0]) {
      const { buildGrowth } = await import("./growth.ts");
      for (const line of await buildGrowth(root, names[0])) console.log(line);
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
      for (const line of await stills(root, names[0] ?? "alps", { only: names.slice(1), light, realms })) console.log(line);
      return 0;
    }
  } catch (e) {
    console.error((e as Error).message);
    return 1;
  }
  console.error("Usage: map fetch [--record] [--offline] | map build [STAGE] | map land STAGE | map growth STAGE | map route [STAGE] | map upriver STAGE KM… | map sites | map stills [STAGE [SHOT…]] [--light day|evening|golden] [--realms YEAR]");
  return 1;
}
