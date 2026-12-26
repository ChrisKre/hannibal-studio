/**
 * A scene's checks for the page, worked out in a thread of their own, so that the server goes on answering edits, undo
 * and map tiles meanwhile (#429).
 */
import { Worker } from "node:worker_threads";
import type { Checks } from "./serve.ts";

let thread: Worker | null = null;
let asked = 0;
const waiting = new Map<number, (c: Checks) => void>();

function checksThread(): Worker {
  if (thread) return thread;
  const w = new Worker(new URL("./checks-thread.ts", import.meta.url));
  thread = w;
  w.on("message", (m: { id: number; checks: Checks }) => {
    waiting.get(m.id)?.(m.checks);
    waiting.delete(m.id);
  });
  w.on("error", (e) => {
    thread = null;
    // As in sceneChecks: a check that cannot run is an error of its own.
    for (const done of waiting.values()) done({ errors: [`the checks could not run: ${e.message}`], warnings: [], objects: {} });
    waiting.clear();
  });
  // The server decides when the process ends, not the thread.
  w.unref();
  return w;
}

const run = (root: string, scene: string) =>
  new Promise<Checks>((done) => {
    const id = ++asked;
    waiting.set(id, done);
    checksThread().postMessage({ id, root, scene });
  });

const running = new Map<string, Promise<Checks>>();
const next = new Map<string, Promise<Checks>>();

/**
 * The checks of a scene as its files are now, or later. A run under way may have read the files before the last edit, so
 * whoever asks meanwhile gets the run after it, and all of them share that one.
 */
export function checksInThread(root: string, scene: string): Promise<Checks> {
  const key = JSON.stringify([root, scene]);
  const start = () => {
    const p = run(root, scene).finally(() => running.delete(key));
    running.set(key, p);
    return p;
  };
  const now = running.get(key);
  if (!now) return start();
  let after = next.get(key);
  if (!after) {
    after = now.then(() => {
      next.delete(key);
      return start();
    });
    next.set(key, after);
  }
  return after;
}
