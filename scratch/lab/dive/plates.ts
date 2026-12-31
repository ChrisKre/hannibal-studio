/** Draws one of the two maps for a second of the dive, with the studio's own renderer. ?map=far|near|bare, or wide|spot: the far and the close map for D, on its own way of the camera. window.draw(second) gives a PNG and where the river lies on it. */
import { loadScene, loadSceneFile } from "/web/scene-load.ts";
import { drawFrame } from "/web/frame.ts";
import { momentOf } from "/scene/model.ts";
import { forward, inverse } from "/geo/projection.ts";
import { camera, cameraD, H, sm, W } from "/lab/path.ts";
import { RIVER } from "/lab/river.ts";
import { NEAR } from "/lab/scene.ts";
const q = new URLSearchParams(location.search), bare = q.get("map") === "bare", spot = q.get("map") === "spot", wide = q.get("map") === "wide", far = bare || wide || q.get("map") === "far";
const script = { title: "still", beats: [{ id: "a", text: "a", see: "the map" }] };
const LAND = await (await fetch("/land/closer-view-land.json")).json(), near = { ...NEAR, places: { ...NEAR.places, village: { at: LAND.places.village, why: LAND.land.villages[0].assume } }, land: LAND.land };
const { scene, assets } = far ? await loadScene("rhone-feldzug", { light: "day" }) : await loadSceneFile(near as any, script as any, null, { light: "day" }, { a: 60 });
const view: any = assets.blocks; view.ss = 2; view.named = false;
// The dive needs the close map while the picture is still wider than its land; what lies outside is hidden by clouds or page.
if (!far) view.g = view.r.g = { ...view.g, west: view.g.west - 4e5, north: view.g.north + 4e5, w: view.g.w + 8e5 / view.g.cell, h: view.g.h + 8e5 / view.g.cell };
const P = { campaign: (await (await fetch("/stages/campaign/stage.json")).json()).projection, near: (await (await fetch("/stages/rhone-crossing/stage.json")).json()).projection };
/** The scene's own second: Hannibal and the Volcae at the river, Scipio landed. */
const AT = far ? scene.beats.find((b: any) => b.id === "marsch-scipio")!.start + 28 : 0;
/** The matched points of the river on this map, where the land lies highest under them counted in. */
const line = (RIVER as any)[far ? "far" : "near"].map(([x, y]: [number, number]) => (far ? forward(P.campaign, ...inverse(P.near, x, y)) : [x, y]));
const canvas = document.createElement("canvas"); [canvas.width, canvas.height] = [W, H]; document.body.append(canvas); const ctx = canvas.getContext("2d")!;
// The credit of the heights is written once, by mix.ts.
const write = ctx.fillText.bind(ctx); ctx.fillText = (s: string, ...r: any[]) => { if (!s.startsWith("produced using")) (write as any)(s, ...r); };
(window as any).draw = async (t: number, lines = false) => {
  const c = (spot || wide ? cameraD : camera)(t), m: any = momentOf(scene, AT + t), at = far ? forward(P.campaign, ...inverse(P.near, c.x, c.y)) : [c.x, c.y];
  m.signs = []; m.texts = []; m.moods = []; m.spot = null; m.troops = "blocks";
  // The far armies sink away before the change, the close ones stand up after it.
  const gone = far ? 1 - sm(-c.wide, -235000, -150000) : sm(-c.wide, -52000, -34000);
  // For D both stay: the spot opens beside Hannibal's banner, and the far armies blur with their land.
  const a = bare ? 0 : spot || wide ? 1 : gone;
  m.marks = a < 0.01 ? [] : m.marks.map((n: any) => ({ ...n, alpha: n.alpha * a }));
  if (!lines) drawFrame(ctx, assets, scene, m, H / 720, { x: at[0]!, y: at[1]!, mpu: (c.wide / 1280) * (far ? P.campaign.k0 : 1) });
  const blob = await new Promise<Blob>((ok) => canvas.toBlob((b) => ok(b!), "image/png"));
  const bytes = new Uint8Array(await blob.arrayBuffer()); let s = ""; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768)); 
  view.aim({ x: at[0]!, y: at[1]!, mpu: (c.wide / 1280) * (far ? P.campaign.k0 : 1) }, W, H);
  // Where the land of the close map ends, on the picture.
  const box = far ? null : [view.r.px(-48000, 27000, 100), view.r.px(48000, -27000, 100)].flat();
  return { png: btoa(s), river: line.map((p: [number, number]) => view.r.px(...p).map((v: number) => Math.round(v * 100) / 100)), box };
};
