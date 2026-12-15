/**
 * The sound catalogue (#323): licences that allow monetized videos, files as they were hashed, files nobody
 * catalogued, the owner's release lapsing when a file changes. Invented sounds in temporary folders.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { soundsOf } from "../src/app/pages.ts";
import { fileHash, LICENCES, recordSound, readSounds, type Sound, type SoundRelease, soundProblems, soundReleaseState, usable } from "../src/sound/catalogue.ts";

const tone = (path: string, hz: number) => {
  const r = spawnSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", `sine=frequency=${hz}:duration=0.5`, "-ac", "1", "-c:a", "pcm_s16le", "-fflags", "+bitexact", "-flags:a", "+bitexact", path]);
  assert.equal(r.status, 0, String(r.stderr));
};

function project(sounds: Partial<Sound>[], files: Record<string, number> = {}) {
  const root = mkdtempSync(join(tmpdir(), "sounds-"));
  mkdirSync(join(root, "content", "sounds", "files"), { recursive: true });
  for (const [f, hz] of Object.entries(files)) tone(join(root, "content", "sounds", "files", f), hz);
  for (const s of sounds) writeFileSync(join(root, "content", "sounds", `${s.id}.json`), JSON.stringify(s));
  return root;
}
const good = (extra: Partial<Sound> = {}): Partial<Sound> => ({
  id: "oars", kind: "effect", what: "oars", stands_for: "boats", status: "proposal", version: 1, file: "oars.wav",
  source: { site: "Freesound", page: "https://freesound.org/s/1/", author: "someone" }, licence: "cc0-1.0", ...extra,
});
const texts = (root: string) => soundProblems(root).map((p) => `${p.level} ${p.where}: ${p.text}`);
const has = (list: string[], re: RegExp) => assert.ok(list.some((x) => re.test(x)), `${re} in\n${list.join("\n")}`);

test("A sound with source, licence and hash passes; record writes its hash and length", () => {
  const root = project([good()], { "oars.wav": 440 });
  try {
    has(texts(root), /no "sha256"/);
    assert.match(recordSound(root, "oars"), /oars: 0\.5 s, sha256 [0-9a-f]{16}$/);
    assert.deepEqual(texts(root), []);
    const s = readSounds(root)[0]!;
    assert.equal(s.sha256, fileHash(join(root, "content", "sounds", "files", "oars.wav")));
    assert.ok(usable(s));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("The check refuses: no licence, a licence that forbids monetized videos, an unknown one, credit missing", () => {
  const root = project([
    good({ id: "a", file: "a.wav", licence: undefined }),
    good({ id: "b", file: "b.wav", licence: "cc-by-nc-4.0" }),
    good({ id: "c", file: "c.wav", licence: "cc-by-sa-4.0" }),
    good({ id: "d", file: "d.wav", licence: "royalty-free-maybe" }),
    good({ id: "e", file: "e.wav", licence: "cc-by-4.0" }),
    good({ id: "f", file: "f.wav", source: undefined }),
  ], { "a.wav": 100, "b.wav": 200, "c.wav": 300, "d.wav": 400, "e.wav": 500, "f.wav": 600 });
  try {
    for (const id of ["a", "b", "c", "d", "e", "f"]) recordSound(root, id);
    const t = texts(root);
    has(t, /error sounds\/a: needs a "licence"/);
    has(t, /error sounds\/b: its licence \(CC BY-NC 4\.0\) does not allow videos that earn money/);
    has(t, /error sounds\/c: its licence \(CC BY-SA 4\.0\) does not allow videos that earn money/);
    has(t, /error sounds\/d: licence "royalty-free-maybe" is not one the studio knows/);
    has(t, /error sounds\/e: .*asks for credit/);
    has(t, /error sounds\/f: needs "source"/);
    assert.equal(t.length, 6, t.join("\n"));
    assert.equal(usable(readSounds(root).find((s) => s.id === "b")!), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("The check refuses a changed file, a missing one, a file nobody catalogued, a wanted sound with a file", () => {
  const root = project([good(), good({ id: "gone", file: "gone.wav", sha256: "0".repeat(64) }), { id: "later", kind: "ambience", what: "x", stands_for: "y", status: "wanted", version: 1, file: "later.wav" }], { "oars.wav": 440, "stray.wav": 880 });
  try {
    recordSound(root, "oars");
    tone(join(root, "content", "sounds", "files", "oars.wav"), 450);
    const t = texts(root);
    has(t, /error sounds\/oars: its file changed since it was hashed/);
    has(t, /error sounds\/gone: its file is missing/);
    has(t, /error sounds\/files\/stray\.wav: no catalogue entry names this file/);
    has(t, /error sounds\/later: a wanted sound has no file yet/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("A licence that forbids sharing the file keeps it out of git; music needs mood and tempo", () => {
  LICENCES["test-paid"] = { name: "Test paid library", url: "", monetized: true, share: false, credit: false };
  const root = project([good({ licence: "test-paid", sha256: "x" }), { id: "theme", kind: "music", what: "a theme", stands_for: "the war", status: "wanted", version: 1 }], { "oars.wav": 440 });
  const lib = process.env.HANNIBAL_LIBRARY;
  delete process.env.HANNIBAL_LIBRARY;
  try {
    const t = texts(root);
    has(t, /error sounds\/oars: its licence \(Test paid library\) does not let the file be shared/);
    has(t, /error sounds\/theme: music needs a "mood" and a "tempo"/);
    // In the private library, without it at hand: not checked, said so.
    writeFileSync(join(root, "content", "sounds", "oars.json"), JSON.stringify(good({ licence: "test-paid", sha256: "x", library: true })));
    rmSync(join(root, "content", "sounds", "files", "oars.wav"));
    has(texts(root), /warning sounds\/oars: not checked: its file is in the private library/);
  } finally {
    delete LICENCES["test-paid"];
    if (lib !== undefined) process.env.HANNIBAL_LIBRARY = lib;
    rmSync(root, { recursive: true, force: true });
  }
});

test("The owner's release lapses when the file or the version changes; the page shows the state", () => {
  const root = project([good()], { "oars.wav": 440 });
  try {
    recordSound(root, "oars");
    const s = readSounds(root)[0]!;
    const r: SoundRelease = { sound: "oars", version: 1, sha256: s.sha256!, at: "2026-12-15T12:00:00Z" };
    assert.equal(soundReleaseState(s, [r]).state, "released");
    mkdirSync(join(root, "content", "releases", "sounds"), { recursive: true });
    writeFileSync(join(root, "content", "releases", "sounds", "oars.json"), JSON.stringify(r));
    assert.equal(soundsOf(root)[0]!.release.state, "released");
    assert.equal(soundsOf(root)[0]!.audio, "sounds/oars/v1.mp3");
    // A new file: record notices the change and raises the version; the release lapses.
    tone(join(root, "content", "sounds", "files", "oars.wav"), 330);
    assert.match(recordSound(root, "oars"), /changed: now v2/);
    const after = readSounds(root)[0]!;
    assert.equal(soundReleaseState(after, [r]).state, "lapsed");
    has(texts(root), /warning releases\/sounds\/oars: lapsed: released as v1/);
    assert.equal(soundReleaseState({ ...after, version: 1 }, [r]).state, "lapsed");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("The catalogue in git passes the check", () => {
  const root = join(import.meta.dirname, "..");
  const errors = soundProblems(root).filter((p) => p.level === "error");
  assert.deepEqual(errors, []);
});
