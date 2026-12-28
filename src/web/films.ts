/** Has a scene's battles worked out beside the page, each in a thread of its own; afterwards the scene draws at once. */
import { type Film, filmsMissing, keepFilm } from "../scene/battle.ts";
import type { Scene } from "../scene/model.ts";

/** Gives a function that works a scene's battles out; it answers false when a newer call took its place. */
export function filmWorker(): (scene: Scene) => Promise<boolean> {
  /** Ends the threads of the call before: what an older version of the scene asked for is no longer needed. */
  let drop = () => {};
  return async (scene) => {
    drop();
    const threads: Worker[] = [];
    let dropped = false;
    const all = filmsMissing(scene).map(async (battle) => {
      const w = new Worker("/web/battle-worker.ts", { type: "module" });
      threads.push(w);
      const film = await new Promise<Film | null>((ok, no) => {
        w.onmessage = ({ data }: MessageEvent<{ film?: Film; failed?: string }>) => (data.film ? ok(data.film) : no(new Error(data.failed)));
        // Without the thread the page works it out itself, when it draws.
        w.onerror = () => ok(null);
        w.postMessage({ scene, battle });
      });
      w.terminate();
      if (film) keepFilm(scene, battle, film);
    });
    const gone = new Promise<void>((ok) => {
      drop = () => {
        dropped = true;
        for (const w of threads) w.terminate();
        ok();
      };
    });
    await Promise.race([Promise.all(all), gone]);
    return !dropped;
  };
}
