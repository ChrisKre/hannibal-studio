/** Has a scene's battles worked out beside the page, each in a thread of its own; afterwards the scene draws at once. */
import { type Film, filmsMissing, keepFilm } from "../scene/battle.ts";
import type { Scene } from "../scene/model.ts";

/** Gives a function that works a scene's battles out; it answers false when a newer call took its place. */
export function filmWorker(): (scene: Scene) => Promise<boolean> {
  /** One thread for each battle, by its id: it goes on from what it worked out before. */
  const threads = new Map<string, { w: Worker; busy: boolean }>();
  /** Ends what the call before still works at: what an older version of the scene asked for is no longer needed. */
  let drop = () => {};
  return async (scene) => {
    drop();
    let dropped = false;
    const gone = new Promise<void>((ok) => {
      drop = () => {
        dropped = true;
        for (const [id, x] of threads) if (x.busy) x.w.terminate(), threads.delete(id);
        ok();
      };
    });
    const all = filmsMissing(scene).map(async (battle) => {
      const id = scene.file.battles[battle]!.id;
      const x = threads.get(id) ?? { w: new Worker("/web/battle-worker.ts", { type: "module" }), busy: false };
      threads.set(id, x);
      x.busy = true;
      const film = await new Promise<Film | null>((ok, no) => {
        x.w.onmessage = ({ data }: MessageEvent<{ film?: Film; failed?: string }>) => ((x.busy = false), data.film ? ok(data.film) : no(new Error(data.failed)));
        // Without the thread the page works it out itself, when it draws.
        x.w.onerror = () => (threads.delete(id), ok(null));
        x.w.postMessage({ scene, battle });
      });
      if (film) keepFilm(scene, battle, film);
    });
    await Promise.race([Promise.all(all), gone]);
    return !dropped;
  };
}
