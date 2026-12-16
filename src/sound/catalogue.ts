/**
 * The sound catalogue (#323, design page docs/design/finished-film.md): every sound effect, ambience, sting and
 * music track a film may use, with where it came from, who made it and a licence that allows videos that earn
 * money. A sound is treated like a source: recorded, hashed, licensed, released.
 *
 *   content/sounds/ID.json          the entry (format below), written by agents
 *   content/sounds/files/ID.EXT     the file, when its licence lets it be shared (CC0, CC BY, public domain, ours)
 *   HANNIBAL_LIBRARY/sounds/ID.EXT  the file, when its licence does not (a paid library): never in git
 *   content/releases/sounds/ID.json the owner's release, written only by `npm run release -- sound:ID`
 *
 * An entry may be `wanted` before a file is found: it says what is needed and for what, and nothing may use it.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

export const SOUND_KINDS = ["effect", "ambience", "sting", "music"] as const;
export type SoundKind = (typeof SOUND_KINDS)[number];
export const SOUND_STATUSES = ["wanted", "proposal", "draft"] as const;
export type SoundStatus = (typeof SOUND_STATUSES)[number];

/**
 * The licences the studio knows, judged once here. `monetized`: allows a YouTube video that earns money.
 * `share`: the file may sit in the (private) repository. `credit`: the video's description must name the author.
 * A licence not in this list is refused until someone reads it and adds it here.
 */
export interface Licence {
  name: string;
  url: string;
  monetized: boolean;
  share: boolean;
  credit: boolean;
  /** Why it is refused, or what to watch for. */
  note?: string;
}
export const LICENCES: Record<string, Licence> = {
  "cc0-1.0": { name: "CC0 1.0 (public domain dedication)", url: "https://creativecommons.org/publicdomain/zero/1.0/", monetized: true, share: true, credit: false },
  "public-domain": { name: "Public domain (Public Domain Mark, or expired copyright in work and recording)", url: "https://creativecommons.org/publicdomain/mark/1.0/", monetized: true, share: true, credit: false, note: "For music both the composition and the recording must be free; an old composition in a new recording is not." },
  "cc-by-3.0": { name: "CC BY 3.0", url: "https://creativecommons.org/licenses/by/3.0/", monetized: true, share: true, credit: true },
  "cc-by-4.0": { name: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/", monetized: true, share: true, credit: true },
  "cc-by-sa-4.0": { name: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/", monetized: false, share: true, credit: true, note: "Music or sound set to moving images is an adaptation: the whole video would have to be shared under BY-SA. Refused." },
  "cc-by-nc-4.0": { name: "CC BY-NC 4.0", url: "https://creativecommons.org/licenses/by-nc/4.0/", monetized: false, share: true, credit: true, note: "Non-commercial: a video that earns money is commercial. Refused." },
  "cc-sampling-plus-1.0": { name: "CC Sampling+ 1.0", url: "https://creativecommons.org/licenses/sampling+/1.0/", monetized: false, share: true, credit: true, note: "Retired licence, advertising use excluded. Refused." },
  studio: { name: "Made for the studio (code or the owner's own recording)", url: "", monetized: true, share: true, credit: false, note: "Name in source.author how it was made; a generated track names the generator and its plan's terms in source.terms." },
};

export interface SoundSource {
  /** The site or library: "Freesound", "Wikimedia Commons", "studio". */
  site: string;
  /** The page a person can open to see the sound and its licence. */
  page: string;
  /** Where the file was downloaded from, when it can be fetched again. */
  download?: string;
  author: string;
  /** The title the author gave it. */
  title?: string;
  /** When it was downloaded, YYYY-MM-DD. */
  fetched?: string;
  /** For a paid library or a generator: the plan and its terms in one line, with their URL. */
  terms?: string;
}

export interface Sound {
  id: string;
  kind: SoundKind;
  /** What one hears, in plain words. */
  what: string;
  /** What it stands for in a film: "boats moving across a river". */
  stands_for: string;
  status: SoundStatus;
  version: number;
  /** Music: the mood in a few words, and the tempo in beats per minute (0 for free time). */
  mood?: string;
  tempo?: number;
  /** A sound that suggests something no source says (a battle horn) is a gesture, marked like one (#324). */
  gesture?: boolean;
  /** Seamless as a loop. */
  loop?: boolean;
  /** The scenes or episodes it was wanted for. */
  for?: string[];
  /** The file's name; it lives in content/sounds/files/ or, when `library`, in HANNIBAL_LIBRARY/sounds/. */
  file?: string;
  library?: boolean;
  /** sha256 of the file, and its length in seconds, recorded by `npm run sounds -- record ID`. */
  sha256?: string;
  seconds?: number;
  source?: SoundSource;
  licence?: string;
  /** The line for the video's description, when the licence asks for credit. */
  credit?: string;
  /** Anything the owner or a later agent should know: what was cut, what to avoid. */
  note?: string;
  locked?: boolean;
}

export interface SoundRelease {
  sound: string;
  version: number;
  sha256: string;
  at: string;
  note?: string;
}

export const soundsDir = (root: string) => join(root, "content", "sounds");
export const soundEntry = (root: string, id: string) => join(soundsDir(root), `${id}.json`);
export const sharedFiles = (root: string) => join(soundsDir(root), "files");
export const soundReleaseFile = (root: string, id: string) => join(root, "content", "releases", "sounds", `${id}.json`);
const privateLibrary = (): string | undefined => process.env.HANNIBAL_LIBRARY || undefined;

/** Where a sound's file is, or undefined when it has none or the private library is not at hand. */
export function soundPath(root: string, s: Sound): string | undefined {
  if (!s.file) return undefined;
  if (!s.library) return join(sharedFiles(root), s.file);
  const lib = privateLibrary();
  return lib ? join(lib, "sounds", s.file) : undefined;
}

export function readSounds(root: string): Sound[] {
  const dir = soundsDir(root);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as Sound);
}

export function readSoundReleases(root: string): SoundRelease[] {
  const dir = join(root, "content", "releases", "sounds");
  return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as SoundRelease) : [];
}

export const fileHash = (path: string): string => createHash("sha256").update(readFileSync(path)).digest("hex");

/** The length of a PCM WAV file in seconds from its header, or undefined when it is not one. */
export function wavSeconds(bytes: Buffer): number | undefined {
  if (bytes.length < 12 || bytes.toString("ascii", 0, 4) !== "RIFF" || bytes.toString("ascii", 8, 12) !== "WAVE") return undefined;
  let rate = 0;
  for (let i = 12; i + 8 <= bytes.length; ) {
    const id = bytes.toString("ascii", i, i + 4);
    const size = bytes.readUInt32LE(i + 4);
    if (id === "fmt ") rate = bytes.readUInt32LE(i + 16); // bytes per second
    if (id === "data" && rate) return Math.round((size / rate) * 100) / 100;
    i += 8 + size + (size % 2);
  }
  return undefined;
}

/** The length of an audio file in seconds: WAV from its header, anything else by ffprobe. */
export function audioSeconds(path: string): number {
  const wav = wavSeconds(readFileSync(path));
  if (wav !== undefined) return wav;
  const r = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", path], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`ffprobe cannot read ${path}: ${r.stderr.trim()}`);
  return Math.round(Number(r.stdout.trim()) * 100) / 100;
}

export type SoundReleaseState = "released" | "lapsed" | "unreleased";
/** Whether the owner has released a sound as it is now, and why not. */
export function soundReleaseState(s: Sound, releases: SoundRelease[]): { state: SoundReleaseState; why: string; release?: SoundRelease } {
  const r = releases.find((x) => x.sound === s.id);
  if (!r) return { state: "unreleased", why: s.status === "wanted" ? "no file yet" : "the owner has not released it" };
  if (r.version !== s.version) return { state: "lapsed", why: `released as v${r.version}; the catalogue is at v${s.version}`, release: r };
  if (r.sha256 !== s.sha256) return { state: "lapsed", why: `its file changed since the owner released it on ${r.at.slice(0, 10)}`, release: r };
  return { state: "released", why: `released v${r.version} on ${r.at.slice(0, 10)}`, release: r };
}

/** Whether a sound may be heard in a film now: it has a file, a licence that allows it, and is not wanted. */
export const usable = (s: Sound): boolean => s.status !== "wanted" && !!s.file && !!s.licence && LICENCES[s.licence]?.monetized === true;

type Problem = { level: "error" | "warning"; where: string; text: string };

/**
 * What `npm run check` says about the catalogue. Refused: a sound without a licence that allows monetized videos,
 * a file that changed since it was hashed, a file shared in git whose licence forbids it, a file nobody catalogued.
 */
export function soundProblems(root: string, sounds = readSounds(root), releases = readSoundReleases(root)): Problem[] {
  const out: Problem[] = [];
  const ids = new Set<string>();
  const files = new Map<string, string>();
  for (const s of sounds) {
    const where = `sounds/${s.id}`;
    const err = (text: string) => out.push({ level: "error", where, text });
    if (!s.id || !/^[a-z0-9][a-z0-9-]*$/.test(s.id)) err('needs an "id" of lower-case letters, digits and hyphens');
    if (ids.has(s.id)) err("the id is used twice");
    ids.add(s.id);
    if (!existsSync(soundEntry(root, s.id))) err(`its file must be named content/sounds/${s.id}.json`);
    if (!SOUND_KINDS.includes(s.kind)) err(`"kind" must be one of ${SOUND_KINDS.join(", ")}`);
    if (!SOUND_STATUSES.includes(s.status)) err(`"status" must be one of ${SOUND_STATUSES.join(", ")}`);
    if (!Number.isInteger(s.version) || s.version < 1) err('"version" must be a whole number from 1');
    if (!s.what?.trim()) err('needs "what": what one hears');
    if (!s.stands_for?.trim()) err('needs "stands_for": what it stands for in a film');
    if (s.kind === "music" && (!s.mood?.trim() || typeof s.tempo !== "number")) err('music needs a "mood" and a "tempo" (beats per minute, 0 for free time)');
    if (s.status === "wanted") {
      if (s.file) err('a wanted sound has no file yet: set "status" to "proposal" once it has one');
      continue;
    }
    // A sound with a file: where it came from, its licence, its hash.
    if (!s.file) {
      err('needs a "file" (or "status": "wanted" while none is found)');
      continue;
    }
    if (s.file !== `${s.id}.${s.file.split(".").pop()}`) err(`its file must be named after it: ${s.id}.EXT`);
    if (!s.source?.page || !s.source?.author || !s.source?.site) err('needs "source" with "site", "page" and "author"');
    const l = s.licence ? LICENCES[s.licence] : undefined;
    if (!s.licence) err('needs a "licence"');
    else if (!l) err(`licence "${s.licence}" is not one the studio knows (${Object.keys(LICENCES).join(", ")}): read it and add it to LICENCES in src/sound/catalogue.ts`);
    else {
      if (!l.monetized) err(`its licence (${l.name}) does not allow videos that earn money${l.note ? `: ${l.note}` : ""}`);
      if (!s.library && !l.share) err(`its licence (${l.name}) does not let the file be shared: it belongs in HANNIBAL_LIBRARY/sounds/ with "library": true`);
      if (l.monetized && l.credit && !s.credit?.trim()) err(`its licence (${l.name}) asks for credit: write the description's line in "credit"`);
      if (s.licence === "studio" && /generat|ai\b|suno|udio|stable audio|elevenlabs/i.test(`${s.source?.site} ${s.source?.author}`) && !s.source?.terms) err('a generated sound names its generator\'s plan and terms in "source.terms"');
    }
    if (!s.sha256) err('has no "sha256": run npm run sounds -- record ' + s.id);
    const path = soundPath(root, s);
    if (!path) out.push({ level: "warning", where, text: "not checked: its file is in the private library, and HANNIBAL_LIBRARY is not set" });
    else if (!existsSync(path)) err(`its file is missing: ${s.library ? "HANNIBAL_LIBRARY/sounds/" : "content/sounds/files/"}${s.file}${s.source?.download ? ` (npm run sounds -- fetch ${s.id})` : ""}`);
    else if (s.sha256 && fileHash(path) !== s.sha256) err("its file changed since it was hashed: listen again, then npm run sounds -- record " + s.id + " (a release by the owner lapses)");
    if (!s.library) files.set(s.file, s.id);
  }
  // Files nobody catalogued: an unlicensed file must not hide in the folder.
  const shared = sharedFiles(root);
  if (existsSync(shared))
    for (const f of readdirSync(shared))
      if (!f.startsWith(".") && !files.has(f)) out.push({ level: "error", where: `sounds/files/${f}`, text: "no catalogue entry names this file: every sound needs its source and licence" });
  for (const r of releases) {
    const s = sounds.find((x) => x.id === r.sound);
    const where = `releases/sounds/${r.sound}`;
    if (!s) out.push({ level: "error", where, text: `no sound "${r.sound}" in the catalogue` });
    else {
      const st = soundReleaseState(s, releases);
      if (st.state === "lapsed") out.push({ level: "warning", where, text: `lapsed: ${st.why}. The owner listens again and releases it with npm run release -- sound:${s.id}` });
    }
  }
  return out;
}

/** `sounds record ID…`: hashes a sound's file and records its length, after it was placed or changed. */
export function recordSound(root: string, id: string): string {
  const f = soundEntry(root, id);
  if (!existsSync(f)) throw new Error(`no sound "${id}" (content/sounds/${id}.json)`);
  const s = JSON.parse(readFileSync(f, "utf8")) as Sound;
  if (s.locked) throw new Error(`${id} is locked: it belongs to the owner`);
  const path = soundPath(root, s);
  if (!path) throw new Error(`${id}: ${s.file ? "its file is in the private library and HANNIBAL_LIBRARY is not set" : 'name its "file" first'}`);
  if (!existsSync(path)) throw new Error(`${id}: no file at ${path}`);
  const sha = fileHash(path);
  const changed = s.sha256 && s.sha256 !== sha;
  s.sha256 = sha;
  s.seconds = audioSeconds(path);
  if (changed) s.version += 1;
  writeFileSync(f, JSON.stringify(s, null, 2) + "\n");
  return `${id}: ${s.seconds} s, sha256 ${sha.slice(0, 16)}${changed ? `, changed: now v${s.version}` : ""}`;
}

/** A Creative Commons licence URL as the studio's licence id, or undefined for one it does not know. */
export function licenceOfUrl(url: string): string | undefined {
  const u = url.replace(/^https?:\/\//, "").replace(/\/+$/, "");
  if (/creativecommons\.org\/publicdomain\/zero\/1\.0$/.test(u)) return "cc0-1.0";
  if (/creativecommons\.org\/publicdomain\/mark\/1\.0$/.test(u)) return "public-domain";
  if (/creativecommons\.org\/licenses\/by\/4\.0$/.test(u)) return "cc-by-4.0";
  if (/creativecommons\.org\/licenses\/by\/3\.0$/.test(u)) return "cc-by-3.0";
  if (/creativecommons\.org\/licenses\/by-sa\/4\.0$/.test(u)) return "cc-by-sa-4.0";
  if (/creativecommons\.org\/licenses\/by-nc\/4\.0$/.test(u)) return "cc-by-nc-4.0";
  if (/creativecommons\.org\/licenses\/sampling\+\/1\.0$/.test(u)) return "cc-sampling-plus-1.0";
  return undefined;
}

const UA = { "user-agent": "hannibal-studio-sounds/1 (sound catalogue; low volume)" };

/** What a Freesound sound page says about the sound: author, title, licence and its best preview. */
export function readFreesoundPage(html: string): { author: string; title: string; licenceUrl: string; preview: string } {
  const meta = (p: string) => html.match(new RegExp(`<meta property="${p}" content="([^"]*)"`))?.[1];
  const author = meta("og:audio:artist");
  const title = meta("og:audio:title");
  const licenceUrl = html.match(/<a title="Go to the full license text" href="([^"]+)"/)?.[1];
  const lq = html.match(/https:\/\/cdn\.freesound\.org\/previews\/\d+\/\d+_\d+-lq\.mp3/)?.[0];
  if (!author || !title || !licenceUrl || !lq) throw new Error("the page does not look like a Freesound sound page (author, title, licence or preview missing)");
  const unescape = (x: string) => x.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
  return { author: unescape(author), title: unescape(title), licenceUrl, preview: lq.replace("-lq.mp3", "-hq.ogg") };
}

/**
 * `sounds freesound ID PAGE`: takes a sound from Freesound into a catalogue entry that exists (wanted or not):
 * its author, title and licence from the page, its best preview (Ogg Vorbis, about 192 kbit/s) into
 * content/sounds/files/, hashed. The original file needs a Freesound login; the preview is what the studio can fetch.
 */
export async function takeFreesound(root: string, id: string, page: string, today = new Date().toISOString().slice(0, 10)): Promise<string> {
  const f = soundEntry(root, id);
  if (!existsSync(f)) throw new Error(`no sound "${id}": write content/sounds/${id}.json first (what it is and what it stands for)`);
  const s = JSON.parse(readFileSync(f, "utf8")) as Sound;
  if (s.locked) throw new Error(`${id} is locked: it belongs to the owner`);
  if (!/^https:\/\/freesound\.org\/people\/[^/]+\/sounds\/\d+\/?$/.test(page)) throw new Error(`not a Freesound sound page: ${page}`);
  const res = await fetch(page, { headers: UA });
  if (!res.ok) throw new Error(`${res.status} from ${page}`);
  const info = readFreesoundPage(await res.text());
  const licence = licenceOfUrl(info.licenceUrl);
  if (!licence) throw new Error(`${id}: the sound's licence (${info.licenceUrl}) is not one the studio knows`);
  if (!LICENCES[licence]!.monetized) throw new Error(`${id}: its licence (${LICENCES[licence]!.name}) does not allow videos that earn money`);
  const audio = await fetch(info.preview, { headers: UA });
  if (!audio.ok) throw new Error(`${audio.status} from ${info.preview}`);
  mkdirSync(sharedFiles(root), { recursive: true });
  const file = `${id}.ogg`;
  if (s.file && s.file !== file && existsSync(join(sharedFiles(root), s.file))) throw new Error(`${id} already has the file ${s.file}: remove it first`);
  writeFileSync(join(sharedFiles(root), file), Buffer.from(await audio.arrayBuffer()));
  const credit = LICENCES[licence]!.credit ? `"${info.title}" by ${info.author} (${page.replace(/\/$/, "")}), ${LICENCES[licence]!.name}` : undefined;
  const next: Sound = {
    ...s,
    status: s.status === "wanted" ? "proposal" : s.status,
    file,
    source: { site: "Freesound", page, download: info.preview, author: info.author, title: info.title, fetched: today },
    licence,
    ...(credit ? { credit } : {}),
  };
  if (!credit) delete next.credit;
  writeFileSync(f, JSON.stringify(next, null, 2) + "\n");
  return recordSound(root, id);
}

/** `sounds fetch [ID…]`: downloads shared files that are missing from their recorded address, and checks their hash. */
export async function fetchSounds(root: string, ids: string[]): Promise<string[]> {
  const out: string[] = [];
  for (const s of readSounds(root)) {
    if (ids.length && !ids.includes(s.id)) continue;
    if (s.library || !s.file || !s.source?.download) continue;
    const path = join(sharedFiles(root), s.file);
    if (existsSync(path)) continue;
    const res = await fetch(s.source.download, { headers: UA });
    if (!res.ok) {
      out.push(`${s.id}: ${res.status} from ${s.source.download}`);
      continue;
    }
    const bytes = Buffer.from(await res.arrayBuffer());
    const sha = createHash("sha256").update(bytes).digest("hex");
    if (s.sha256 && sha !== s.sha256) {
      out.push(`${s.id}: the download differs from the recorded file (sha256 ${sha.slice(0, 16)}, recorded ${s.sha256.slice(0, 16)}); not saved`);
      continue;
    }
    mkdirSync(sharedFiles(root), { recursive: true });
    writeFileSync(path, bytes);
    out.push(`${s.id}: fetched`);
  }
  return out;
}

/** `sounds [--json]`: the catalogue, one line per sound. */
export async function soundsCommand(root: string, args: string[]): Promise<number> {
  const [sub, ...rest] = args;
  try {
    if (sub === "record") {
      if (!rest.length) throw new Error("Name the sounds: npm run sounds -- record ID…");
      for (const id of rest) console.log(recordSound(root, id));
      return 0;
    }
    if (sub === "freesound") {
      const [id, page] = rest;
      if (!id || !page) throw new Error("Usage: npm run sounds -- freesound ID https://freesound.org/people/AUTHOR/sounds/NUMBER/");
      console.log(await takeFreesound(root, id, page));
      return 0;
    }
    if (sub === "fetch") {
      const lines = await fetchSounds(root, rest);
      for (const l of lines) console.log(l);
      if (!lines.length) console.log("Every shared sound file is here.");
      return lines.some((l) => !l.endsWith(": fetched")) ? 1 : 0;
    }
  } catch (e) {
    console.error((e as Error).message);
    return 1;
  }
  const sounds = readSounds(root);
  const releases = readSoundReleases(root);
  if (sub === "--json") {
    console.log(JSON.stringify(sounds.map((s) => ({ ...s, release: soundReleaseState(s, releases).state })), null, 1));
    return 0;
  }
  if (sub && sub !== "list") {
    console.error("Usage: npm run sounds [-- --json | record ID… | fetch [ID…] | freesound ID PAGE]");
    return 1;
  }
  for (const k of SOUND_KINDS) {
    const of = sounds.filter((s) => s.kind === k);
    if (!of.length) continue;
    console.log(`\n${k}`);
    for (const s of of) {
      const r = soundReleaseState(s, releases);
      const len = s.seconds !== undefined ? `${s.seconds.toFixed(1)} s` : "";
      console.log(`  ${s.id.padEnd(22)} ${s.status.padEnd(8)} ${(s.licence ?? "").padEnd(14)} ${len.padStart(8)}  ${r.state.padEnd(10)} ${s.what}${s.gesture ? "  [gesture]" : ""}`);
    }
  }
  const wanted = sounds.filter((s) => s.status === "wanted").length;
  console.log(`\n${sounds.length} sounds, ${wanted} still wanted, ${sounds.filter((s) => soundReleaseState(s, releases).state === "released").length} released by the owner.`);
  return 0;
}

/** `release sound:ID [NOTE]`: the owner releases a sound as its file is now. Needs the owner's own terminal. */
export async function releaseSound(root: string, id: string, note: string[]): Promise<number> {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    console.error("release needs the owner's own terminal, and refuses to run without one.");
    return 1;
  }
  const s = readSounds(root).find((x) => x.id === id);
  if (!s) {
    console.error(`no sound "${id}" in the catalogue (npm run sounds)`);
    return 1;
  }
  const problems = soundProblems(root).filter((p) => p.where === `sounds/${id}` && p.level === "error");
  if (s.status === "wanted" || problems.length) {
    console.error(`${id} cannot be released: ${s.status === "wanted" ? "it has no file yet" : problems.map((p) => p.text).join("; ")}`);
    return 1;
  }
  const path = soundPath(root, s)!;
  const l = LICENCES[s.licence!]!;
  console.log(`${id} v${s.version}: ${s.what}\n  stands for: ${s.stands_for}\n  file: ${path} (${s.seconds} s, sha256 ${s.sha256!.slice(0, 16)})\n  by ${s.source!.author}, ${s.source!.page}\n  licence: ${l.name}${s.credit ? `\n  credit: ${s.credit}` : ""}`);
  const { createInterface } = await import("node:readline/promises");
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question("Have you listened to it yourself? Type the sound's name to release it: ");
  rl.close();
  if (answer.trim() !== id) {
    console.error("Not released.");
    return 1;
  }
  const r: SoundRelease = { sound: id, version: s.version, sha256: s.sha256!, at: new Date().toISOString(), ...(note.length ? { note: note.join(" ") } : {}) };
  mkdirSync(join(root, "content", "releases", "sounds"), { recursive: true });
  writeFileSync(soundReleaseFile(root, id), JSON.stringify(r, null, 1) + "\n");
  console.log(`Released ${id} v${s.version}. Commit content/releases/sounds/${id}.json.`);
  return 0;
}
