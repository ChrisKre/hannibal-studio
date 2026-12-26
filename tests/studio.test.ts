/**
 * The editor's shell (#247): `npm run studio` lists the scenes, serves any scene on any built stage, and its stills are
 * the stills of `npm run scene -- stills`, byte for byte. Invented content in temporary folders, on free ports.
 */
import assert from "node:assert/strict";
import { execFile, spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, test } from "node:test";
import { buildFrom, type StageConfig } from "../src/map/build.ts";
import { CHROME_FLAGS, chromePath } from "../src/map/stills.ts";
import { sceneStills } from "../src/scene/command.ts";
import type { RouteFile, SceneFile, Script } from "../src/scene/model.ts";
import { checksInThread } from "../src/studio/checks.ts";
import { sceneList, startStudio } from "../src/studio/serve.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const made: string[] = [];
const servers: { close(): void }[] = [];
afterEach(() => {
  while (servers.length) servers.pop()!.close();
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

const script: Script = {
  title: "Invented",
  beats: [
    { id: "eins", text: "Ein zwei drei vier – fünf sechs.", see: "Marks appear" },
    { id: "zwei", text: "Sieben acht neun zehn elf zwölf dreizehn.", see: "Marks fall" },
  ],
};
const route: RouteFile = {
  id: "r",
  label: "test",
  grade: "reconstructed",
  points: Array.from({ length: 11 }, (_, i) => [-5000 + 1000 * i, 0, 1000 + 100 * i, 1000 * i] as [number, number, number, number]),
  high: Array.from({ length: 11 }, () => [0, 1] as [number, number]),
  length: 10000,
};
const sceneFile: SceneFile = {
  format: 1,
  title: "Erfunden",
  script: "s",
  stage: "test",
  timing: { words_per_minute: 120, pause: 0.5, tail: 1, how: "test" },
  route: { id: "r", keys: [{ at: "eins", seconds: 2, to: 1 }] },
  camera: [
    { at: "eins", look: { route: 0 }, width_km: 4 },
    { at: "zwei", seconds: 2, look: { route: 1 }, width_km: 16 },
  ],
  groups: [{ id: "g", kind: "column", count: 3, basis: "invented", keys: [{ at: "eins", along: [0.2, 0.4], alpha: 1 }, { at: "zwei", seconds: 2, along: [0.21, 0.41] }] }],
  texts: [{ text: "Tag 9", kind: "counter", from: "eins +0.5", to: "zwei.end", screen: [0.1, 0.1], without_fact: "label" }],
};

/** A project folder with the real code (src/ linked), an invented built stage, a scene on it, one on a stage not built and one broken file. */
function inventedProject(): string {
  const dir = mkdtempSync(join(tmpdir(), "studio-editor-"));
  made.push(dir);
  symlinkSync(join(ROOT, "src"), join(dir, "src"), "junction");
  const step = 1 / 1200;
  const [width, height] = [360, 240];
  const z = new Float32Array(width * height).map((_, c) => {
    const [x, y] = [(c % width) / width, Math.floor(c / width) / height];
    return 2000 - 1600 * Math.abs(x - 0.5) * 2 - 300 * Math.exp(-((y - 0.5) ** 2) / 0.01) + 200 * y;
  });
  const cfg: StageConfig = {
    projection: { lon0: 7.05, lat0: 45.0, k0: 1 },
    stage: { west: -6000, east: 6000, south: -3375, north: 3375, cell: 50 },
    water: { west: -9000, east: 9000, south: -6000, north: 6000, cell: 100, riverKm2: 1, plain: { radius: 500, relief: 20, km2: 50 } },
    tiles: [],
    saddle: { start: "invented", radius: 3000, minDepth: 50 },
    relief: { azimuth: 315, altitude: 45, flat: 160, top: 4000 },
  };
  const built = buildFrom(cfg, { width, height, west: 6.9, north: 45.1, step, z, water: new Uint8Array(width * height) }, { lon: 7.05, lat: 45.0 });
  const mapDir = join(dir, "data", "cache", "map", "test");
  mkdirSync(mapDir, { recursive: true });
  for (const [k, v] of Object.entries(built.outputs)) writeFileSync(join(mapDir, k), v);
  for (const sub of ["content/scenes", "content/scripts", "data/map"]) mkdirSync(join(dir, sub), { recursive: true });
  writeFileSync(join(dir, "content", "scripts", "s.json"), JSON.stringify(script));
  writeFileSync(join(dir, "data", "map", "test.route.r.json"), JSON.stringify(route));
  writeFileSync(join(dir, "content", "scenes", "s.json"), JSON.stringify(sceneFile));
  writeFileSync(join(dir, "data", "map", "other.route.r.json"), JSON.stringify(route));
  writeFileSync(join(dir, "content", "scenes", "elsewhere.json"), JSON.stringify({ ...sceneFile, title: "Anderswo", stage: "other" }));
  writeFileSync(join(dir, "content", "scenes", "broken.json"), "{ not json");
  return dir;
}

function hasChrome(): boolean {
  try {
    chromePath();
    return true;
  } catch {
    return false;
  }
}

test("Studio: the scene list says which scenes open and why the others do not", () => {
  const dir = inventedProject();
  const list = sceneList(dir);
  assert.deepEqual(list.map((s) => s.id), ["broken", "elsewhere", "s"]);
  const [broken, elsewhere, s] = list as [(typeof list)[0], (typeof list)[0], (typeof list)[0]];
  assert.deepEqual([s.title, s.stage, s.seconds, s.beats, s.problem], ["Erfunden", "test", 8.5, 2, null]);
  assert.match(elsewhere.problem ?? "", /stage other is not built/);
  assert.equal(elsewhere.seconds, 8.5);
  assert.ok(broken.problem && broken.seconds === null, JSON.stringify(broken));
});

test("Studio: one server serves the list, any built stage and the page; it refuses what it does not know", async () => {
  const dir = inventedProject();
  const { server, url } = await startStudio(dir);
  servers.push(server);
  const home = await fetch(url, { redirect: "manual" });
  assert.equal(home.status, 302);
  assert.equal(home.headers.get("location"), "/?look=painted");
  const page = await (await fetch(`${url}?look=painted`)).text();
  assert.match(page, /src="\/web\/studio.ts"/);
  const listed = (await (await fetch(`${url}scenes.json`)).json()) as { scenes: { id: string }[] };
  assert.equal(listed.scenes.length, 3);
  assert.equal((await fetch(`${url}stages/test/stage.json`)).status, 200);
  assert.equal((await fetch(`${url}stages/test/../../../../package.json`)).status, 404);
  assert.equal((await fetch(`${url}content/scenes/s.json`)).status, 200);
  assert.match(await (await fetch(`${url}web/studio.ts`)).text(), /sceneHref/);
  const bad = await fetch(`${url}still?scene=..%2Fx&t=1`, { method: "POST" });
  assert.equal(bad.status, 500);
  assert.match(await bad.text(), /no scene/);
  assert.equal((await fetch(`${url}still?scene=s&t=x`, { method: "POST" })).status, 500);
  assert.equal((await fetch(`${url}scenes.json`, { method: "DELETE" })).status, 405);
  // Started in fresco, the page is not sent elsewhere.
  const fresco = await startStudio(dir, { look: {} });
  servers.push(fresco.server);
  assert.equal((await fetch(fresco.url, { redirect: "manual" })).status, 200);
});

const sha = (file: string) => createHash("sha256").update(readFileSync(file)).digest("hex");

test("Studio: a still taken in the editor is the still of `scene -- stills` for the same second, byte for byte", { skip: !hasChrome() && "Chrome not found" }, async () => {
  const dir = inventedProject();
  const { server, url } = await startStudio(dir);
  servers.push(server);
  const r = await fetch(`${url}still?scene=s&t=2.6&look=painted`, { method: "POST" });
  assert.equal(r.status, 200, await r.clone().text());
  const { written } = (await r.json()) as { written: string[] };
  assert.equal(written.length, 1);
  const [file, hash] = written[0]!.split(" ");
  assert.equal(file, "renders/scenes/s/s-painted-2s600.png");
  const [cli] = await sceneStills(dir, "s", [2.6], undefined, join(dir, "cli"), { look: "painted" });
  assert.equal(cli, `s-painted-2s600.png ${hash}`);
  assert.equal(sha(join(dir, "cli", "s-painted-2s600.png")), sha(join(dir, file!)));
});

test("Studio: in Chrome the list shows the scenes; a scene shows its beats, slider, play and an open session to resume", { skip: !hasChrome() && "Chrome not found" }, async () => {
  const dir = inventedProject();
  const { server, url } = await startStudio(dir, { look: {} });
  servers.push(server);
  // Chrome runs while this process serves it, so it runs as a child and the dump comes back when it is done.
  const child = (address: string) =>
    new Promise<string>((ok, no) => {
      const profile = mkdtempSync(join(tmpdir(), "studio-chrome-"));
      made.push(profile);
      execFile(chromePath(), [...CHROME_FLAGS, `--user-data-dir=${profile}`, "--virtual-time-budget=20000", "--dump-dom", address], { encoding: "utf8", timeout: 90000, maxBuffer: 1 << 26 }, (e, out) => (e ? no(e) : ok(out)));
    });
  const list = await child(url);
  assert.match(list, /3 Szenen in content\/scenes\/, 1 bereit/);
  assert.match(list, /href="\/\?scene=s"/);
  assert.match(list, /Die Bühne other ist auf diesem Rechner noch nicht gebaut\. Im Terminal: npm run map -- build other/);
  const scene = await child(`${url}?scene=s`);
  assert.match(scene, /id="back"/);
  assert.match(scene, /Keine offene Sitzung/);
  // A session left open is offered back on the next visit.
  await fetch(`${url}session/apply`, { method: "POST", body: JSON.stringify({ ops: [{ op: "set", scene: "s", target: "texts/0", field: "text", value: "Tag 10" }] }) });
  const again = await child(`${url}?scene=s`);
  assert.match(again, /id="resume"/);
  assert.match(again, /1 Änderung an s/);
  assert.match(again, /Sitzung verwerfen/);
  assert.match(scene, /1\. eins/);
  assert.match(scene, /2\. zwei/);
  assert.match(scene, /type="range"/);
  assert.match(scene, /Abspielen/);
  // The sound bar (#334): mute per track, the music take, and what is still a placeholder.
  assert.match(scene, /id="soundbar"/);
  // The invented scene has no cues, so only the voice and the music are placeholders (#324).
  assert.match(scene, /Platzhalter: Stimme, Musik/);
});

// ---- Sessions (#248) -------------------------------------------------------------------------------------------------

const post = async (url: string, path: string, payload?: unknown) => {
  const r = await fetch(`${url}${path}`, { method: "POST", ...(payload === undefined ? {} : { body: JSON.stringify(payload) }) });
  return { status: r.status, ...((await r.json()) as { session: { open: boolean; batches: number; redo: number; scenes: string[]; outside: string[] }; refused?: string; scenes?: string[]; kept?: { branch: string; pushed: boolean; url: string | null; problems: string[] } }) };
};
const rename = (to: string) => ({ ops: [{ op: "set", scene: "s", target: "texts/0", field: "text", value: to }] });
const textOf = (dir: string) => (JSON.parse(readFileSync(join(dir, "content", "scenes", "s.json"), "utf8")) as SceneFile).texts![0]!.text;

test("Session: each change is a step that undo and redo walk, writing the file at once; discard puts every file back", async () => {
  const dir = inventedProject();
  const original = sha(join(dir, "content", "scenes", "s.json"));
  const { server, url } = await startStudio(dir);
  servers.push(server);
  const none = (await (await fetch(`${url}session`)).json()) as { open: boolean };
  assert.equal(none.open, false);
  assert.equal((await post(url, "session/apply", rename("Tag 10"))).session.batches, 1);
  assert.equal(textOf(dir), "Tag 10");
  const two = await post(url, "session/apply", { ...rename("Tag 11"), note: "the owner's word" });
  assert.deepEqual([two.status, two.refused, two.session.open, two.session.batches, two.session.scenes, two.scenes], [200, undefined, true, 2, ["s"], ["s"]]);
  assert.equal(textOf(dir), "Tag 11");
  assert.equal((await post(url, "session/undo")).session.redo, 1);
  assert.equal(textOf(dir), "Tag 10");
  await post(url, "session/redo");
  assert.equal(textOf(dir), "Tag 11");
  // A refused operation changes nothing and says why.
  const refused = await post(url, "session/apply", { ops: [{ op: "set", scene: "s", target: "texts/9", field: "text", value: "x" }] });
  assert.equal(refused.status, 409);
  assert.match(refused.refused ?? "", /texts\/9/);
  assert.equal(refused.session.batches, 2);
  assert.equal((await post(url, "session/apply", "{ not json" as unknown as object)).status, 409);
  const gone = await post(url, "session/discard");
  assert.deepEqual([gone.session.open, gone.scenes], [false, ["s"]]);
  assert.equal(sha(join(dir, "content", "scenes", "s.json")), original);
});

test("Session: a file changed from outside is shown, and discard asks before it overwrites it", async () => {
  const dir = inventedProject();
  const original = sha(join(dir, "content", "scenes", "s.json"));
  const { server, url } = await startStudio(dir);
  servers.push(server);
  await post(url, "session/apply", rename("Tag 10"));
  writeFileSync(join(dir, "content", "scenes", "s.json"), JSON.stringify({ ...sceneFile, title: "Von außen" }));
  const state = (await (await fetch(`${url}session`)).json()) as { outside: string[] };
  assert.deepEqual(state.outside, ["s"]);
  assert.equal((await post(url, "session/undo")).status, 409, "undo would overwrite a change from outside");
  const asked = await post(url, "session/discard");
  assert.equal(asked.status, 409);
  assert.match(asked.refused ?? "", /changed outside the session: s/);
  assert.equal((await post(url, "session/discard?force=1")).status, 200);
  assert.equal(sha(join(dir, "content", "scenes", "s.json")), original);
});

const git = (dir: string, ...args: string[]) => {
  const r = spawnSync("git", args, { cwd: dir, encoding: "utf8" });
  assert.equal(r.status, 0, `git ${args.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};
function inventedRepo(): string {
  const dir = inventedProject();
  writeFileSync(join(dir, ".gitignore"), "src\n.studio/\ndata/cache/\nrenders/\n");
  git(dir, "init", "-q", "-b", "main");
  for (const [k, v] of [["user.name", "Test"], ["user.email", "test@example.invalid"], ["commit.gpgsign", "false"]]) git(dir, "config", k!, v!);
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", "start");
  return dir;
}

test("Keep: the touched scenes become one commit on edit/SCENE-DATE; the checkout's branch stays where it was", async () => {
  const dir = inventedRepo();
  const remote = mkdtempSync(join(tmpdir(), "studio-remote-"));
  made.push(remote);
  git(remote, "init", "-q", "--bare");
  git(dir, "remote", "add", "origin", remote);
  const head = git(dir, "rev-parse", "HEAD");
  writeFileSync(join(dir, "notes.txt"), "the owner's own unsaved work\n");
  const { server, url } = await startStudio(dir, { keep: { pr: false } });
  servers.push(server);
  assert.equal((await post(url, "session/keep")).status, 409, "nothing to keep before a change");
  await post(url, "session/apply", rename("Tag 10"));
  await post(url, "session/apply", { ...rename("Tag 12"), note: "zwölf, nicht zehn" });
  const today = new Date().toISOString().slice(0, 10);
  const kept = await post(url, "session/keep");
  assert.equal(kept.status, 200, kept.refused);
  assert.deepEqual([kept.kept!.branch, kept.kept!.pushed, kept.session.open], [`edit/s-${today}`, true, false]);
  assert.equal(git(dir, "rev-parse", "HEAD"), head, "the checked-out branch moved");
  assert.equal(git(dir, "rev-parse", "--abbrev-ref", "HEAD"), "main");
  assert.equal(git(dir, "show", `edit/s-${today}:content/scenes/s.json`), readFileSync(join(dir, "content", "scenes", "s.json"), "utf8").trim());
  assert.deepEqual(git(dir, "show", "--name-only", "--format=", `edit/s-${today}`).split("\n"), ["content/scenes/s.json"]);
  const message = git(dir, "log", "-1", "--format=%B", `edit/s-${today}`);
  assert.match(message, /^Editor: s, 2 steps by hand/);
  assert.match(message, /owner: set texts\/0 \(s\): zwölf, nicht zehn/);
  assert.equal(git(remote, "rev-parse", `edit/s-${today}`), git(dir, "rev-parse", `edit/s-${today}`), "the branch is pushed");
  // The kept scene is staged in the checkout (pulling main later goes through); the owner's other work is untouched.
  assert.deepEqual(git(dir, "status", "--porcelain").split("\n").sort(), ["?? notes.txt", "M  content/scenes/s.json"]);
  // A second session the same day gets the next name.
  await post(url, "session/apply", rename("Tag 13"));
  assert.equal((await post(url, "session/keep")).kept!.branch, `edit/s-${today}-2`);
  // Undone to nothing: nothing to keep, and the session closes.
  await post(url, "session/apply", rename("Tag 14"));
  await post(url, "session/undo");
  const empty = await post(url, "session/keep");
  assert.deepEqual([empty.status, empty.session.open], [409, false]);
  assert.match(empty.refused ?? "", /nothing changed/);
});

test("Keep: the owner's corrections go into the same commit, for the scene designer (#260)", async () => {
  const dir = inventedProject();
  mkdirSync(join(dir, "content", "briefs"), { recursive: true });
  writeFileSync(join(dir, "content", "briefs", "b.json"), JSON.stringify({ format: 1, script: "x", episode: "ep", scene: "s", version: 2, fidelity: "animatic", changes: [], approved: null, header: {}, beats: [] }));
  writeFileSync(join(dir, ".gitignore"), "src\n.studio/\ndata/cache/\nrenders/\n");
  git(dir, "init", "-q", "-b", "main");
  for (const [k, v] of [["user.name", "Test"], ["user.email", "test@example.invalid"], ["commit.gpgsign", "false"]]) git(dir, "config", k!, v!);
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", "start");
  const { server, url } = await startStudio(dir, { keep: { push: false } });
  servers.push(server);
  await post(url, "session/apply", rename("Tag 12"));
  const kept = await post(url, "session/keep");
  assert.equal(kept.status, 200, kept.refused);
  const branch = kept.kept!.branch;
  assert.deepEqual(git(dir, "show", "--name-only", "--format=", branch).split("\n").sort(), ["content/corrections/b.json", "content/scenes/s.json"]);
  const file = JSON.parse(git(dir, "show", `${branch}:content/corrections/b.json`)) as { corrections: { object: string; how: string; boxes: string[]; version: number }[] };
  assert.deepEqual(file.corrections.map((c) => [c.object, c.how, c.boxes.join(), c.version]), [["texts", "hand", "read-time,keep", 2]]);
  assert.match(git(dir, "log", "-1", "--format=%B", branch), /1 correction recorded for the scene designer/);
});

test("Session: an editor killed mid-session leaves it on disk; the next start offers resume or discard", async () => {
  const dir = inventedProject();
  const original = sha(join(dir, "content", "scenes", "s.json"));
  const runner = join(dir, "run-studio.ts");
  writeFileSync(runner, `import { startStudio } from ${JSON.stringify(join(ROOT, "src", "studio", "serve.ts"))};\nconst { url } = await startStudio(${JSON.stringify(dir)});\nconsole.log(url);\n`);
  const start = () =>
    new Promise<{ child: ReturnType<typeof spawn>; url: string }>((ok, no) => {
      const child = spawn(process.execPath, [runner], { stdio: ["ignore", "pipe", "inherit"] });
      child.stdout!.once("data", (d: Buffer) => ok({ child, url: d.toString().trim() }));
      child.once("error", no);
    });
  const first = await start();
  await post(first.url, "session/apply", rename("Tag 10"));
  await post(first.url, "session/apply", rename("Tag 11"));
  first.child.kill("SIGKILL");
  await new Promise((ok) => first.child.once("exit", ok));
  const second = await start();
  try {
    const state = (await (await fetch(`${second.url}session`)).json()) as { open: boolean; batches: number; started: string | null };
    assert.deepEqual([state.open, state.batches, typeof state.started], [true, 2, "string"]);
    assert.equal(textOf(dir), "Tag 11");
    // Resume: undo goes on where the killed editor stopped.
    await post(second.url, "session/undo");
    assert.equal(textOf(dir), "Tag 10");
    // Or discard.
    await post(second.url, "session/discard");
    assert.equal(sha(join(dir, "content", "scenes", "s.json")), original);
  } finally {
    second.child.kill("SIGKILL");
  }
});

// ---- The inspector (#249) --------------------------------------------------------------------------------------------

test("Inspector: every object with what it is, whose, when, what backs it and whether it is locked; a click finds it", async () => {
  const { objects, spots, hit } = await import("../src/studio/inspect.ts");
  const { momentOf, resolve: resolveScene } = await import("../src/scene/model.ts");
  const file: SceneFile = {
    ...sceneFile,
    places: { furt: { at: [2000, 1000], why: "invented ford", locked: true } },
    groups: [{ ...sceneFile.groups[0]!, element: "counter.foot", side: "rome", facts: ["f-1"], assume: "three for many" } as SceneFile["groups"][0]],
    flashes: [{ at: "zwei +1", on: "furt" }],
  };
  const s = resolveScene(file, script, route, {}, {});
  const all = objects(s);
  assert.deepEqual(all.map((o) => o.target), ["places/furt", "groups/g", "texts/0", "flashes/0", "camera/0", "camera/1"]);
  const g = all.find((o) => o.target === "groups/g")!;
  assert.deepEqual([g.element?.id, g.element?.family, g.side, g.facts, g.assume, g.locked], ["counter.foot", "counter", "rome", ["f-1"], "three for many", false]);
  assert.deepEqual(g.times.map((w) => [w.written, w.second]), [["eins", 0], ["zwei", 3.5]]);
  const text = all.find((o) => o.target === "texts/0")!;
  assert.deepEqual([text.label, text.without_fact, text.times.map((w) => w.second)], ["„Tag 9“", "label", [0.5, 7.5]]);
  assert.equal(all[0]!.locked, true);
  assert.equal(objects(resolveScene({ ...file, locked: true }, script, route, {}, {}))[1]!.locked, "file");
  // At 1 s the three counters stand on the route; a click on one finds the group, a click on nothing finds nothing.
  const m = momentOf(s, 1);
  const view = { x: 0, y: 0, mpu: 10 };
  const [W, H] = [1280, 720];
  const at = spots(s, m, view, W, H, 1);
  const mark = at.find((p) => p.target === "groups/g")!;
  assert.equal(hit(at, mark.x + 3, mark.y - 2, 20), "groups/g");
  assert.equal(hit(at, 5, 5, 20), null);
  const text0 = at.find((p) => p.target === "texts/0")!;
  assert.deepEqual([text0.x, text0.y], [128, 72]);
  // The place is found where it is drawn; the flash is not there before its second.
  const furt = at.find((p) => p.target === "places/furt")!;
  assert.deepEqual([furt.x, furt.y], [640 + 200, 360 - 100]);
  assert.equal(at.some((p) => p.target === "flashes/0"), false);
  assert.equal(spots(s, momentOf(s, 5), view, W, H, 1).some((p) => p.target === "flashes/0"), true);
});

// ---- Dragging (#250) -------------------------------------------------------------------------------------------------

test("Drag: a move and its lock are one undo step; the ground check runs at once and names a boat on land", async () => {
  const dir = inventedProject();
  const boat = { id: "b", element: "boat", side: "carthage", count: 1, basis: "invented", keys: [{ at: "eins", points: [[0, 0]], alpha: 1 }] };
  writeFileSync(join(dir, "content", "scenes", "s.json"), JSON.stringify({ ...sceneFile, places: { furt: { at: [1000, 500], why: "invented" } }, groups: [...sceneFile.groups, boat] }));
  const { server, url } = await startStudio(dir);
  servers.push(server);
  type C = { checks: Record<string, { errors: string[]; objects: Record<string, string[]> }> };
  const before = (await (await fetch(`${url}checks?scene=s`)).json()) as C;
  assert.deepEqual(Object.keys(before.checks.s!.objects), ["groups/b"]);
  assert.match(before.checks.s!.objects["groups/b"]![0]!, /a boat floats, but stands on land/);
  assert.equal((await fetch(`${url}checks?scene=..%2Fx`)).status, 404);
  const r = (await (await fetch(`${url}session/apply`, { method: "POST", body: JSON.stringify({ ops: [{ op: "move", scene: "s", target: "places/furt", by: [250, -120] }, { op: "lock", scene: "s", target: "places/furt" }], note: "gezogen" }) })).json()) as C & { session: { batches: number; steps: number } };
  assert.deepEqual([r.session.batches, r.session.steps], [1, 2]);
  assert.ok(r.checks.s!.objects["groups/b"], "the ground check runs with every change");
  const file = JSON.parse(readFileSync(join(dir, "content", "scenes", "s.json"), "utf8")) as SceneFile;
  assert.deepEqual(file.places!.furt, { at: [1250, 380], why: "invented", locked: true });
  // One undo takes back the move and the lock together.
  await post(url, "session/undo");
  assert.deepEqual((JSON.parse(readFileSync(join(dir, "content", "scenes", "s.json"), "utf8")) as SceneFile).places!.furt, { at: [1000, 500], why: "invented" });
});

// ---- Retiming (#251) -------------------------------------------------------------------------------------------------

test("Retime: a second is written as beat + offset, never bare seconds; a text and a group key move in time, locked", async () => {
  const { retimeOp } = await import("../src/studio/inspect.ts");
  const { beatTimeOf: bt } = await import("../src/scene/keys.ts");
  const { beatTimes } = await import("../src/scene/model.ts");
  const beats = beatTimes(script, sceneFile.timing);
  const beatTime = (_: unknown, t: number) => bt(t, beats);
  assert.deepEqual([0, 0.004, 2.26, 3.5, 4.97].map((t) => beatTime(beats, t)), ["eins", "eins", "eins +2.26", "zwei", "zwei +1.47"]);
  assert.deepEqual(retimeOp("s", "groups/g", "keys/1", "zwei +1"), { op: "retime", scene: "s", target: "groups/g/keys/1", at: "zwei +1" });
  assert.deepEqual(retimeOp("s", "groups/g", "afloat/0/to", "zwei"), { op: "retime", scene: "s", target: "groups/g/afloat/0", to: "zwei" });
  assert.deepEqual(retimeOp("s", "texts/0", "from", "eins +1"), { op: "retime", scene: "s", target: "texts/0", from: "eins +1" });
  assert.throws(() => retimeOp("s", "texts/0", "seconds", "1"), /no time/);
  const dir = inventedProject();
  const { server, url } = await startStudio(dir);
  servers.push(server);
  const r = await post(url, "session/apply", { ops: [retimeOp("s", "texts/0", "from", beatTime(beats, 4.0)), { op: "lock", scene: "s", target: "texts/0" }] });
  assert.equal(r.status, 200, r.refused);
  await post(url, "session/apply", { ops: [retimeOp("s", "groups/g", "keys/1", beatTime(beats, 5.2))] });
  const file = JSON.parse(readFileSync(join(dir, "content", "scenes", "s.json"), "utf8")) as SceneFile;
  assert.deepEqual([file.texts[0]!.from, file.texts[0]!.locked, file.groups[0]!.keys[1]!.at], ["zwei +0.5", true, "zwei +1.7"]);
  assert.ok(!/^\d/.test(file.groups[0]!.keys[1]!.at), "never bare seconds");
});

// ---- Checks on every change (#253), evidence for hand edits (#254) ---------------------------------------------------

test("Evidence: a thing changed by hand says what backs it; the check names it, and keep waits until it does", async () => {
  const { backing, handEditProblems } = await import("../src/studio/evidence.ts");
  assert.deepEqual([backing({ facts: ["f"] }), backing({ assume: "x" }), backing({ why: " " }), backing({ without_fact: "label" }), backing({})], ["facts", "assume", null, "without_fact", null]);
  assert.deepEqual(handEditProblems({ ...sceneFile, places: { a: { at: [0, 0], why: "", locked: true }, b: { at: [0, 0], why: "ford" } }, groups: [{ ...sceneFile.groups[0]!, locked: true }], texts: [{ ...sceneFile.texts[0]!, locked: true }] }), [
    "places/a: placed by hand; say why it stands there in one line (why), or name its facts",
    "groups/g: changed by hand; name its facts, say what is assumed (assume), or why in one line (why)",
  ]);
  const { problemTarget } = await import("../src/studio/serve.ts");
  assert.deepEqual([problemTarget("groups/g: changed by hand"), problemTarget("group hanno moves too fast"), problemTarget("a film uses x")], ["groups/g", "groups/hanno", null]);
  const dir = inventedRepo();
  const { server, url } = await startStudio(dir, { keep: { push: false } });
  servers.push(server);
  const clean = (await (await fetch(`${url}checks?scene=s`)).json()) as { checks: Record<string, { errors: string[]; warnings: string[]; objects: Record<string, string[]> }> };
  assert.deepEqual(clean.checks.s!.errors, []);
  const moved = (await (await fetch(`${url}session/apply`, { method: "POST", body: JSON.stringify({ ops: [{ op: "move", scene: "s", target: "groups/g", by: [100, 0] }, { op: "lock", scene: "s", target: "groups/g" }] }) })).json()) as { checks: typeof clean.checks };
  assert.match(moved.checks.s!.errors.join("\n"), /groups\/g: changed by hand/);
  assert.ok(moved.checks.s!.objects["groups/g"]?.length);
  const refused = await post(url, "session/keep");
  assert.equal(refused.status, 409);
  assert.match(refused.refused ?? "", /the checks find errors in s \(1\)/);
  assert.equal(refused.session.open, true, "a refused keep leaves the session open");
  const why = (await (await fetch(`${url}session/apply`, { method: "POST", body: JSON.stringify({ ops: [{ op: "set", scene: "s", target: "groups/g", field: "why", value: "the column keeps to the valley floor" }] }) })).json()) as { checks: typeof clean.checks };
  assert.deepEqual(why.checks.s!.errors, []);
  const kept = await post(url, "session/keep");
  assert.equal(kept.status, 200, kept.refused);
});

// ---- Replace (#252) --------------------------------------------------------------------------------------------------

test("Replace: the elements a group may become, same family first; the replacement keeps place, times and side, as one step", async () => {
  const dir = inventedProject();
  const { server, url } = await startStudio(dir);
  servers.push(server);
  const r = (await (await fetch(`${url}elements?scene=s&target=groups/g`)).json()) as { candidates: { id: string; fits: boolean; release: string }[] };
  const ids = r.candidates.map((c) => c.id);
  assert.ok(!ids.includes("counter.column"), "not the element it is now");
  assert.ok(ids.includes("counter.foot") && ids.includes("boat"));
  assert.ok(ids.indexOf("counter.foot") < ids.indexOf("boat"), "a counter for a counter first");
  assert.ok(r.candidates.every((c) => c.release === "unreleased"));
  assert.equal((await fetch(`${url}elements?scene=s&target=texts/0`)).status, 409);
  const before = JSON.parse(readFileSync(join(dir, "content", "scenes", "s.json"), "utf8")) as SceneFile;
  const done = await post(url, "session/apply", { ops: [{ op: "replace", scene: "s", target: "groups/g", element: "counter.foot" }, { op: "lock", scene: "s", target: "groups/g" }] });
  assert.equal(done.status, 200, done.refused);
  const after = JSON.parse(readFileSync(join(dir, "content", "scenes", "s.json"), "utf8")) as SceneFile;
  const g = after.groups[0]!;
  assert.deepEqual([g.element, g.side, g.keys, g.locked], ["counter.foot", "carthage", before.groups[0]!.keys, true]);
});

// ---- Timeline and keys (#255, #256, #257) ----------------------------------------------------------------------------

test("Timeline: a track per object, keyed lists on one track; a word's in and out as a bar", async () => {
  const { objects } = await import("../src/studio/inspect.ts");
  const { fitting, tracks } = await import("../src/web/timeline.ts");
  const { resolve: resolveScene } = await import("../src/scene/model.ts");
  const s = resolveScene({ ...sceneFile, places: { furt: { at: [0, 0], why: "x" } } }, script, route, {}, {});
  const all = tracks(objects(s));
  assert.deepEqual(all.map((t) => t.name), ["Kamera", "g · 3 counter.column", "„Tag 9“"]);
  assert.deepEqual(all[1]!.marks.map((m) => [m.field, m.second]), [["keys/0", 0], ["keys/1", 3.5]]);
  assert.deepEqual(all[2]!.bars.map((b) => [b.from, b.to]), [[0.5, 7.5]]);
  assert.equal(all[2]!.marks.length, 0);
  assert.deepEqual(all[0]!.marks.map((m) => m.o.target), ["camera/0", "camera/1"]);
  assert.equal(all[0]!.target, "camera/0");
  // "ganz" shows the whole scene at any length (#386): 158 px of names and 20 px of rest beside it.
  for (const seconds of [8.5, 553.6, 1200]) assert.ok(Math.abs(fitting(861, seconds) * seconds - (861 - 178)) < 1e-6);
});

test("Keys: a camera key from the picture as it stands, at beat + offset, locked, in time order; a group key overrides the rule from there", async () => {
  const { keyHere, withKey, whatMoves } = await import("../src/scene/keys.ts");
  const { beatTimes, resolve: resolveScene, momentOf } = await import("../src/scene/model.ts");
  const beats = beatTimes(script, sceneFile.timing);
  const key = keyHere(2.25, beats, { x: 1234.4, y: -55.6, width_km: 7.5 }, "out", 1);
  assert.deepEqual(key, { at: "eins +2.25", seconds: 1, look: [1234, -56], width_km: 7.5, ease: "out" });
  const index = withKey(sceneFile.camera, key, beats).indexOf(key);
  assert.equal(index, 1);
  const dir = inventedProject();
  const { server, url } = await startStudio(dir);
  servers.push(server);
  const r = await post(url, "session/apply", { ops: [{ op: "key", scene: "s", target: "camera", key }, { op: "lock", scene: "s", target: `camera/${index}` }] });
  assert.equal(r.status, 200, r.refused);
  let file = JSON.parse(readFileSync(join(dir, "content", "scenes", "s.json"), "utf8")) as SceneFile;
  assert.deepEqual(file.camera.map((k) => k.at), ["eins", "eins +2.25", "zwei"]);
  assert.deepEqual(file.camera[1], { ...key, locked: true });
  // The picture at that second goes through the key.
  const s = resolveScene(file, script, route, {}, {});
  const v = momentOf(s, 2.25 + 1).view;
  assert.deepEqual([Math.round(v.x), Math.round(v.y), Math.round(v.mpu * 1280)], [1234, -56, 7500]);
  // A group's key where its marks stand: the inspector line says a key moves it from there.
  const marks = momentOf(s, 5).marks.filter((k) => k.group === "g");
  const gkey = { at: "zwei +1.5", points: marks.map((k) => [Math.round(k.x), Math.round(k.y)]), alpha: 1, ease: "in-out" };
  const g = await post(url, "session/apply", { ops: [{ op: "key", scene: "s", target: "groups/g/keys", key: gkey }, { op: "set", scene: "s", target: "groups/g", field: "why", value: "it halts here" }, { op: "lock", scene: "s", target: "groups/g" }] });
  assert.equal(g.status, 200, g.refused);
  file = JSON.parse(readFileSync(join(dir, "content", "scenes", "s.json"), "utf8")) as SceneFile;
  assert.equal(file.groups[0]!.keys.length, 3);
  assert.match(whatMoves(resolveScene(file, script, route, {}, {}), "g", 6) ?? "", /^key at zwei \+1\.5/);
});

// ---- The five repairs (#384 to #388) -----------------------------------------------------------------------------------

test("Wheel: a turn changes the width by a few per cent, out to the whole stage and never with a jump", async () => {
  const { zoomed, zoomLimits } = await import("../src/web/free-view.ts");
  // As wide as the campaign stage, where the old limit cut 2,400 km to 154 km at the first turn.
  const box = { west: -1.2e6, east: 1.2e6, south: -5e5, north: 5e5, cell: 500 };
  const [near, far] = zoomLimits(box);
  assert.equal(far * 1280, 2.4e6);
  const start = { x: 0, y: 0, mpu: far };
  for (const [delta, mode] of [[-100, 0], [-3, 1], [-1, 0]] as const) {
    const v = zoomed(start, box, delta, mode, 0, 0);
    assert.ok(v.mpu < far && v.mpu > far * 0.9, `${delta} in mode ${mode}: ${v.mpu / far}`);
  }
  let v = zoomed(start, box, -100, 0, 300, -100);
  assert.ok(Math.abs(v.x + 300 * v.mpu - 300 * far) < 1e-6 && Math.abs(v.y + 100 * v.mpu - 100 * far) < 1e-6, "the point under the pointer stays");
  for (let i = 0; i < 200; i++) v = zoomed(v, box, -100, 0, 0, 0);
  assert.equal(v.mpu, near);
  for (let i = 0; i < 200; i++) v = zoomed(v, box, 100, 0, 0, 0);
  assert.equal(v.mpu, far, "and back out again");
  // A scene camera outside the limits is not pulled to them.
  assert.equal(zoomed({ x: 0, y: 0, mpu: far * 3 }, box, 100, 0, 0, 0).mpu, far * 3);
  assert.equal(zoomed({ x: 0, y: 0, mpu: near / 3 }, box, -100, 0, 0, 0).mpu, near / 3);
});

test("German: what the checks and refusals say reaches the owner in German; what is unknown is shown and marked", async () => {
  const { german, known } = await import("../src/studio/german.ts");
  const { paceProblems } = await import("../src/scene/pace-check.ts");
  const { groundProblems } = await import("../src/scene/ground-check.ts");
  const { handEditProblems } = await import("../src/studio/evidence.ts");
  const { resolve: resolveScene } = await import("../src/scene/model.ts");
  const { Studio } = await import("../src/studio/journal.ts");
  const s = resolveScene(sceneFile, script, route, {}, {});
  const said = [
    ...paceProblems(s, [{ group: "g", from: 3.5, to: 4.9, top: 149 }] as unknown as Parameters<typeof paceProblems>[1]),
    ...(["water", "land"] as const).flatMap((want) => groundProblems(s, Array.from({ length: 8 }, (_, i) => ({ group: "g", element: "ship", want, mark: 1, from: i, to: i + 0.4, at: [10, 20] })) as unknown as Parameters<typeof groundProblems>[1])),
    ...handEditProblems({ ...sceneFile, places: { furt: { at: [0, 0], locked: true } }, groups: [{ ...sceneFile.groups[0]!, locked: true }] } as unknown as SceneFile),
  ];
  assert.equal(said.length, 5);
  // The refusals the page's own controls can meet, from the real journal.
  const dir = inventedProject();
  const st = new Studio(dir);
  const refusal = (ops: unknown[]) => {
    try {
      st.apply(ops as Parameters<typeof st.apply>[0], "owner");
    } catch (e) {
      return said.push((e as Error).message);
    }
    assert.fail(`not refused: ${JSON.stringify(ops)}`);
  };
  refusal([{ op: "set", scene: "s", target: "texts/9", field: "text", value: "x" }]);
  refusal([{ op: "move", scene: "s", target: "texts/0", by: [100, 100] }]);
  refusal([{ op: "retime", scene: "s", target: "texts/0", at: undefined, from: "drei" }]);
  refusal([{ op: "set", scene: "s", target: "texts/0", field: "text", value: "x" }, { op: "replace", scene: "s", target: "texts/0", element: "ship" }]);
  refusal([{ op: "set", scene: "nichts", target: "texts/0", field: "text", value: "x" }]);
  for (const l of sceneList(dir)) if (l.problem && l.id !== "broken") said.push(l.problem);
  for (const text of said) assert.ok(known(text), `no German for: ${text}`);
  assert.equal(german("something new"), "Meldung des Studios (englisch): something new");
});

test("Session: undo asks before it takes back the agent's step; an action that rests on an older file is refused", async () => {
  const { Studio } = await import("../src/studio/journal.ts");
  const dir = inventedProject();
  const { server, url } = await startStudio(dir);
  servers.push(server);
  type State = { sha: string; agent: number; batches: number; last: { who: string; note: string | null }[] };
  const look = async () => (await (await fetch(`${url}session?scene=s`)).json()) as State;
  const before = (await look()).sha;
  assert.equal(before, sha(join(dir, "content", "scenes", "s.json")));
  await post(url, "session/apply", rename("Tag 10"));
  // The agent works in another process, on the same journal.
  new Studio(dir).apply([{ op: "set", scene: "s", target: "camera/1", field: "width_km", value: 14 }] as Parameters<InstanceType<typeof Studio>["apply"]>[0], "agent", { note: "näher heran" });
  const now = await look();
  assert.deepEqual([now.batches, now.agent, now.last.map((b) => [b.who, b.note])], [2, 1, [["owner", null], ["agent", "näher heran"]]]);
  const asked = (await post(url, "session/undo")) as Awaited<ReturnType<typeof post>> & { theirs?: { who: string; note: string } };
  assert.deepEqual([asked.status, asked.theirs?.who, asked.theirs?.note, asked.session.batches], [409, "agent", "näher heran", 2]);
  assert.equal((await post(url, "session/undo?theirs=1")).session.batches, 1);
  assert.equal((await post(url, "session/undo")).session.batches, 0);
  // The same change sent twice, as after a lost answer: the second finds another file and changes nothing.
  const base = (await look()).sha;
  assert.equal((await post(url, `session/apply?scene=s&base=${base}`, rename("Tag 12"))).status, 200);
  const twice = (await post(url, `session/apply?scene=s&base=${base}`, rename("Tag 13"))) as Awaited<ReturnType<typeof post>> & { stale?: boolean };
  assert.deepEqual([twice.status, twice.stale, textOf(dir)], [409, true, "Tag 12"]);
});

/** A page in headless Chrome, driven over its debugging port: real clicks, drags, wheel and keys. */
async function drive(address: string) {
  const profile = mkdtempSync(join(tmpdir(), "studio-drive-"));
  made.push(profile);
  const child = spawn(chromePath(), [...CHROME_FLAGS, `--user-data-dir=${profile}`, "--remote-debugging-port=0", "--window-size=1280,900", "about:blank"], { stdio: "ignore" });
  const until = async <T>(what: string, f: () => Promise<T | undefined | false> | T | undefined | false, seconds = 40): Promise<T> => {
    for (const end = Date.now() + seconds * 1000; Date.now() < end; await new Promise((ok) => setTimeout(ok, 50))) {
      const v = await f();
      if (v) return v;
    }
    throw new Error(`waited ${seconds} s for ${what}`);
  };
  servers.push({ close: () => child.kill("SIGKILL") });
  const port = await until("Chrome", () => {
    try {
      return readFileSync(join(profile, "DevToolsActivePort"), "utf8").split("\n")[0];
    } catch {
      return undefined;
    }
  });
  const target = await until("a tab", async () => ((await (await fetch(`http://127.0.0.1:${port}/json`)).json()) as { type: string; webSocketDebuggerUrl: string }[]).find((x) => x.type === "page"));
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((ok) => ws.addEventListener("open", ok));
  let id = 0;
  const open = new Map<number, (v: { result?: never; error?: { message: string } }) => void>();
  ws.addEventListener("message", (m) => {
    const v = JSON.parse(String(m.data));
    open.get(v.id)?.(v);
  });
  const call = async (method: string, params: object = {}) => {
    const n = ++id;
    const v = await new Promise<{ result?: { result?: { value?: unknown }; exceptionDetails?: unknown }; error?: { message: string } }>((ok) => (open.set(n, ok as never), ws.send(JSON.stringify({ id: n, method, params }))));
    if (v.error || v.result?.exceptionDetails) throw new Error(`${method}: ${JSON.stringify(v.error ?? v.result?.exceptionDetails)}`);
    return v.result!;
  };
  const value = async <T>(js: string) => (await call("Runtime.evaluate", { expression: js, returnByValue: true, awaitPromise: true })).result!.value as T;
  const mouse = (type: string, x: number, y: number, more: object = {}) => call("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1, ...more });
  const key = async (k: string, code: string, vk: number, modifiers = 0) => {
    for (const type of ["keyDown", "keyUp"]) await call("Input.dispatchKeyEvent", { type, key: k, code, windowsVirtualKeyCode: vk, modifiers });
  };
  await call("Page.navigate", { url: address });
  await until("the editor", () => value<boolean>("document.body?.dataset.ready === '1'"));
  return { value, mouse, key, until, close: () => (ws.close(), child.kill("SIGKILL")) };
}

test("Editor in Chrome: a click never frees the camera and Play shows the film; the agent's change appears, named; a dead server is said, and trying again works", { skip: !hasChrome() && "Chrome not found" }, async () => {
  const { Studio } = await import("../src/studio/journal.ts");
  const dir = inventedProject();
  const { server, url } = await startStudio(dir, { look: {} });
  servers.push(server);
  const p = await drive(`${url}?scene=s`);
  const free = () => p.value<boolean>("studio.free()");
  const view = () => p.value<{ x: number; y: number; mpu: number }>("studio.view()");
  const notice = (subject: string) => p.value<string>(`document.querySelector('[data-subject="${subject}"]')?.innerText ?? ""`);
  const widthOf = () => (JSON.parse(readFileSync(join(dir, "content", "scenes", "s.json"), "utf8")) as SceneFile).camera[1]!.width_km;
  const press = (text: string) => p.value<boolean>(`(() => { const b = [...document.querySelectorAll("button")].find((x) => x.textContent === ${JSON.stringify(text)}); b?.click(); return !!b; })()`);
  const c = await p.value<{ x: number; y: number }>("(() => { const r = document.querySelector('#stage canvas').getBoundingClientRect(); return { x: r.x + r.width / 4, y: r.y + r.height / 3 }; })()");
  try {
    // #384: it opens in the film's camera; a click leaves it there; a drag begins the free view, and the page says so.
    assert.equal(await free(), false);
    await p.mouse("mousePressed", c.x, c.y);
    await p.mouse("mouseReleased", c.x, c.y);
    assert.equal(await free(), false, "a click");
    await p.mouse("mousePressed", c.x, c.y);
    await p.mouse("mouseMoved", c.x + 40, c.y + 10, { buttons: 1 });
    await p.mouse("mouseReleased", c.x + 40, c.y + 10);
    assert.equal(await free(), true, "a drag");
    assert.match(await p.value("document.querySelector('#view').innerText"), /Freie Ansicht · der Film ändert sich nicht/);
    // #385: one small turn of the wheel is a small change.
    const wide = (await view()).mpu;
    await p.mouse("mouseWheel", c.x, c.y, { button: "none", deltaX: 0, deltaY: 100 });
    const wider = await p.until("the wheel", async () => ((await view()).mpu !== wide ? (await view()).mpu : undefined));
    assert.ok(wider / wide > 1 && wider / wide < 1.1, String(wider / wide));
    // Shift and space play in the free view; space alone goes back to the film's camera and stays in it.
    await p.key(" ", "Space", 32, 8);
    assert.equal(await free(), true);
    await p.key(" ", "Space", 32);
    await p.key(" ", "Space", 32);
    assert.equal(await free(), false, "Play shows the film");
    await p.until("the film to run", () => p.value<boolean>("studio.time() > 0.3"));
    assert.equal(await free(), false);
    // Turning the wheel while it plays pauses the film.
    await p.mouse("mouseWheel", c.x, c.y, { button: "none", deltaX: 0, deltaY: 100 });
    await p.until("the free view", free);
    assert.match(await p.value("document.querySelector('#bar button').innerText"), /Abspielen/);
    await p.key("c", "KeyC", 67);
    assert.equal(await free(), false);

    // #386: the whole scene fits, the camera is the first track.
    assert.ok(await p.value("(() => { const s = document.querySelector('#timeline .scroll'); return s.scrollWidth <= s.clientWidth; })()"));
    assert.equal(await p.value("document.querySelectorAll('#timeline .name')[1].innerText"), "Kamera");
    // Zoomed in and scrolled, the names stay at the left edge.
    for (let i = 0; i < 6; i++) await press("+");
    const left = "(() => { const s = document.querySelector('#timeline .scroll'); s.scrollLeft = 1e6; return [s.scrollLeft > 500, ...[...s.querySelectorAll('.name')].map((n) => Math.round(n.getBoundingClientRect().left - s.getBoundingClientRect().left))]; })()";
    assert.deepEqual([...new Set(await p.value<unknown[]>(left))], [true, 0]);

    // #388: the agent's change shows by itself, with whose it was; undo asks before it takes it back.
    await p.value(`studio.apply(${JSON.stringify(rename("Tag 10").ops)})`);
    new Studio(dir).apply([{ op: "set", scene: "s", target: "camera/1", field: "width_km", value: 14 }] as Parameters<InstanceType<typeof Studio>["apply"]>[0], "agent", { note: "näher heran" });
    await p.until("the agent's change", () => p.value<boolean>("studio.scene().file.camera[1].width_km === 14"), 10);
    assert.match(await notice("outside"), /Der Agent hat etwas geändert: näher heran/);
    await p.key("z", "KeyZ", 90, 2);
    await p.until("the question", async () => /vom Agenten: näher heran.*Trotzdem zurücknehmen/s.test(await notice("change")), 10);
    assert.equal(widthOf(), 14);
    await press("Ja, zurücknehmen");
    await p.until("the undo", () => widthOf() === 16, 10);
    await p.until("the page after it", () => p.value<boolean>("studio.scene().file.camera[1].width_km === 16"), 10);

    // #387: a server that is gone is said, and stays said; once it is back, trying again makes the change.
    await p.value("window.realFetch = window.fetch; window.fetch = () => Promise.reject(new TypeError('Failed to fetch')); 1");
    await p.value(`studio.apply(${JSON.stringify(rename("Tag 12").ops)}).then(() => 1)`);
    assert.match(await notice("change"), /Nicht gespeichert\. Das Studio antwortet nicht/);
    await p.value("window.fetch = window.realFetch; 1");
    assert.equal(textOf(dir), "Tag 10");
    await p.value("document.querySelector('#bar input').dispatchEvent(new Event('input')); 1");
    assert.match(await notice("change"), /Nicht gespeichert/, "a redraw does not write over it");
    await press("Nochmal versuchen");
    await p.until("the change", () => textOf(dir) === "Tag 12", 10);
    await p.until("the notice to go", async () => (await notice("change")) === "", 10);
  } finally {
    p.close();
  }
});

test("Checks: they run in a thread of their own, so the server goes on; an edit during a run gets a run after it (#429)", async () => {
  const dir = inventedProject();
  const { server, url, studio } = await startStudio(dir);
  servers.push(server);
  // The server's thread is free while the checks run: its own next turn comes before their answer.
  let free = false;
  setImmediate(() => (free = true));
  const first = checksInThread(dir, "s").then(() => assert.ok(free));
  studio.apply([{ op: "move", scene: "s", target: "groups/g", by: [100, 0] }, { op: "lock", scene: "s", target: "groups/g" }], "owner");
  const [second, third] = [checksInThread(dir, "s"), checksInThread(dir, "s")];
  assert.equal(second, third, "all who ask during a run share the one after it");
  await first;
  assert.match((await second).errors.join("\n"), /groups\/g: changed by hand/);
  const page = (await (await fetch(`${url}checks?scene=s`)).json()) as { checks: Record<string, unknown> };
  assert.deepEqual(page.checks.s, await second);
});
