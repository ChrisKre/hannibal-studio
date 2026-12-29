/** What the owner does with the fixed views of a campaign map (src/scene/views.ts), as operations of the scene file. */
import { type Scene, timeOf } from "../scene/model.ts";
import { type StillView, viewsOf } from "../scene/views.ts";
import type { Op } from "./ops.ts";

type Shot = Pick<StillView, "look" | "width_km">;
const round = (v: Shot): Shot => ({ look: [Math.round(v.look[0]), Math.round(v.look[1])], width_km: Math.round(v.width_km * 100) / 100 });

/** Cuts to a view where a part of the script begins. A key that stands there is changed, and does not travel any more. */
export function pickViewOps(s: Scene, scene: string, beat: string, view: Shot): Op[] {
  const start = timeOf(beat, s.beats);
  const old = s.file.camera.find((k) => Math.abs(timeOf(k.at, s.beats) - start) < 0.02);
  const at = old?.at ?? beat;
  const index = old ? s.file.camera.indexOf(old) : s.file.camera.filter((k) => timeOf(k.at, s.beats) <= start).length;
  const target = `camera/${index}`;
  return [
    { op: "key", scene, target: "camera", key: { at, ...round(view) } },
    ...(["seconds", "until"] as const).filter((f) => old?.[f] !== undefined).map((field): Op => ({ op: "set", scene, target, field, value: null })),
    { op: "lock", scene, target },
  ];
}
/** Changes a view wherever the scene shows it, so that it stays one view. */
export function changeViewOps(s: Scene, scene: string, view: Shot, to: Shot): Op[] {
  const now = viewsOf(s).views.find((v) => v.look.join() === view.look.join() && v.width_km === view.width_km);
  const { look, width_km } = round(to);
  return (now?.keys ?? []).flatMap((i): Op[] => [
    { op: "set", scene, target: `camera/${i}`, field: "look", value: look },
    { op: "set", scene, target: `camera/${i}`, field: "width_km", value: width_km },
  ]);
}
