/** The spoken times of the opening beside the names: .cache/opening.json (from voice.ts) and .cache/board.json into .cache/opening-data.json. */
import { readFileSync, writeFileSync } from "node:fs";
const C = new URL(".cache/", import.meta.url).pathname, read = (f: string) => JSON.parse(readFileSync(C + f, "utf8"));
writeFileSync(`${C}opening-data.json`, JSON.stringify({ ...read("board.json"), voice: read("opening.json") }));
