/**
 * The map of all stops of one script (#894), for the owner's eye: the land as the check sees it, each stop with its number,
 * the ways between them, guesses marked, and where the film before left each army. `npm run scene -- stops SCRIPT` writes one
 * SVG for each army that is handed over, or one for all where nobody is. It needs no built stage.
 */
import { crc32, deflateSync } from "node:zlib";
import { LANDS, SQUARE } from "../map/land.ts";
import type { Pair } from "./model.ts";
import { armyKey, lastStops, type Stop, type StopAt, type Stops, stopsAt, type StopsContext } from "./stops.ts";

const COLOURS: Record<(typeof LANDS)[number], [number, number, number]> = { water: [158, 190, 207], plain: [231, 235, 208], hills: [207, 214, 168], valley: [243, 226, 160], steep: [186, 160, 124], high: [139, 118, 104] };
const ARMIES = ["#1f4e79", "#a3321f", "#5b2d82", "#1d6b45", "#7a4b00", "#333333"];
const DOES: Record<Stop["doing"], string> = { camp: "in camp", halt: "halted", march: "on the march", wait: "waiting", guard: "on guard", watch: "watching", fight: "fighting", aboard: "aboard" };
const GROUND: Record<(typeof LANDS)[number], string> = { water: "water", plain: "plain", hills: "hills", valley: "valley floor", steep: "steep slopes", high: "high mountains" };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** A place as the file tells it, in words. */
export function placeText(f: Stops, c: StopsContext, s: Stop, named: (id: string) => string = (id) => c.world.places[id]?.name ?? id): string {
  const river = (id: string) => f.rivers.find((r) => r.id === id)?.name ?? id;
  const banks = (s.banks ?? []).map((b) => `${b.bank} bank of the ${river(b.river)}`);
  if ("river" in s.place) return `${s.place.up_km} km up the ${river(s.place.river)}, ${banks.join(", ")}`;
  const name = named(s.place.near);
  const parts = ([[s.place.east_km ?? 0, "east", "west"], [s.place.north_km ?? 0, "north", "south"]] as const).flatMap(([d, a, b]) => (d ? [`${Math.abs(d)} km ${d > 0 ? a : b}`] : []));
  return [parts.length ? `${parts.join(" and ")} of ${name}` : name, ...banks].join(", ");
}

/** The land of a box in stage metres as a PNG, one pixel per square kilometre. */
function landPng({ land: l }: StopsContext, [west, south, east, north]: readonly number[]): string {
  const [w, h] = [Math.round((east! - west!) / SQUARE), Math.round((north! - south!) / SQUARE)];
  const rows = Buffer.alloc(h * (1 + 3 * w));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [q, r] = [Math.round((west! - l.west) / SQUARE) + x, Math.round((l.north - north!) / SQUARE) + y];
    const kind = q < 0 || r < 0 || q >= l.w || r >= l.h ? "water" : LANDS[l.kind[r * l.w + q]!]!;
    rows.set(COLOURS[kind], y * (1 + 3 * w) + 1 + 3 * x);
  }
  const part = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const [n, crc] = [Buffer.alloc(4), Buffer.alloc(4)];
    n.writeUInt32BE(data.length);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([n, body, crc]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part("IHDR", head), part("IDAT", deflateSync(rows)), part("IEND", Buffer.alloc(0))]).toString("base64");
}

/** Numbers that would lie on one another move apart; a thin line leads back to the place. */
function apart(points: readonly Pair[], least: number, w: number, h: number): Pair[] {
  const out = points.map(([x, y], i): Pair => [x + 0.01 * i, y]);
  for (let n = 0; n < 200; n++) for (let i = 0; i < out.length; i++) for (let j = 0; j < i; j++) {
    const [a, b] = [out[i]!, out[j]!];
    const [dx, dy] = [a[0] - b[0], a[1] - b[1]];
    const d = Math.hypot(dx, dy) || 1;
    if (d >= least) continue;
    const m = (least - d) / 2 / d;
    out[i] = [Math.min(w - 20, Math.max(20, a[0] + dx * m)), Math.min(h - 20, Math.max(20, a[1] + dy * m))];
    out[j] = [Math.min(w - 20, Math.max(20, b[0] - dx * m)), Math.min(h - 20, Math.max(20, b[1] - dy * m))];
  }
  return out;
}

export interface StopsMap {
  /** The army handed over, or "all". */
  of: string;
  svg: string;
}
/** The maps of a script's stops. `name` gives an army's name. */
export function stopsMaps(f: Stops, c: StopsContext, name: (army: string) => string = (a) => a): StopsMap[] {
  const all = stopsAt(f, c);
  const before = f.after ? c.before(f.after) : null;
  const handed = [...(before ? lastStops(stopsAt(before, c)) : new Map<string, StopAt>())].filter(([army]) => all.some((s) => s.stop.army === army));
  const armies = [...new Set([...handed.map(([a]) => a), ...all.map((s) => s.stop.army)])];
  const colour = (a: string) => ARMIES[armies.indexOf(a) % ARMIES.length]!;
  const [W, H, LIST] = [980, 980, 700];
  const draw = (of: string, own: readonly StopAt[], old: StopAt | null): StopsMap => {
    const pts = [...own.map((s) => s.at), ...(old ? [old.at] : [])];
    const [x0, x1, y0, y1] = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))];
    const size = Math.ceil((1.3 * Math.max(x1 - x0, y1 - y0, 60_000)) / SQUARE) * SQUARE;
    const west = Math.round(((x0 + x1) / 2 - size / 2) / SQUARE) * SQUARE;
    const south = Math.round(((y0 + y1) / 2 - size / 2) / SQUARE) * SQUARE;
    const px = ([x, y]: Pair): Pair => [((x - west) / size) * W, H - ((y - south) / size) * H];
    // Who else stands on the same cards is in the picture too; another army's old place is on its own map.
    const on = (s: StopAt) => ("card" in s.stop.on ? s.stop.on.card : s.stop.on.at.split(/[ .]/)[0]);
    const cards = new Set(own.map(on));
    const seen = all.filter((s) => own.includes(s) || (cards.has(on(s)) && s.at[0] > west && s.at[0] < west + size && s.at[1] > south && s.at[1] < south + size));
    const marks = [...(old ? [old] : []), ...seen];
    const places = marks.map((s) => px(s.at));
    const tags = apart(places, 38, W, H);
    // The number is the stop's own in the file, the same on every map.
    const no = (i: number) => (old && !i ? "0" : String(all.indexOf(marks[i]!) + 1));
    const line = (a: Pair, b: Pair, col: string, more = "") => `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${col}" ${more}/>`;
    const last = new Map<string, number>();
    const ways: string[] = [];
    marks.forEach((s, i) => {
      const k = armyKey(s.stop);
      const j = last.get(k);
      if (j !== undefined) ways.push(line(places[j]!, places[i]!, colour(s.stop.army), 'stroke-width="3.5" stroke-dasharray="2 7" stroke-linecap="round"'));
      last.set(k, i);
    });
    const rivers = c.rivers.lines.map((l) => `<polyline points="${l.points.filter((p) => p[0]! > west - 2e4 && p[0]! < west + size + 2e4 && p[1]! > south - 2e4 && p[1]! < south + size + 2e4).map((p) => px([p[0]!, p[1]!]).map((v) => v.toFixed(1)).join()).join(" ")}" fill="none" stroke="#4f8fb3" stroke-width="4" stroke-linejoin="round"/>`);
    const names = f.rivers.flatMap((r) => {
      const [x, y] = px(c.metres(r.through));
      return x > 0 && x < W && y > 0 && y < H ? [`<text x="${x + 10}" y="${y}" font-size="17" font-style="italic" fill="#2c6486" paint-order="stroke" stroke="#fff" stroke-width="4">${esc(r.name)}</text>`] : [];
    });
    const tag = (s: StopAt, i: number, [x, y]: Pair, r = 15) => {
      const col = colour(s.stop.army);
      const first = old && !i;
      return `<circle cx="${x}" cy="${y}" r="${r}" fill="${first ? "#fff" : col}" stroke="${first ? col : "#fff"}" stroke-width="${first ? 4 : 2.5}"/>${s.guess ? `<circle cx="${x}" cy="${y}" r="${r + 4}" fill="none" stroke="${col}" stroke-width="2" stroke-dasharray="3 3"/>` : ""}<text x="${x}" y="${y + 5.5}" text-anchor="middle" font-size="16" font-weight="700" fill="${first ? col : "#fff"}">${no(i)}</text>`;
    };
    const step = Math.min(64, (H - 170) / marks.length);
    const where = (s: Stop) => ("card" in s.on ? `card ${s.on.card}` : `scene ${s.on.scene}, ${s.on.at}`);
    const list = marks.map((s, i) => {
      const y = 78 + i * step;
      const words = placeText(old && !i ? before! : f, c, s.stop, name);
      return `${tag(s, i, [W + 36, y + 14], 13)}<text x="${W + 66}" y="${y + 11}" font-size="16" font-weight="700">${esc(name(s.stop.army))}${s.stop.part ? `, ${esc(s.stop.part)}` : ""}: ${DOES[s.stop.doing]}, ${GROUND[s.stop.ground]}${old && !i ? " (end of the last film)" : ""}</text><text x="${W + 66}" y="${y + 30}" font-size="14.5">${esc(words[0]!.toUpperCase() + words.slice(1))}</text><text x="${W + 66}" y="${y + 47}" font-size="13" fill="#666">${esc(where(s.stop))}. ${s.guess ? "Place is our guess" : "By the facts"}</text>`;
    });
    const bar = [10, 20, 50, 100, 200].findLast((k) => (k * 1000 * W) / size < W / 4) ?? 10;
    const key = LANDS.map((k, i) => `<rect x="${W + 24 + (i % 3) * 200}" y="${H - 72 + Math.floor(i / 3) * 26}" width="20" height="16" fill="rgb(${COLOURS[k]})" stroke="#999"/><text x="${W + 50 + (i % 3) * 200}" y="${H - 59 + Math.floor(i / 3) * 26}" font-size="14">${GROUND[k]}</text>`);
    return {
      of,
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W + LIST} ${H}" width="${W + LIST}" height="${H}" font-family="Helvetica, Arial, sans-serif" fill="#222"><rect width="${W + LIST}" height="${H}" fill="#fff"/><svg width="${W}" height="${H}"><image href="data:image/png;base64,${landPng(c, [west, south, west + size, south + size])}" width="${W}" height="${H}" preserveAspectRatio="none"/>${rivers.join("")}${names.join("")}${ways.join("")}${marks.map((s, i) => `${line(places[i]!, tags[i]!, colour(s.stop.army), 'stroke-width="1.5"')}<circle cx="${places[i]![0]}" cy="${places[i]![1]}" r="4.5" fill="${colour(s.stop.army)}" stroke="#fff"/>`).join("")}${marks.map((s, i) => tag(s, i, tags[i]!)).join("")}<path d="M20 ${H - 24}v6h${((bar * 1000 * W) / size).toFixed(1)}v-6" fill="none" stroke="#222" stroke-width="2"/><text x="20" y="${H - 30}" font-size="15">${bar} km</text></svg><text x="${W + 24}" y="36" font-size="21" font-weight="700">${esc(of === "all" ? f.script : `${name(of)}: from the last film into this one`)}</text><text x="${W + 24}" y="58" font-size="13" fill="#666">0: the end of the last film. Broken ring: our guess. Dotted lines only join the stops, they are not the road</text>${list.join("")}${key.join("")}</svg>\n`,
    };
  };
  if (!handed.length) return [draw("all", all, null)];
  return handed.map(([army, old]) => draw(army, all.filter((s) => s.stop.army === army), old));
}

/** The stops as a table for a reader who holds them against the script. */
export const stopsTable = (f: Stops, c: StopsContext): string[] => stopsAt(f, c).map(({ stop: s, at, guess }) => `${s.id} (${armyKey(s)}, ${"card" in s.on ? s.on.card : s.on.at}): ${placeText(f, c, s)}; ${GROUND[s.ground]}; ${DOES[s.doing]}. ${s.facts?.length ? `Facts: ${s.facts.join(", ")}` : "No facts"}${guess ? `. A guess: ${s.assume?.replace(/\.$/, "")}` : ""}${s.came ? `. Came by ${s.came.how}${s.came.days ? `, ${s.came.days} days` : ""}` : ""} [${at.join(", ")}]`);
