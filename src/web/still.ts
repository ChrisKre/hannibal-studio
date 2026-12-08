/**
 * Draws one shot of a stage and sends it out of the browser as a Blob. Used by `npm run map -- stills`; the film will
 * draw its ground with the same functions.
 *
 * Layout is 720 units on the short side. A view is a centre in stage metres and metres per unit.
 */
import { credit, draw, load, sheet, type Stage, texture, UNITS, type View } from "./ground.ts";
import { drawPainted, paintStage, type RealmsInput, setRealms } from "./painted.ts";
import { label as signLabel, loadFonts } from "./signs.ts";
import { RUNGS, type Rung, THEMES, themeFor } from "./theme.ts";

interface Shot {
  view: (s: Stage) => View;
  /** Owner's notes on top: the derived saddle, the frames of the close shots, lakes, scale. */
  notes?: "full" | "saddle";
}

/** The shots the owner sees. Close views are framed on the derived saddle, not on any remembered position. */
export const SHOTS: Record<string, Shot> = {
  overview: { view: (s) => whole(s), notes: "full" },
  stage: { view: (s) => whole(s) },
  ascent: { view: (s) => ({ x: s.saddle!.x - 4500, y: s.saddle!.y + 3500, mpu: 26000 / 1280 }) },
  pass: { view: (s) => ({ x: s.saddle!.x, y: s.saddle!.y, mpu: 12000 / 1280 }), notes: "saddle" },
};
const whole = (s: Stage): View => ({ x: (s.box.west + s.box.east) / 2, y: (s.box.south + s.box.north) / 2, mpu: (s.box.north - s.box.south) / UNITS });

/** Lakes of the water body mask, as a tint for the owner's overview only. */
function lakes(stage: Stage, relief: Uint8Array): HTMLCanvasElement {
  const c = document.createElement("canvas");
  [c.width, c.height] = [stage.width, stage.height];
  const image = new ImageData(stage.width, stage.height);
  for (let i = 0; i < stage.width * stage.height; i++) if (relief[4 * i + 2]! & 1) image.data.set([170, 40, 140, 255], 4 * i);
  c.getContext("2d")!.putImageData(image, 0, 0);
  return c;
}

/** What the owner needs beside the picture: the derived saddle, the close views, lakes, scale. Never in the film. */
function notes(ctx: CanvasRenderingContext2D, data: { stage: Stage; relief: Uint8Array }, view: View, scale: number, frames: boolean): void {
  const { stage } = data;
  const [W, H] = [ctx.canvas.width, ctx.canvas.height];
  const toX = (x: number) => ((x - view.x) / view.mpu + W / scale / 2) * scale;
  const toY = (y: number) => ((view.y - y) / view.mpu + H / scale / 2) * scale;
  ctx.save();
  ctx.globalAlpha = 0.85;
  const cell = stage.box.cell;
  const sx = (view.x - (W / scale / 2) * view.mpu - stage.box.west) / cell;
  const sy = (stage.box.north - (view.y + (H / scale / 2) * view.mpu)) / cell;
  ctx.drawImage(lakes(stage, data.relief), sx, sy, (W / scale) * view.mpu / cell, (H / scale) * view.mpu / cell, 0, 0, W, H);
  ctx.restore();
  ctx.font = `${12 * scale}px sans-serif`;
  ctx.lineWidth = 1.5 * scale;
  const label = (text: string, x: number, y: number) => {
    ctx.strokeStyle = "rgba(255,250,235,0.9)";
    ctx.lineWidth = 3 * scale;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = "#1a1a1a";
    ctx.fillText(text, x, y);
  };
  for (const [name, shot] of Object.entries(SHOTS)) {
    if (!frames || name === "overview" || name === "stage") continue;
    const v = shot.view(stage);
    const [hw, hh] = [(1280 / 2) * v.mpu, (720 / 2) * v.mpu];
    ctx.strokeStyle = "#1a1a1a";
    ctx.lineWidth = 1.2 * scale;
    ctx.setLineDash([5 * scale, 4 * scale]);
    ctx.strokeRect(toX(v.x - hw), toY(v.y + hh), (2 * hw * scale) / view.mpu, (2 * hh * scale) / view.mpu);
    ctx.setLineDash([]);
    label(`shot "${name}"`, toX(v.x - hw) + 4 * scale, toY(v.y + hh) - 5 * scale);
  }
  if (stage.saddle) {
    const [x, y] = [toX(stage.saddle.x), toY(stage.saddle.y)];
    ctx.strokeStyle = "#b00000";
    ctx.lineWidth = 2 * scale;
    ctx.beginPath();
    ctx.arc(x, y, 5 * scale, 0, 2 * Math.PI);
    ctx.stroke();
    label(`saddle ${Math.round(stage.saddle.height)} m, derived from the heights (search start: Col Clapier in OSM)`, x + 9 * scale, y + 16 * scale);
  }
  const km = view.mpu > 30 ? 10 : 1;
  const bar = ((km * 1000) / view.mpu) * scale;
  const [bx, by] = [24 * scale, H - 40 * scale];
  ctx.fillStyle = "#1a1a1a";
  ctx.fillRect(bx, by, bar, 4 * scale);
  label(`${km} km`, bx, by - 6 * scale);
  label("magenta: lakes in the water body mask, painted as level ground (the floor beneath is unknown) · grid north is up", bx + bar + 16 * scale, by + 4 * scale);
}

async function main(): Promise<void> {
  const params = new URLSearchParams(location.search);
  const look = params.get("look") ?? "fresco";
  const light = params.get("light");
  if (look !== "fresco" && look !== "painted") throw new Error(`no look "${look}": fresco or painted`);
  if (light !== null && (look !== "painted" || !(RUNGS as readonly string[]).includes(light))) throw new Error(`--light takes one of ${RUNGS.join(", ")} and goes with --look painted`);
  const [W, H] = [Number(params.get("w") ?? 1920), Number(params.get("h") ?? 1080)];
  const scale = Math.min(W, H) / UNITS;
  const data = await load();
  // A stage names its own shots (data/map/STAGE.json); the Alps stage keeps the ones framed on its saddle.
  const own = data.stage.shots;
  const shots: Record<string, Shot> = own ? Object.fromEntries(Object.entries(own).map(([k, v]) => [k, { view: () => ({ x: v.x, y: v.y, mpu: v.width / ((UNITS * 16) / 9) }) }])) : SHOTS;
  const names = (params.get("shots") ?? Object.keys(shots).join(",")).split(",");
  // The theme as this stage draws it: the campaign map has a look of its own (Gilded).
  const theme = themeFor(THEMES.hannibal!, params.get("stage") ?? undefined);
  if (look === "painted") await loadFonts(theme);
  const painted = look === "painted" ? paintStage(data.stage, data.relief, [], theme, (light as Rung | null) ?? undefined, undefined, data.rivers) : null;
  // The realms of a year BC (data/map/realms/CAMPAIGN.json over data/map/borders.json), on the painted look only.
  const year = params.get("realms");
  if (year !== null) {
    if (!painted || !/^\d+$/.test(year)) throw new Error("--realms takes a year BC and goes with --look painted");
    const get = async (u: string) => {
      const r = await fetch(u);
      if (!r.ok) throw new Error(`${u}: ${r.status}`);
      return r.json();
    };
    const input: RealmsInput = { file: await get(`/data/realms/${params.get("campaign") ?? "hannibal"}.json`), borders: await get("/data/borders.json"), rivers: data.rivers };
    setRealms(painted, data.stage as Parameters<typeof setRealms>[1], input, Number(year));
  }
  const ground = painted ? null : sheet(data.stage, data.relief);
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [W, H];
  document.body.append(canvas);
  const ctx = canvas.getContext("2d")!;
  for (const name of names) {
    const shot = shots[name];
    if (!shot) throw new Error(`no shot "${name}": ${Object.keys(shots).join(", ")}`);
    const view = shot.view(data.stage);
    if (painted) drawPainted(ctx, painted, data, null, null, scale, view);
    else {
      draw(ctx, data, ground!, view, scale);
      texture(ctx);
      if (shot.notes) notes(ctx, data, view, scale, shot.notes === "full");
    }
    // The stage's names: a dot where a fact identifies the place, a ring where only the gazetteer does.
    const places = (data.stage.places ?? []).map((k) => ({ ...k, px: ((k.x - view.x) / view.mpu) * scale + W / 2, py: ((view.y - k.y) / view.mpu) * scale + H / 2 })).filter((k) => k.px >= 0 && k.py >= 0 && k.px <= W && k.py <= H);
    const [ink, halo] = painted ? ["#fbf6e8", "rgba(30, 18, 8, 0.8)"] : ["#321911", "rgba(240, 222, 178, 0.9)"];
    for (const k of places) {
      ctx.save();
      ctx.lineWidth = 3.5 * scale;
      ctx.strokeStyle = halo;
      ctx.beginPath();
      ctx.arc(k.px, k.py, 4 * scale, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.lineWidth = 1.6 * scale;
      ctx.strokeStyle = ink;
      ctx.fillStyle = ink;
      ctx.stroke();
      if (k.grade === "certain") ctx.fill();
      // The painted look's label is centred on its x: it sits under the dot.
      if (painted) signLabel(ctx, theme, k.label, k.px, k.py + 18 * scale, scale, 13);
      else {
        ctx.font = `bold ${13 * scale}px Georgia, serif`;
        ctx.lineWidth = 4 * scale;
        ctx.lineJoin = "round";
        ctx.strokeStyle = halo;
        ctx.strokeText(k.label, k.px + 9 * scale, k.py + 5 * scale);
        ctx.fillText(k.label, k.px + 9 * scale, k.py + 5 * scale);
      }
      ctx.restore();
    }
    if (places.some((k) => k.grade === "gazetteer")) {
      ctx.save();
      ctx.font = `italic ${12 * scale}px Georgia, serif`;
      ctx.lineWidth = 4 * scale;
      ctx.lineJoin = "round";
      ctx.strokeStyle = halo;
      ctx.fillStyle = ink;
      const note = "○ Lage nach dem Ortsverzeichnis Pleiades, noch kein Faktum der Werkstatt · ● durch ein Faktum belegt";
      // With realms the bottom left holds a realm's gold name (HISPANIA PUNICA), so the note goes to the top left.
      const ny = year !== null ? 32 * scale : H - 56 * scale;
      ctx.strokeText(note, 24 * scale, ny);
      ctx.fillText(note, 24 * scale, ny);
      ctx.restore();
    }
    // The stage's marks, for the owner: a dashed ring and the label, which says that the place is reckoned or chosen.
    for (const k of data.stage.marks ?? []) {
      const [x, y] = [((k.x - view.x) / view.mpu) * scale + W / 2, ((view.y - k.y) / view.mpu) * scale + H / 2];
      if (x < 0 || y < 0 || x > W || y > H) continue;
      ctx.save();
      ctx.setLineDash([5 * scale, 4 * scale]);
      ctx.lineWidth = 2 * scale;
      ctx.strokeStyle = painted ? "#fbf6e8" : "#321911";
      ctx.beginPath();
      ctx.arc(x, y, 11 * scale, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = `italic ${13 * scale}px Georgia, serif`;
      ctx.lineWidth = 4 * scale;
      ctx.lineJoin = "round";
      ctx.strokeStyle = painted ? "rgba(30, 18, 8, 0.8)" : "rgba(240, 222, 178, 0.9)";
      ctx.fillStyle = painted ? "#fbf6e8" : "#321911";
      ctx.strokeText(k.label, x + 16 * scale, y + 4 * scale);
      ctx.fillText(k.label, x + 16 * scale, y + 4 * scale);
      ctx.restore();
    }
    credit(ctx, scale, places.length ? "Place positions from the Pleiades gazetteer (pleiades.stoa.org), CC BY 3.0, its contributors" : undefined);
    const blob = await new Promise<Blob>((ok) => canvas.toBlob((b) => ok(b!), "image/png"));
    await fetch(`/out/${name}${painted ? `-painted${light ? `-${light}` : ""}${year !== null ? `-realms-${year}` : ""}` : ""}.png`, { method: "POST", body: blob });
  }
  await fetch("/done", { method: "POST" });
}

main().catch((e: Error) => fetch("/fail", { method: "POST", body: String(e?.stack ?? e) }));
