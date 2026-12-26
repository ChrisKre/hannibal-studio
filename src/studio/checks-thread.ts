/** The checks' own thread (checks.ts): works out one scene's checks after the other. */
import { parentPort } from "node:worker_threads";
import { sceneChecks } from "./serve.ts";

parentPort!.on("message", ({ id, root, scene }: { id: number; root: string; scene: string }) => {
  parentPort!.postMessage({ id, checks: sceneChecks(root, scene) });
});
