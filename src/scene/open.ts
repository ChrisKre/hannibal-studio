/** Opens a page in the owner's browser. */
import { spawn } from "node:child_process";

/** The command that opens an address. Not `cmd /c start` on Windows: cmd cuts an address at its first `&` (#156). */
export function opener(platform: string, url: string): [string, string[]] {
  return platform === "win32" ? ["rundll32", ["url.dll,FileProtocolHandler", url]] : platform === "darwin" ? ["open", [url]] : ["xdg-open", [url]];
}
export function openPage(url: string): void {
  spawn(...opener(process.platform, url), { stdio: "ignore", detached: true }).unref();
}
