import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CHROME_FLAGS, chromePath } from "../src/map/stills.ts";

/** A page in headless Chrome, driven over its debugging port: real clicks, drags, wheel and keys. `after` is what the
 * test closes and deletes at its end. */
export async function drive(address: string, after: { made: string[]; servers: { close(): void }[] }) {
  const profile = mkdtempSync(join(tmpdir(), "studio-drive-"));
  after.made.push(profile);
  const child = spawn(chromePath(), [...CHROME_FLAGS, `--user-data-dir=${profile}`, "--remote-debugging-port=0", "--window-size=1280,900", "about:blank"], { stdio: "ignore", detached: process.platform !== "win32" });
  // Chrome's helper processes go with it, or they still write into the profile while it is deleted.
  const kill = () => {
    if (process.platform === "win32" || !child.pid) return void child.kill("SIGKILL");
    try {
      process.kill(-child.pid, "SIGKILL");
    } catch {
      // Already gone.
    }
  };
  // Two minutes: Chrome draws on the processor here, and the slowest CI machines need more than 40 s for one change of the editor's picture.
  const until = async <T>(what: string, f: () => Promise<T | undefined | false> | T | undefined | false, seconds = 120): Promise<T> => {
    for (const end = Date.now() + seconds * 1000; Date.now() < end; await new Promise((ok) => setTimeout(ok, 50))) {
      const v = await f();
      if (v) return v;
    }
    throw new Error(`waited ${seconds} s for ${what}`);
  };
  after.servers.push({ close: kill });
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
  return { value, mouse, key, until, close: () => (ws.close(), kill()) };
}
