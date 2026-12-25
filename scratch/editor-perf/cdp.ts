/** A tiny Chrome DevTools client over Node's own WebSocket, so that the bench needs no package. Throw-away code. */
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export interface Page {
  send<T = any>(method: string, params?: unknown): Promise<T>;
  on(method: string, f: (p: any) => void): void;
  eval<T = any>(expression: string): Promise<T>;
  close(): Promise<void>;
}

export async function openChrome(chrome: string, url: string, flags: string[]): Promise<{ page: Page; proc: ChildProcess }> {
  const profile = mkdtempSync(join(tmpdir(), "studio-bench-"));
  const proc = spawn(chrome, [...flags, "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "--autoplay-policy=no-user-gesture-required", "about:blank"], { stdio: "ignore" });
  const portFile = join(profile, "DevToolsActivePort");
  for (let i = 0; i < 200 && !existsSync(portFile); i++) await new Promise((r) => setTimeout(r, 100));
  await new Promise((r) => setTimeout(r, 200));
  const port = readFileSync(portFile, "utf8").split("\n")[0];
  const list = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()) as { type: string; webSocketDebuggerUrl: string }[];
  const ws = new WebSocket(list.find((t) => t.type === "page")!.webSocketDebuggerUrl);
  await new Promise((ok, no) => ((ws.onopen = ok), (ws.onerror = no)));
  let id = 0;
  const wait = new Map<number, [(v: any) => void, (e: Error) => void]>();
  const heard = new Map<string, ((p: any) => void)[]>();
  ws.onmessage = (e) => {
    const m = JSON.parse(String(e.data));
    if (m.id) {
      const w = wait.get(m.id)!;
      wait.delete(m.id);
      if (m.error) w[1](new Error(JSON.stringify(m.error)));
      else w[0](m.result);
    } else for (const f of heard.get(m.method) ?? []) f(m.params);
  };
  const page: Page = {
    send: (method, params = {}) => new Promise((ok, no) => (wait.set(++id, [ok, no]), ws.send(JSON.stringify({ id, method, params })))),
    on: (method, f) => heard.set(method, [...(heard.get(method) ?? []), f]),
    async eval(expression) {
      const r = await page.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    },
    async close() {
      ws.close();
      const gone = new Promise((r) => proc.once("exit", r));
      proc.kill();
      await gone;
      try {
        rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
      } catch {
        /* in the system's temp folder */
      }
    },
  };
  await page.send("Runtime.enable");
  await page.send("Page.enable");
  page.on("Runtime.exceptionThrown", (p) => console.error("page:", p.exceptionDetails.exception?.description ?? p.exceptionDetails.text));
  await page.send("Page.navigate", { url });
  return { page, proc };
}
