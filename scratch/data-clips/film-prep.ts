/** The spoken times of the whole film beside the names and borders: node film-prep.ts VOICE.json, after board-prep.ts. Into .cache/film-data.json. */
import { readFileSync, writeFileSync } from "node:fs";
const C = new URL(".cache/", import.meta.url).pathname, read = (f: string) => JSON.parse(readFileSync(f, "utf8"));
writeFileSync(`${C}film-data.json`, JSON.stringify({ ...read(`${C}board.json`), voice: read(process.argv[2]) }));
