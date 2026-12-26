/**
 * The editor's painted map (#368): kept from edit to edit, painted by workers, saved on disk, and the same picture as
 * the one stills and films paint for themselves. An invented stage in a temporary folder.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildFrom, type StageConfig } from "../src/map/build.ts";
import { body, CHROME_FLAGS, chromePath, serveSite } from "../src/map/stills.ts";
import { sceneSite } from "../src/scene/command.ts";
import { paintedKey, paintedRoute } from "../src/studio/painted.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const made: string[] = [];
const servers: Server[] = [];
afterEach(async () => {
  while (servers.length) servers.pop()!.close();
  while (made.length) await removed(made.pop()!);
});

/** Chrome's helper processes outlive it for a moment and still write into the profile. rmSync's own retries only repeat
 * the last rmdir and never look for the new files, so the whole removal is repeated. */
async function removed(dir: string): Promise<void> {
  for (let i = 0; ; i++) {
    try {
      return rmSync(dir, { recursive: true, force: true });
    } catch (e) {
      if (i >= 25) throw e;
      await new Promise((r) => setTimeout(r, 200));
    }
  }
}

/** A hilly stage with a river of 20 m cells (so it has banks) and a scene lit by two rungs, all invented. */
function project(): string {
  const dir = mkdtempSync(join(tmpdir(), "studio-paint-"));
  made.push(dir);
  const [width, height, step] = [360, 240, 1 / 3600];
  const z = new Float32Array(width * height).map((_, c) => 120 + 500 * Math.abs((c % width) / width - 0.5) + 60 * Math.sin(c / width / 9) + Math.floor(c / width) * 0.2);
  const water = new Uint8Array(width * height).map((_, c) => (Math.abs((c % width) - width / 2) < 5 ? 3 : 0));
  const cfg: StageConfig = {
    projection: { lon0: 7.05, lat0: 45.0, k0: 1 },
    stage: { west: -2400, east: 2400, south: -1360, north: 1360, cell: 20 },
    water: { west: -3000, east: 3000, south: -2200, north: 2200, cell: 40, riverKm2: 1, plain: { radius: 500, relief: 20, km2: 50 } },
    tiles: [],
    relief: { azimuth: 315, altitude: 45, flat: 160, top: 4000 },
  };
  const built = buildFrom(cfg, { width, height, west: 7.0, north: 45.0333, step, z, water }, { lon: 7.05, lat: 45.0 });
  const map = join(dir, "data", "cache", "map", "test");
  for (const d of [map, join(dir, "content", "scenes"), join(dir, "content", "scripts"), join(dir, "data", "map")]) mkdirSync(d, { recursive: true });
  for (const [k, v] of Object.entries(built.outputs)) writeFileSync(join(map, k), v);
  writeFileSync(join(dir, "content", "scripts", "s.json"), JSON.stringify({ title: "Invented", beats: [{ id: "eins", text: "Ein zwei drei vier fünf sechs.", see: "x" }] }));
  writeFileSync(join(dir, "content", "scenes", "s.json"), JSON.stringify({
    format: 1, title: "Erfunden", script: "s", stage: "test", timing: { words_per_minute: 120, pause: 0.5, tail: 1, how: "test" },
    near: [[-600, -300], [600, 300]], time: [{ at: "eins", light: "day", assume: "invented" }, { at: "eins +2", light: "evening", assume: "invented" }],
    camera: [{ at: "eins", look: [0, 0], width_km: 3 }], groups: [], texts: [],
  }));
  return dir;
}

/** Serves the project with a page of the test's own; `done` is what the page sends back. */
async function serve(dir: string, page: string): Promise<{ url: string; done: Promise<string> }> {
  writeFileSync(join(dir, "content", "page.ts"), page);
  const site = sceneSite(dir, "test", "/content/page.ts", ROOT);
  let [ok, no]: [(s: string) => void, (e: Error) => void] = [() => {}, () => {}];
  const done = new Promise<string>((a, b) => ([ok, no] = [a, b]));
  done.catch(() => {});
  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    if (await paintedRoute(dir, ROOT, url, req, res)) return;
    if (req.method === "POST") {
      const text = (await body(req)).toString("utf8");
      res.end();
      return url.pathname === "/done" ? ok(text) : no(new Error(text));
    }
    serveSite(site, req, res);
  });
  servers.push(server);
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  return { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/`, done };
}

const hasChrome = () => {
  try {
    return existsSync(chromePath());
  } catch {
    return false;
  }
};

const PAGE = `
import { momentOf } from "/scene/model.ts";
import { drawFrame } from "/web/frame.ts";
import { loadScene } from "/web/scene-load.ts";
import { PaintStore } from "/web/paint-store.ts";
const look = { look: "painted" };
let workers = 0;
const W = window.Worker;
window.Worker = class extends W { constructor(...a) { super(...a); workers++; } };
const shot = (x, t) => {
  const c = document.createElement("canvas");
  [c.width, c.height] = [1280, 720];
  const g = c.getContext("2d");
  drawFrame(g, x.assets, x.scene, momentOf(x.scene, t), 1);
  return g.getImageData(0, 0, 1280, 720).data;
};
/** Pixels that differ, and by how much at most. */
const differ = (a, b) => { let [n, most] = [0, 0]; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { n++; most = Math.max(most, Math.abs(a[i] - b[i])); } return [n, most]; };
/** Draws until a drawing asks for no tile that is not in. */
const settled = async (x, store) => { for (let q = 0; q < 200; q++) { shot(x, 0.5); shot(x, 3.4); const p = x.assets.painted.tilePainter; if (!p.busy.size && !p.wanted.size) return; await new Promise((r) => setTimeout(r, 100)); } throw new Error("tiles never came in"); };
const run = async () => {
  const film = await loadScene("s", look);
  const [day, evening] = [shot(film, 0.5), shot(film, 3.4)];
  const store = new PaintStore();
  const first = await loadScene("s", look, store);
  const before = shot(first, 0.5);
  await settled(first, store);
  const out = { filmWorkers: 0, firstWorkers: workers, waits: differ(before, day)[0] > 0, first: [differ(shot(first, 0.5), day), differ(shot(first, 3.4), evening)] };
  workers = 0;
  const again = await loadScene("s", look, store);
  out.kept = again.assets.painted === first.assets.painted && workers === 0 && differ(shot(again, 0.5), day)[0] === 0;
  // What the workers paint is saved a moment after it is shown.
  for (let q = 0; q < 100; q++) { const { files } = await (await fetch("/painted?stage=test")).json(); if (["shared", "lit-day", "lit-evening"].every((n) => files.some((f) => f.startsWith(n) && f.endsWith(".json"))) && files.filter((f) => /^tile.*json$/.test(f)).length >= first.assets.painted.landTiles.size) break; await new Promise((r) => setTimeout(r, 100)); }
  const fresh = new PaintStore();
  const saved = await loadScene("s", look, fresh);
  await settled(saved, fresh);
  out.savedWorkers = workers;
  out.saved = [differ(shot(saved, 0.5), day), differ(shot(saved, 3.4), evening)];
  out.tiles = first.assets.painted.landTiles.size;
  await fetch("/done", { method: "POST", body: JSON.stringify(out) });
};
run().catch((e) => fetch("/fail", { method: "POST", body: String(e?.stack ?? e) }));
`;

test("Editor: worker-painted and kept maps give the film's picture byte for byte; a saved map opens without painting", { skip: !hasChrome() && "Chrome not found" }, async () => {
  const { url, done } = await serve(project(), PAGE);
  const profile = mkdtempSync(join(tmpdir(), "studio-chrome-"));
  made.push(profile);
  const chrome = spawn(chromePath(), [...CHROME_FLAGS, `--user-data-dir=${profile}`, url], { stdio: "ignore" });
  try {
    const out = JSON.parse(await Promise.race([done, new Promise<never>((_, no) => setTimeout(() => no(new Error("no answer in 60 s")), 60000).unref())]));
    assert.ok(out.tiles > 0 && out.firstWorkers >= 4, JSON.stringify(out));
    assert.equal(out.waits, true, "the first picture did not wait for its tiles");
    assert.deepEqual(out.first, [[0, 0], [0, 0]], "a worker painted something else than the film");
    assert.equal(out.kept, true, "a second load painted again");
    assert.equal(out.savedWorkers, 0, "a saved map was painted again");
    // PNG keeps colour and opacity apart, so half-clear pixels may come back a step off; only the editor shows them.
    for (const [, most] of out.saved) assert.ok(most <= 3, JSON.stringify(out.saved));
  } finally {
    const gone = new Promise((r) => chrome.once("exit", r));
    chrome.kill();
    await gone;
  }
});

test("Editor: a saved map lapses with the stage or the painting code, and stays in its folder", async () => {
  const dir = project();
  const { url } = await serve(dir, "");
  const key = async () => ((await (await fetch(`${url}painted?stage=test`)).json()) as { key: string; files: string[] });
  const post = (path: string) => fetch(`${url}painted/test/${path}`, { method: "POST", body: "{}" });
  const a = await key();
  assert.deepEqual(a.files, []);
  assert.equal((await post(`${a.key}/shared.json`)).status, 200);
  assert.deepEqual((await key()).files, ["shared.json"]);
  assert.equal(await (await fetch(`${url}painted/test/${a.key}/shared.json`)).text(), "{}");
  for (const bad of [`${a.key}/..%2F..%2Fx.json`, `${a.key}/x.ts`, `nokey/x.json`]) assert.equal((await post(bad)).status, 404, bad);
  assert.equal((await fetch(`${url}painted?stage=..%2Ftest`)).status, 404);
  const stage = join(dir, "data", "cache", "map", "test", "stage.json");
  writeFileSync(stage, `${readFileSync(stage, "utf8")} `);
  const b = await key();
  assert.notEqual(b.key, a.key);
  assert.deepEqual(b.files, []);
  assert.equal((await post(`${a.key}/shared.json`)).status, 409, "a page of the old stage wrote into the new maps");
  // The maps before are kept once, older ones go.
  await post(`${b.key}/shared.json`);
  writeFileSync(stage, `${readFileSync(stage, "utf8")}  `);
  const c = await key();
  await post(`${c.key}/shared.json`);
  assert.deepEqual(readdirSync(join(dir, "data", "cache", "painted", "test")).sort(), [b.key, c.key].sort());
  // Other painting code, other key.
  const code = mkdtempSync(join(tmpdir(), "studio-code-"));
  made.push(code);
  mkdirSync(join(code, "src", "web"), { recursive: true });
  for (const f of ["painted.ts", "ground-shapes.ts", "land.ts", "theme.ts", "ground.ts", "paint-worker.ts"]) writeFileSync(join(code, "src", "web", f), "x");
  assert.notEqual(paintedKey(dir, code, "test"), c.key);
});
