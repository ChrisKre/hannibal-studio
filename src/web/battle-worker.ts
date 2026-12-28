/** Works a battle out beside the page (up to about ten seconds for a big one), so that the page stays awake (#456). */
import { filmOf } from "../scene/battle.ts";
import type { Scene } from "../scene/model.ts";

const page = globalThis as unknown as { onmessage: (e: MessageEvent<{ scene: Scene; battle: number }>) => void; postMessage(m: unknown, move?: Transferable[]): void };
page.onmessage = ({ data: { scene, battle } }) => {
  try {
    const film = filmOf(scene, battle);
    page.postMessage({ film }, film.frames.map((f) => f.buffer as ArrayBuffer));
  } catch (x) {
    page.postMessage({ failed: String((x as Error).message ?? x) });
  }
};
