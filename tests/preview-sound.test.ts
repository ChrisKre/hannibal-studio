/**
 * The sound joins the picture (#428): while the stems load, the picture runs ahead on its own clock, and the sound
 * starts where the picture is by then, not where Play was pressed. The page's parts are stand-ins; no browser.
 */
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { soundPlayer } from "../src/web/sound.ts";

const g = globalThis as unknown as Record<string, unknown>;
const before = { document: g.document, fetch: g.fetch, AudioContext: g.AudioContext };
afterEach(() => void Object.assign(g, before));

/** Stand-ins for the page: `letIn` lets the stems arrive, `starts` are the seconds the sources began at. */
function page() {
  const starts: number[] = [];
  let letIn = () => {};
  let gate = new Promise<void>((ok) => (letIn = ok));
  let made = 0;
  const node = () => ({ style: {}, classList: { toggle() {} }, setAttribute() {}, append() {}, replaceChildren() {}, on: {} as Record<string, () => void>, addEventListener(k: string, f: () => void) { this.on[k] = f; }, value: "", title: "", textContent: "" });
  const nodes: ReturnType<typeof node>[] = [];
  g.document = { createElement: () => (nodes.push(node()), nodes.at(-1)) };
  g.AudioContext = class {
    currentTime = 0;
    destination = {};
    resume = async () => {};
    createGain = () => ({ gain: { value: 1 }, connect() {} });
    createBufferSource = () => ({ buffer: null, connect() {}, start: (_at: number, t: number) => void starts.push(t), stop() {} });
    decodeAudioData = async () => ({ duration: 100 });
  };
  g.fetch = async (url: string) => {
    // Every plan differs, so that a reload loads its stems again.
    if (url.startsWith("/sound/plan")) return { ok: true, json: async () => ({ plan: { take: "a", take_from: "first", placeholders: [], seconds: 100 + made++ }, takes: [] }) };
    await gate;
    return { ok: true, arrayBuffer: async () => new ArrayBuffer(0) };
  };
  return { starts, letIn: () => letIn(), hold: () => (gate = new Promise((ok) => (letIn = ok))), nodes };
}
const settle = () => new Promise((r) => setTimeout(r, 10));

test("Play before the sound is in: the sound joins where the picture is by then", async () => {
  const p = page();
  const s = soundPlayer("s");
  let t = 5;
  s.play(t, () => t);
  await settle();
  assert.equal(s.time(), null);
  t = 9;
  p.letIn();
  await settle();
  assert.deepEqual(p.starts, [9, 9, 9]);
  assert.equal(s.time(), 9);
});

test("stop before the sound is in: nothing starts", async () => {
  const p = page();
  const s = soundPlayer("s");
  s.play(5);
  s.stop();
  p.letIn();
  await settle();
  assert.deepEqual(p.starts, []);
});

test("an edit while playing: the sound comes back where the picture has got to, and Pause meanwhile keeps it silent", async () => {
  const p = page();
  const s = soundPlayer("s");
  p.letIn();
  let t = 5;
  s.play(t, () => t);
  await settle();
  p.starts.length = 0;
  p.hold();
  const first = s.reload();
  await settle();
  assert.equal(s.time(), null, "the picture runs on its own clock while the sound loads");
  t = 12;
  p.letIn();
  await first;
  await settle();
  assert.deepEqual(p.starts, [12, 12, 12]);
  p.starts.length = 0;
  p.hold();
  const second = s.reload();
  s.stop();
  p.letIn();
  await second;
  await settle();
  assert.deepEqual(p.starts, []);
});
