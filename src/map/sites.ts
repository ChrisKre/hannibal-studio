/**
 * Spots on today's map for ancient places, from the Pleiades gazetteer: `npm run map -- sites`.
 *
 * `data/map/sites.json` names each site and its Pleiades place; this writes `data/sites/ID.json` from the recorded,
 * hashed copy of Pleiades' place table (data/provenance.json, "pleiades/places"). A site is map data, never a claim of
 * the studio: that an ancient name belongs to the spot is Pleiades' word until a fact says so (docs/features/facts-and-library/formats.md).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { findInput, readInput, readProvenance } from "./provenance.ts";

/** Comma-separated values with quoted fields, doubled quotes and line breaks inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const t = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  for (let i = 0; i < t.length; i++) {
    const c = t[i]!;
    if (quoted) {
      if (c !== '"') field += c;
      else if (t[i + 1] === '"') {
        field += '"';
        i++;
      } else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      [row, field] = [[], ""];
    } else field += c;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

export interface SiteList {
  sites: Record<string, { pleiades: string }>;
}

/** Each site's file, from the place table. A place without a point is refused; how precise the point is goes into the file. */
export function sitesFrom(list: SiteList, table: string, licence: string): Record<string, string> {
  const rows = parseCsv(table);
  const head = rows[0]!;
  const col = (name: string) => {
    const i = head.indexOf(name);
    if (i < 0) throw new Error(`the place table has no column "${name}"`);
    return i;
  };
  const [id, title, lat, lon, precision] = [col("id"), col("title"), col("representative_latitude"), col("representative_longitude"), col("location_precision")];
  const byId = new Map(rows.slice(1).map((r) => [r[id]!, r]));
  const out: Record<string, string> = {};
  for (const [site, want] of Object.entries(list.sites)) {
    const r = byId.get(want.pleiades);
    if (!r) throw new Error(`${site}: Pleiades place ${want.pleiades} is not in the table`);
    const point = [Number(r[lon]), Number(r[lat])];
    if (!r[lon] || !r[lat] || !point.every(Number.isFinite)) throw new Error(`${site}: Pleiades place ${want.pleiades} (${r[title]}) has no point`);
    out[site] = `${JSON.stringify(
      {
        name: r[title],
        point: point.map((v) => Math.round(v * 1e5) / 1e5),
        from: { gazetteer: "pleiades", id: want.pleiades, url: `https://pleiades.stoa.org/places/${want.pleiades}`, licence, precision: r[precision] },
      },
      null,
      2,
    )}\n`;
  }
  return out;
}

export function writeSites(root: string): string[] {
  const list = JSON.parse(readFileSync(join(root, "data", "map", "sites.json"), "utf8")) as SiteList;
  const prov = readProvenance(root);
  const table = readInput(root, findInput(prov, "pleiades/places")).toString("utf8");
  const files = sitesFrom(list, table, prov.datasets.pleiades!.licence.name);
  mkdirSync(join(root, "data", "sites"), { recursive: true });
  return Object.entries(files).map(([site, text]) => {
    writeFileSync(join(root, "data", "sites", `${site}.json`), text);
    const s = JSON.parse(text) as { name: string; point: number[]; from: { precision: string } };
    return `data/sites/${site}.json: ${s.name}, ${s.point[0]} E, ${s.point[1]} N (${s.from.precision})`;
  });
}
