/**
 * The film's sound while editing and in review (#334, #328): a scene's plan of voice, sound and music clips on its beats,
 * stems rendered the same every time, the music ducked under the voice, the real voice used where it exists, the
 * owner's music picks as defaults, the stems served to the preview and the editor, and the review on the Episode pages.
 * Invented scenes in temporary folders, on free ports.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { recordMusicPick, soundLessons } from "../src/sound/command.ts";
import { MUSIC_TAKES, soundPlan, voiceFile, wavSeconds } from "../src/sound/plan.ts";
import { duckCurve, mixdown, readWav, renderStems, wav } from "../src/sound/render.ts";
import { soundRoute } from "../src/sound/serve.ts";
import { type Comment, rounds, type StoreDocs } from "../src/scene/feedback.ts";
import { boardsOf } from "../src/app/pages.ts";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

const made: string[] = [];
const servers: Server[] = [];
afterEach(() => {
  while (servers.length) servers.pop()!.close();
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true });
});

const script = {
  title: "Invented",
  beats: [
    { id: "eins", text: "Ein zwei drei vier fünf sechs.", see: "Marks appear" },
    { id: "zwei", text: "Sieben acht neun zehn elf zwölf dreizehn.", see: "Marks clash" },
  ],
};
const scene = {
  format: 1,
  title: "Erfunden",
  script: "s",
  stage: "test",
  timing: { words_per_minute: 120, pause: 0.5, tail: 1, how: "test" },
  camera: [{ at: "eins", look: [0, 0], width_km: 4 }],
  groups: [
    { id: "a", element: "counter.foot", side: "carthage", count: 1, basis: "invented", keys: [{ at: "eins", points: [[0, 0]], alpha: 1 }] },
    { id: "b", element: "counter.foot", side: "rome", count: 1, basis: "invented", keys: [{ at: "eins", points: [[100, 0]], alpha: 1 }] },
  ],
  texts: [],
  fights: [{ a: "a", b: "b", from: "zwei", to: "zwei +2", loser: "b", assume: "test" }],
};

function project(): string {
  const dir = mkdtempSync(join(tmpdir(), "sound-"));
  made.push(dir);
  for (const sub of ["content/scenes", "content/scripts", "content/briefs"]) mkdirSync(join(dir, sub), { recursive: true });
  writeFileSync(join(dir, "content", "scripts", "s.json"), JSON.stringify(script));
  writeFileSync(join(dir, "content", "scenes", "s.json"), JSON.stringify(scene));
  writeFileSync(join(dir, "content", "scenes", "t.json"), JSON.stringify(scene));
  for (const id of ["s", "t"]) writeFileSync(join(dir, "content", "briefs", `${id}.json`), JSON.stringify({ format: 1, script: "s", episode: "ep", version: 2, fidelity: "board", scene: id, changes: [], header: {}, beats: [] }));
  return dir;
}
const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");
const rms = (x: Float32Array, a: number, z: number) => Math.sqrt(x.slice(a, z).reduce((s, v) => s + v * v, 0) / Math.max(1, z - a));

test("Sound plan: a placeholder murmur per beat, a clash per fight, one music bed; each says it is a placeholder", () => {
  const dir = project();
  const p = soundPlan(dir, "s");
  const voice = p.clips.filter((c) => c.track === "voice");
  assert.deepEqual(voice.map((c) => c.id), ["eins", "zwei"]);
  // The spoken stretch: 6 words at 120 a minute is 3 s; the 0.5 s pause stays silent.
  assert.equal(voice[0]!.start, 0);
  assert.equal(voice[0]!.end, 3);
  assert.equal(voice[1]!.start, 3.5);
  const fight = p.clips.find((c) => c.track === "sound")!;
  // The fight begins with beat zwei's first word: its clash starts in the pause just before it (#324).
  assert.deepEqual([fight.start, fight.end], [3.46, 5.5]);
  const bed = p.clips.find((c) => c.track === "music")!;
  assert.deepEqual([bed.start, bed.end, p.take, p.take_from], [0, p.seconds, "ruhig", "first"]);
  assert.deepEqual(p.placeholders, ["voice", "sound", "music"]);
  assert.throws(() => soundPlan(dir, "s", "jazz"), /no music take "jazz"/);
});

test("Sound stems: the same plan gives the same bytes; the music ducks under the voice; muting leaves a track out", () => {
  const dir = project();
  const p = soundPlan(dir, "s");
  const [a, b] = [renderStems(dir, p), renderStems(dir, p)];
  for (const t of ["voice", "sound", "music"] as const) assert.equal(sha(wav(a[t], p.rate)), sha(wav(b[t], p.rate)), t);
  const duck = duckCurve(p);
  const r = p.rate;
  assert.ok(duck[Math.round(1.5 * r)]! < 0.3, "under the voice the music is well down");
  assert.ok(duck[Math.round((p.seconds - 0.3) * r)]! > 0.99, "after the last word it is back up");
  // The music under a sentence is quieter than the same music in the pause after the last beat.
  assert.ok(rms(a.music, Math.round(1 * r), Math.round(2 * r)) < rms(a.music, Math.round((p.seconds - 1.6) * r), Math.round((p.seconds - 1) * r)));
  const noMusic = mixdown(a, ["music"]);
  for (let i = 0; i < noMusic.length; i += 997) assert.equal(noMusic[i], Math.fround(a.voice[i]! + a.sound[i]!));
  // Another take changes the music only.
  const other = renderStems(dir, soundPlan(dir, "s", "dunkel"));
  assert.equal(sha(wav(other.voice, r)), sha(wav(a.voice, r)));
  assert.notEqual(sha(wav(other.music, r)), sha(wav(a.music, r)));
});

test("Sound: the studio's voice replaces the murmur where its WAV exists, at its own length", () => {
  const dir = project();
  const tone = new Float32Array(16000 * 2.4).map((_, i) => 0.5 * Math.sin(i / 5));
  mkdirSync(join(dir, "renders", "voice", "s"), { recursive: true });
  // Written at another rate and read back at the plan's rate.
  writeFileSync(voiceFile(dir, "s", "eins"), wav(tone, 16000));
  assert.equal(wavSeconds(wav(tone, 16000)), 2.4);
  const p = soundPlan(dir, "s");
  const eins = p.clips.find((c) => c.id === "eins")!;
  assert.ok("file" in eins.source);
  assert.equal(eins.source.file, "renders/voice/s/eins.wav");
  assert.equal(eins.end, 2.4);
  assert.deepEqual(p.placeholders, ["voice", "sound", "music"], "one beat still murmurs");
  const back = readWav(wav(tone, 16000), p.rate);
  assert.equal(back.length, Math.round(2.4 * p.rate));
  writeFileSync(voiceFile(dir, "s", "zwei"), wav(tone, 16000));
  assert.deepEqual(soundPlan(dir, "s").placeholders, ["sound", "music"]);
});

test("Music picks: a scene plays the take picked for it; the take picked most often is the default elsewhere", () => {
  const dir = project();
  assert.equal(soundPlan(dir, "t").take, "ruhig");
  recordMusicPick(dir, "s", "s", "dunkel", "dark fits the crossing", "2026-12-15T10:00:00Z");
  assert.deepEqual([soundPlan(dir, "s").take, soundPlan(dir, "s").take_from], ["dunkel", "picked for this scene"]);
  assert.deepEqual([soundPlan(dir, "t").take, soundPlan(dir, "t").take_from], ["dunkel", "picked most often"]);
  recordMusicPick(dir, "t", "t", "draengend", undefined, "2026-12-15T11:00:00Z");
  assert.equal(soundPlan(dir, "t").take, "draengend");
  assert.equal(soundPlan(dir, "s").take, "dunkel");
  // The same pick twice is kept once; a pick for a scene the storyboard does not draw is refused.
  recordMusicPick(dir, "t", "t", "draengend", undefined, "2026-12-15T12:00:00Z");
  assert.throws(() => recordMusicPick(dir, "s", "t", "ruhig"), /does not draw the scene t/);
  assert.throws(() => recordMusicPick(dir, "s", "s", "jazz"), /no music take/);
  const lessons = soundLessons(dir);
  assert.equal(lessons.match(/music take/g)?.length, 2);
  assert.match(lessons, /dark fits the crossing/);
});

test("Sound server: the plan and each stem as WAV; unknown scenes, tracks and takes are refused", async () => {
  const dir = project();
  const server = createServer((req, res) => {
    if (!soundRoute(dir, new URL(req.url ?? "/", "http://localhost"), res)) {
      res.statusCode = 418;
      res.end();
    }
  });
  servers.push(server);
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const plan = (await (await fetch(`${url}/sound/plan?scene=s`)).json()) as { plan: { take: string }; takes: unknown[] };
  assert.equal(plan.plan.take, "ruhig");
  assert.equal(plan.takes.length, MUSIC_TAKES.length);
  const stem = await fetch(`${url}/sound/stem?scene=s&track=voice`);
  assert.equal(stem.headers.get("content-type"), "audio/wav");
  const bytes = Buffer.from(await stem.arrayBuffer());
  assert.equal(sha(bytes), sha(wav(renderStems(dir, soundPlan(dir, "s")).voice, 24000)), "the page plays the same stem the master adds up");
  assert.equal((await fetch(`${url}/sound/stem?scene=s&track=drums`)).status, 404);
  assert.equal((await fetch(`${url}/sound/plan?scene=..%2Fx`)).status, 404);
  assert.equal((await fetch(`${url}/sound/plan?scene=s&take=jazz`)).status, 409);
  assert.equal((await fetch(`${url}/other`)).status, 418);
});

test("Sound review: the board carries the scene's mix per take; a heard second and a music pick go to Export with the round", () => {
  const dir = project();
  const [b] = boardsOf(dir, "ep");
  const s = b!.sound!;
  assert.equal(s.scene, "s");
  assert.deepEqual(s.takes.map((t) => t.id), MUSIC_TAKES.map((t) => t.id));
  assert.match(s.takes[0]!.file!, /^sound\/s\/ruhig-[0-9a-f]{10}\.mp4$/);
  assert.deepEqual(s.beats.map((x) => x.id), ["eins", "zwei"]);
  const heard: Comment = { id: "h", on: "board:zwei", text: "Musik zu laut", at: "2026-12-15T10:00:00Z", boxes: ["sound"], brief: "s", version: 2, t: [4.2, 4.2], heard: { scene: "s", take: "dunkel" } };
  const docs: StoreDocs = {
    episode: "ep",
    notes: {
      comments: [heard],
      requests: [
        { to: "music-pick", brief: "s", version: 2, scene: "s", take: "draengend", at: "2026-12-15T10:01:00Z" } as never,
        { to: "music-pick", brief: "s", version: 2, scene: "s", take: "dunkel", at: "2026-12-15T10:02:00Z" } as never,
        { to: "storyboard-round", brief: "s", version: 2, at: "2026-12-15T10:05:00Z" },
        { to: "music-pick", brief: "s", version: 2, scene: "s", take: "ruhig", at: "2026-12-15T10:06:00Z" } as never,
        { to: "storyboard-round", brief: "s", version: 2, at: "2026-12-15T10:07:00Z" },
      ],
    },
  };
  const [first, second] = rounds(docs, "https://example.invalid/page");
  const exp = first!.issues.find((i) => i.labels.includes("lane:export"))!;
  assert.deepEqual(exp.comments, ["h"]);
  assert.match(exp.body, /heard at 4\.2 s in scene `s` with music take `dunkel`/);
  assert.match(exp.body, /### Music picked[^]*npm run sound -- pick s SCENE TAKE[^]*Scene `s`: music take `dunkel`/);
  assert.doesNotMatch(exp.body, /`draengend`/, "the last pick per scene is the choice");
  // A pick alone, after the first round, rides with the next one.
  const next = second!.issues.find((i) => i.labels.includes("lane:export"))!;
  assert.match(next.body, /music take `ruhig`/);
  assert.deepEqual(next.comments, []);
});
