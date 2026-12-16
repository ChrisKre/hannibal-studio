/**
 * The studio's German voice (#116): speech per beat from the script alone, by the Piper engine run through
 * sherpa-onnx (an npm package; no second language). The models come from recorded, hashed downloads into
 * data/cache/voices/.
 *
 * Speech is cached by what made it (engine, voice, settings, the words read), so the same script and settings give the
 * same audio bytes on every later run. Without the cache the engine's noise, held near zero (`SETTINGS`), still
 * changes the last bit of a few samples, never a length; the lengths that shape the film are in
 * `content/voice/SCRIPT.json`, in git.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { type Voice } from "./voices.ts";

export const ENGINE = "sherpa-onnx-node@1.13.8 (Piper VITS)";

/** Mono 16-bit PCM WAV from samples in −1…1. */
export function wav(samples: Float32Array, rate: number): Buffer {
  const b = Buffer.alloc(44 + samples.length * 2);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + samples.length * 2, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); // PCM
  b.writeUInt16LE(1, 22); // mono
  b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i]!)) * 32767), 44 + i * 2);
  return b;
}

/** Seconds of a mono 16-bit WAV made by `wav`. */
export function wavSeconds(file: Buffer): number {
  return file.readUInt32LE(40) / 2 / file.readUInt32LE(24);
}

const sha256 = (b: Buffer | string) => createHash("sha256").update(b).digest("hex");

/** The voice's model folder, downloaded and unpacked if the cache lacks it; refused if the archive's bytes differ. */
export async function modelDir(root: string, v: Voice): Promise<string> {
  const cache = join(root, "data", "cache", "voices");
  const dir = join(cache, v.url.split("/").pop()!.replace(/\.tar\.bz2$/, ""));
  if (existsSync(join(dir, `${v.model}.onnx`))) return dir;
  mkdirSync(cache, { recursive: true });
  const archive = `${dir}.tar.bz2`;
  if (!existsSync(archive)) {
    console.error(`Downloading ${v.url}`);
    const res = await fetch(v.url);
    if (!res.ok) throw new Error(`${v.url}: ${res.status}`);
    writeFileSync(`${archive}.part`, Buffer.from(await res.arrayBuffer()));
    renameSync(`${archive}.part`, archive);
  }
  const got = sha256(readFileSync(archive));
  if (got !== v.sha256) throw new Error(`${archive}: sha256 ${got}, recorded ${v.sha256}. Delete it and fetch again, or look at what changed`);
  const t = spawnSync("tar", ["-xjf", archive, "-C", cache], { stdio: "inherit" });
  if (t.status !== 0) throw new Error(`could not unpack ${archive}`);
  return dir;
}

interface Tts {
  generate(o: { text: string; sid: number; speed: number }): { samples: Float32Array; sampleRate: number };
}

/** A speaker for one voice. The engine is loaded only when speech is made, like the book readers. */
export async function speaker(root: string, v: Voice, settings: { noise: number; noise_w: number }): Promise<Tts> {
  const dir = await modelDir(root, v);
  let sherpa: { OfflineTts: new (c: unknown) => Tts };
  try {
    sherpa = createRequire(import.meta.url)("sherpa-onnx-node");
  } catch {
    throw new Error("the voice needs the sherpa-onnx-node package. Run: npm ci");
  }
  return new sherpa.OfflineTts({
    model: {
      vits: { model: join(dir, `${v.model}.onnx`), tokens: join(dir, "tokens.txt"), dataDir: join(dir, "espeak-ng-data"), noiseScale: settings.noise, noiseScaleW: settings.noise_w },
      numThreads: 2,
      provider: "cpu",
    },
    maxNumSentences: 1,
  });
}

/** Speech for one text as WAV bytes, from the cache when the same engine, voice, settings and words made it before. */
export function speak(root: string, tts: Tts, v: Voice, settings: { speed: number; noise: number; noise_w: number }, text: string): Buffer {
  const key = sha256(JSON.stringify([ENGINE, v.id, v.sha256, v.sid, settings, text]));
  const file = join(root, "renders", "voice", "cache", `${key}.wav`);
  if (existsSync(file)) return readFileSync(file);
  const a = tts.generate({ text, sid: v.sid, speed: settings.speed });
  const bytes = wav(a.samples, a.sampleRate);
  mkdirSync(join(root, "renders", "voice", "cache"), { recursive: true });
  writeFileSync(file, bytes);
  return bytes;
}
