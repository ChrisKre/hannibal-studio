/** The sound's own thread (serve.ts): answers one /sound/ request after the other and keeps the stems between them. */
import { parentPort } from "node:worker_threads";
import { type SoundAnswer, soundAnswer } from "./serve.ts";

parentPort!.on("message", ({ id, root, url }: { id: number; root: string; url: string }) => {
  let answer: SoundAnswer;
  try {
    answer = soundAnswer(root, new URL(url));
  } catch (e) {
    answer = { status: 500, type: "text/plain", data: (e as Error).message };
  }
  parentPort!.postMessage({ id, answer });
});
