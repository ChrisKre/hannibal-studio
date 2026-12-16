/**
 * The narration's lengths, as the scene reads them (#116). Plain code with no Node imports: the preview page and the
 * command line both use it.
 *
 * `content/voice/SCRIPT.json` holds, for each beat, the words that were spoken and how long the speech lasted. A
 * scene's beat lasts its speech plus the scene's pause. A beat whose text has changed since the voice was made keeps
 * its word-count length until `npm run voice -- beats` is run again, so a stale voice never shapes the film.
 */

export interface VoiceBeat {
  id: string;
  /** The script's sentence as it stood when the speech was made. */
  text: string;
  /** What the engine was given: the text with the pronunciation list applied. */
  spoken: string;
  /** Length of the speech in seconds, without the pause. */
  seconds: number;
}

export interface VoiceFile {
  script: string;
  /** Voice id from the catalogue (`src/voice/voices.ts`). */
  voice: string;
  /** `draft`: any voice, at any script status. `final`: made when the episode was `locked`. */
  stage: "draft" | "final";
  settings: { speed: number; noise: number; noise_w: number };
  how: string;
  beats: VoiceBeat[];
}

/** Seconds per beat id for `beatTimes`: speech plus pause, for each beat whose text is still the one that was spoken. */
export function voiceSeconds(script: { beats: { id: string; text: string }[] }, voice: VoiceFile | null | undefined, pause: number): Record<string, number> {
  if (!voice) return {};
  const out: Record<string, number> = {};
  for (const b of script.beats) {
    const v = voice.beats.find((x) => x.id === b.id);
    if (v && v.text === b.text) out[b.id] = Math.round((v.seconds + pause) * 1000) / 1000;
  }
  return out;
}

/** Beats whose speech is missing or was made from other words. */
export function staleBeats(script: { beats: { id: string; text: string }[] }, voice: VoiceFile | null | undefined): string[] {
  return script.beats.filter((b) => voice?.beats.find((x) => x.id === b.id)?.text !== b.text).map((b) => b.id);
}

/** The pronunciation list (`content/pronunciation.json`, kept by the Script lane): written word → how the engine should read it. */
export interface Pronunciation {
  how?: string;
  words: Record<string, string>;
}

/** The text the engine reads: each listed word replaced where it stands as a whole word (case kept as written in the list). */
export function spokenText(text: string, list: Pronunciation | null | undefined): string {
  const words = list?.words ?? {};
  // One pass, longer entries first, so that "Publius Cornelius" wins over "Publius" and nothing is replaced twice.
  const keys = Object.keys(words).sort((a, b) => b.length - a.length);
  if (!keys.length) return text;
  const any = keys.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  return text.replace(new RegExp(`(?<![\\p{L}\\p{N}])(?:${any})(?![\\p{L}\\p{N}])`, "gu"), (w) => words[w]!);
}
