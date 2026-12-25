/** How much of what a scene shows has a ground that stands still, so that a kept picture of it would do. Throw-away. */
import { resolve } from "node:path";
import { loadScene } from "../../src/scene/command.ts";
import { momentOf } from "../../src/scene/model.ts";
import { shownSpans } from "../../src/scene/ground-check.ts";
for (const name of ["rhone-uebergang", "rhone-uebergang-nah", "rhone-uebergang-karte"]) {
  const s = loadScene(resolve(import.meta.dirname, "../.."), name);
  let [frames, still, camera] = [0, 0, 0];
  for (const [a, b] of shownSpans(s)) {
    let [old, oldView] = ["", ""];
    for (let t = a; t < b; t += 1 / 30) {
      const m = momentOf(s, t);
      const view = JSON.stringify(m.view);
      const now = JSON.stringify([m.view, m.light, m.route, m.moods, m.snow, m.realms, m.grows, m.spot]);
      frames++;
      if (now === old) still++;
      if (view === oldView) camera++;
      [old, oldView] = [now, view];
    }
  }
  console.log(name, { seconds: Math.round(frames / 30), camera_still: `${Math.round((100 * camera) / frames)} %`, whole_ground_still: `${Math.round((100 * still) / frames)} %` });
}
