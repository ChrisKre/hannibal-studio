/** Throw-away (block trial): the page. window.trial is what the measuring script and the buttons call. */
// @ts-nocheck
import { createLook } from "./look.ts";
import { again, clearings, compose, ink, loadTrial } from "./scene.ts";

export async function start(base = "/bake", content = "/content", name = "rhone-uebergang-nah", get?) {
  const t0 = performance.now();
  const look = await createLook(base, get);
  const d = await loadTrial(content, name);
  look.plant(clearings(d.scene));
  const out = document.createElement("canvas");
  const x = out.getContext("2d", { alpha: false });
  /** One finished picture: the 3D picture, then the ink over it, on one canvas. */
  const film = (t: number, w = 1920, h = 1080, o = {}) => {
    if (out.width !== w || out.height !== h) [out.width, out.height] = [w, h];
    const c = compose(look, d.scene, t, o.extra ?? 0);
    look.draw(o.view ?? c.view, w, h, t, o.light ?? c.light, c.things, c.blocks, { ss: o.ss ?? 1.5, shadow: o.shadow ?? 4096 });
    x.drawImage(look.canvas, 0, 0);
    ink(x, look, c, w, h, t);
    return out;
  };
  return { look, d, film, compose: (t, e = 0) => compose(look, d.scene, t, e), ink, again: () => again(d), loadMs: performance.now() - t0 };
}
