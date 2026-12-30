/**
 * `npm run voice -- beats SCRIPT [--voice V] [--speed S] [--final]`   speech per beat into renders/voice/SCRIPT/BEAT.wav, and the
 *                                                         lengths into content/voice/SCRIPT.json (the scene's beat times)
 * `npm run voice -- samples SCRIPT BEAT…`                 the same beats in every voice, into renders/voice/samples/
 * `npm run voice -- list`                                 the voices, their licences, and which one the studio speaks with
 *
 * The studio's voice is `content/voice/voice.json` (the owner's pick). `--final` is refused unless the script's
 * episode is `locked` (#116: draft voices at `draft`, the final audio at `locked`).
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { sentencesOf } from "../sound/measure.ts";
import { type Pronunciation, spokenText, type VoiceFile } from "./lengths.ts";
import { ENGINE, speak, speaker, wav, wavSeconds } from "./speak.ts";
import { SETTINGS, voiceById, VOICES } from "./voices.ts";

interface Script {
  beats: { id: string; text: string; pace?: { seconds: number; sentences: number[] } }[];
}

const read = <T>(file: string): T => JSON.parse(readFileSync(file, "utf8")) as T;

export interface Choice {
  voice: string;
  owner_picked: boolean;
  why: string;
}

export const studioVoice = (root: string): Choice => read<Choice>(join(root, "content", "voice", "voice.json"));

function pronunciation(root: string): Pronunciation | null {
  const f = join(root, "content", "pronunciation.json");
  return existsSync(f) ? read<Pronunciation>(f) : null;
}

function scriptOf(root: string, id: string): Script {
  const f = join(root, "content", "scripts", `${id}.json`);
  if (!existsSync(f)) throw new Error(`no script content/scripts/${id}.json`);
  return read<Script>(f);
}

/** The status of the episode that uses the script, or none. */
function episodeStatus(root: string, script: string): string | undefined {
  const dir = join(root, "content", "episodes");
  if (!existsSync(dir)) return undefined;
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".json"))) {
    const e = read<{ script?: string; status?: string }>(join(dir, f));
    if (e.script === script) return e.status;
  }
  return undefined;
}

export async function beats(root: string, id: string, opts: { voice?: string; final?: boolean; speed?: number } = {}): Promise<VoiceFile> {
  const script = scriptOf(root, id);
  const v = voiceById(opts.voice ?? studioVoice(root).voice);
  if (opts.final) {
    const status = episodeStatus(root, id);
    if (status !== "locked") throw new Error(`the final voice is made at "locked"; the episode of ${id} is "${status ?? "none"}". Leave out --final for a draft voice`);
  }
  const settings = { ...SETTINGS, speed: opts.speed ?? SETTINGS.speed };
  const list = pronunciation(root);
  const tts = await speaker(root, v, settings);
  const out = join(root, "renders", "voice", id);
  mkdirSync(out, { recursive: true });
  const file: VoiceFile = {
    script: id,
    voice: v.id,
    stage: opts.final ? "final" : "draft",
    settings,
    how: `Made by npm run voice -- beats ${id}${opts.speed ? ` --speed ${opts.speed}` : ""}, ${ENGINE}. Each beat's seconds are its speech alone; the scene adds its pause. The audio is in renders/voice/${id}/ (outside git).`,
    beats: [],
  };
  for (const b of script.beats) {
    const spoken = spokenText(b.text, list);
    if (b.pace) {
      // A beat with a pace of its own (#510): one file per sentence, each spoken at its own second.
      let seconds = 0;
      for (const [i, text] of sentencesOf(b.text).entries()) {
        const bytes = speak(root, tts, v, settings, spokenText(text, list));
        writeFileSync(join(out, `${b.id}.${i + 1}.wav`), bytes);
        const [from, next] = [b.pace.sentences[i]!, b.pace.sentences[i + 1] ?? b.pace.seconds];
        if (from + wavSeconds(bytes) > next) console.error(`${b.id}, sentence ${i + 1}: spoken in ${wavSeconds(bytes).toFixed(1)} s, but the next begins ${(next - from).toFixed(1)} s after it; move the beat's sentences apart (pace)`);
        seconds += wavSeconds(bytes);
      }
      file.beats.push({ id: b.id, text: b.text, spoken, seconds: Math.round(seconds * 1000) / 1000 });
      continue;
    }
    const bytes = speak(root, tts, v, settings, spoken);
    writeFileSync(join(out, `${b.id}.wav`), bytes);
    file.beats.push({ id: b.id, text: b.text, spoken, seconds: Math.round(wavSeconds(bytes) * 1000) / 1000 });
  }
  writeFileSync(join(out, "voice.json"), `${JSON.stringify(file, null, 2)}\n`);
  mkdirSync(join(root, "content", "voice"), { recursive: true });
  writeFileSync(join(root, "content", "voice", `${id}.json`), `${JSON.stringify(file, null, 2)}\n`);
  return file;
}

/** The same beats in every voice, one file per voice with a short silence between beats. */
export async function samples(root: string, id: string, ids: string[]): Promise<string[]> {
  const script = scriptOf(root, id);
  const chosen = ids.map((b) => script.beats.find((x) => x.id === b) ?? (() => { throw new Error(`no beat "${b}" in ${id}`); })());
  const list = pronunciation(root);
  const out = join(root, "renders", "voice", "samples");
  mkdirSync(out, { recursive: true });
  const lines: string[] = [];
  for (const v of VOICES) {
    const tts = await speaker(root, v, SETTINGS);
    const parts: Float32Array[] = [];
    let rate = 22050;
    for (const b of chosen) {
      const bytes = speak(root, tts, v, SETTINGS, spokenText(b.text, list));
      rate = bytes.readUInt32LE(24);
      const s = new Float32Array((bytes.length - 44) / 2);
      for (let i = 0; i < s.length; i++) s[i] = bytes.readInt16LE(44 + i * 2) / 32767;
      parts.push(s, new Float32Array(Math.round(rate * 0.7)));
    }
    const all = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
    let o = 0;
    for (const p of parts) (all.set(p, o), (o += p.length));
    writeFileSync(join(out, `${v.id}.wav`), wav(all, rate));
    lines.push(`renders/voice/samples/${v.id}.wav  ${(all.length / rate).toFixed(1)} s  ${v.name}`);
  }
  return lines;
}

export async function voice(root: string, args: string[]): Promise<number> {
  try {
    const [sub, id, ...rest] = args;
    if (sub === "list") {
      const c = studioVoice(root);
      for (const v of VOICES) console.log(`${v.id === c.voice ? "*" : " "} ${v.id.padEnd(14)} ${v.name.padEnd(17)} ${v.speaker.padEnd(5)} ${v.licence}`);
      console.log(`\n* the studio's voice${c.owner_picked ? " (the owner's pick)" : " (recommended; the owner has not picked yet)"}`);
      return 0;
    }
    if (sub === "beats" && id) {
      const at = rest.indexOf("--voice");
      const slow = rest.indexOf("--speed");
      const speed = slow >= 0 ? Number(rest[slow + 1]) : undefined;
      if (speed !== undefined && !(speed >= 0.4 && speed <= 1.5)) throw new Error("--speed takes a number from 0.4 (slow) to 1.5");
      const f = await beats(root, id, { voice: at >= 0 ? rest[at + 1] : undefined, final: rest.includes("--final"), speed });
      for (const b of f.beats) console.log(`${b.id.padEnd(24)} ${b.seconds.toFixed(2).padStart(6)} s`);
      console.log(`${f.beats.length} beats, ${f.beats.reduce((n, b) => n + b.seconds, 0).toFixed(1)} s of speech, voice ${f.voice} (${f.stage}) → content/voice/${id}.json, renders/voice/${id}/`);
      return 0;
    }
    if (sub === "samples" && id && rest.length) {
      for (const l of await samples(root, id, rest)) console.log(l);
      return 0;
    }
  } catch (e) {
    console.error((e as Error).message);
    return 1;
  }
  console.error("Usage: voice list | voice beats SCRIPT [--voice V] [--speed S] [--final] | voice samples SCRIPT BEAT…");
  return 1;
}
