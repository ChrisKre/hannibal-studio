/**
 * German places from Overture Maps (OpenStreetMap contributors, ODbL) into .cache/places.json: [name, longitude, latitude, class].
 *   node places.ts          reads only the row groups with Germany in them, over the web; about a minute
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { asyncBufferFromUrl, cachedAsyncBuffer, parquetMetadataAsync, parquetReadObjects } from "hyparquet";
import { compressors } from "hyparquet-compressors";

const RELEASE = "2026-12-16.0";
const URL_ = `https://overturemaps-us-west-2.s3.amazonaws.com/release/${RELEASE}/theme=divisions/type=division/part-00000-bae4b817-420b-5b7b-9954-a59edf2cdea3-c000.zstd.parquet`;
const OUT = new URL(".cache/places.json", import.meta.url).pathname;
if (existsSync(OUT)) { console.log("already there"); process.exit(0); }
mkdirSync(new URL(".cache/", import.meta.url), { recursive: true });

const file = cachedAsyncBuffer(await asyncBufferFromUrl({ url: URL_ }));
const metadata = await parquetMetadataAsync(file);
// Germany's box in degrees; a row group whose own box misses it holds no German place.
const box = { xmin: 5.8, xmax: 15.1, ymin: 47.2, ymax: 55.1 };
const jobs: [number, number][] = [];
let start = 0;
for (const g of metadata.row_groups) {
  const n = Number(g.num_rows), stat = (p: string) => g.columns.find((c) => c.meta_data?.path_in_schema.join(".") === p)?.meta_data?.statistics;
  const x0 = stat("bbox.xmin")?.min_value, x1 = stat("bbox.xmin")?.max_value, y0 = stat("bbox.ymin")?.min_value, y1 = stat("bbox.ymin")?.max_value;
  if (x0 === undefined || (+x0! <= box.xmax && +x1! >= box.xmin && +y0! <= box.ymax && +y1! >= box.ymin)) jobs.push([start, start + n]);
  start += n;
}
console.log(`${jobs.length} of ${metadata.row_groups.length} row groups`);
const places: [string, number, number, string][] = [];
for (let i = 0; i < jobs.length; i += 6) await Promise.all(jobs.slice(i, i + 6).map(async ([rowStart, rowEnd]) => {
  const rows = await parquetReadObjects({ file, metadata, compressors, rowStart, rowEnd, columns: ["country", "subtype", "class", "names", "bbox"] });
  for (const r of rows as any[]) if (r.country === "DE" && r.subtype === "locality" && r.names?.primary) places.push([r.names.primary, +r.bbox.xmin.toFixed(4), +r.bbox.ymin.toFixed(4), r.class ?? ""]);
}));
places.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1] || a[2] - b[2]));
writeFileSync(OUT, JSON.stringify(places));
console.log(places.length, "places");
