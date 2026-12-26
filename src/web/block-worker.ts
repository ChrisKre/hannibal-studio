/** Works out a stage's ground for the block style beside the page (about 3 s for 13 million cells), so that the page stays awake. */
import { blockGround } from "../scene/block-ground.ts";
import { load } from "./ground.ts";

const page = globalThis as unknown as { onmessage: (e: MessageEvent<string>) => void; postMessage(m: unknown, move?: Transferable[]): void };
page.onmessage = async (e) => {
  try {
    const { stage, relief, rivers } = await load(e.data);
    const g = blockGround(stage, relief, rivers);
    page.postMessage({ ground: g }, [g.z.buffer, g.shore.buffer, g.wood.buffer, ...(g.map ? [g.map.river.buffer, g.map.size.buffer] : [])]);
  } catch (x) {
    page.postMessage({ failed: String((x as Error).message ?? x) });
  }
};
