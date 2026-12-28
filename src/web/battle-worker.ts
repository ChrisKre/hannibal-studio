/**
 * Works a battle out beside the page, so that the page stays awake (#456). It stays there between two changes and keeps
 * what it has worked out, so that it begins again only where the change does.
 */
import { filmOf, type Runs } from "../scene/battle.ts";
import type { Scene } from "../scene/model.ts";

const runs: Runs = [];
const page = globalThis as unknown as { onmessage: (e: MessageEvent<{ scene: Scene; battle: number }>) => void; postMessage(m: unknown): void };
page.onmessage = ({ data: { scene, battle } }) => {
  try {
    page.postMessage({ film: filmOf(scene, battle, runs) });
  } catch (x) {
    page.postMessage({ failed: String((x as Error).message ?? x) });
  }
};
