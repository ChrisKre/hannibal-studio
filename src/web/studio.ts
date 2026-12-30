/**
 * The editor page (`npm run studio`). Without `scene=` in the address it lists the scenes in content/scenes/; with it, it
 * shows that scene in the editor's view (src/web/editor.ts, grown out of the preview page): play, the time slider, the
 * beats, pan and zoom, stills drawn by headless Chrome, and the session (#248).
 */
import { MAP_OVER_TIME, TITLE } from "../scene/settings.ts";
import { german } from "../studio/german.ts";
import { el, minutes } from "./dom.ts";

interface SceneEntry {
  id: string;
  title: string;
  stage: string;
  script: string;
  seconds: number | null;
  beats: number | null;
  problem: string | null;
  /** When the film shows it, in seconds. */
  shown: [number, number][] | null;
}

const CSS = `
body{margin:0;background:#1c140f;color:#eadcc0;font:14px/1.4 Georgia,serif}
main{max-width:980px;margin:0 auto;padding:24px}
h1{font-size:22px;margin:0 0 4px}
.sub{color:#a8977a;font:13px system-ui,sans-serif;margin-bottom:18px}
table{width:100%;border-collapse:collapse;font-family:system-ui,sans-serif;font-size:13px}
th{text-align:left;color:#c8a878;font-weight:normal;border-bottom:1px solid #4a3426;padding:6px 8px}
td{border-bottom:1px solid #3b2a1e;padding:8px}
tr.scene{cursor:pointer}
tr.scene:hover td{background:#33241a}
td.title{font-family:Georgia,serif;font-size:15px;color:#eadcc0}
h2{font-size:18px;margin:26px 0 2px}
.id{color:#8f7f66;font:12px system-ui,sans-serif;margin-top:3px}
.strip{position:relative;height:12px;width:300px;border-radius:3px;background:repeating-linear-gradient(135deg,#1b130d 0 5px,#33251a 5px 10px)}
.strip i{position:absolute;top:0;bottom:0;background:#c88a3c;border-radius:2px}
.problem{color:#e0a080}
a{color:#e0b070}
`;
const BACK = "#back{position:fixed;left:10px;top:9px;z-index:5;background:#33251a;border:1px solid #4d3a2a;border-radius:6px;padding:3px 9px;font:13px system-ui,sans-serif;color:#eadcc0;text-decoration:none}";

/** The address of a scene's page, in the light of this one. */
export const sceneHref = (id: string, look: URLSearchParams) => {
  const q = new URLSearchParams(look);
  q.delete("scene");
  return `/?scene=${encodeURIComponent(id)}${q.size ? `&${q}` : ""}`;
};

async function list(): Promise<void> {
  document.head.append(el("style", {}, CSS));
  const r = await fetch("/scenes.json");
  if (!r.ok) throw new Error(`/scenes.json: ${r.status} ${await r.text()}`);
  const { scenes } = (await r.json()) as { scenes: SceneEntry[] };
  const look = new URLSearchParams(location.search);
  const row = (s: SceneEntry, i: number, film: SceneEntry[]) => {
    const long = (s.shown ?? []).reduce((a, [p, q]) => a + q - p, 0);
    const strip = el("div", { class: "strip" }, ...(s.shown ?? []).map(([a, b]) => el("i", { style: `left:${(a / s.seconds!) * 100}%;width:${((b - a) / s.seconds!) * 100}%`, title: `${minutes(a)} bis ${minutes(b)}` })));
    const tr = el(
      "tr",
      { class: s.problem ? "broken" : "scene", "data-scene": s.id },
      el("td", { class: "title" }, film.length > 1 ? `${i + 1}. ` : "", s.problem ? s.title : el("a", { href: sceneHref(s.id, look) }, s.title), el("div", { class: "id" }, `${s.id} · Bühne ${s.stage}`)),
      el("td", {}, s.shown?.length ? strip : "", el("div", { class: "id" }, s.shown === null ? "–" : s.shown.length ? `${minutes(long)} im Film, zuerst bei ${minutes(s.shown[0]![0])}` : "nie im Film")),
      el("td", { class: s.problem ? "problem" : "" }, s.problem === null ? "bereit" : german(s.problem)),
    );
    if (!s.problem) tr.addEventListener("click", () => (location.href = sceneHref(s.id, look)));
    return tr;
  };
  // The scenes of one script are one film, in the order the viewer first sees them.
  const films = [...Map.groupBy(scenes, (s) => s.script)].map(([script, list]) => {
    const film = list.sort((a, b) => (a.shown?.[0]?.[0] ?? 1e9) - (b.shown?.[0]?.[0] ?? 1e9) || a.id.localeCompare(b.id));
    const seconds = Math.max(0, ...film.map((s) => s.seconds ?? 0));
    return el("section", { "data-film": script }, el("h2", {}, script === "?" ? "Ohne lesbares Skript" : `Film „${script}“`), el("div", { class: "sub" }, `${seconds ? `${minutes(seconds)} lang · ` : ""}${film.length === 1 ? "eine Szene" : `${film.length} Szenen, in der Reihenfolge, in der sie zum ersten Mal zu sehen sind`}`), el("table", {}, el("tr", {}, ...["Szene", "Wann der Film sie zeigt", "Stand"].map((h) => el("th", {}, h))), ...film.map((s, i) => row(s, i, film))));
  });
  document.body.append(
    el(
      "main",
      {},
      el("h1", {}, `${TITLE} studio · Szenen`),
      MAP_OVER_TIME ? el("p", {}, el("a", { href: "/?map" }, "Kampagnenkarte im Lauf des Krieges")) : "",
      el("div", { class: "sub" }, `${scenes.length} Szenen in content/scenes/, ${scenes.filter((s) => !s.problem).length} bereit`),
      ...films,
    ),
  );
}

async function main(): Promise<void> {
  const q = new URLSearchParams(location.search);
  if (q.has("map")) return (await import("./world.ts")).main();
  if (!q.has("scene")) return list();
  // The way back sits outside the body, which the scene page replaces once the stage is loaded.
  const look = new URLSearchParams(q);
  look.delete("scene");
  const back = el("a", { id: "back", href: `/?${look}` }, "← Szenen");
  document.head.append(el("style", {}, BACK));
  document.documentElement.append(back);
  const { main: edit } = await import("./editor.ts");
  await edit();
}

main().catch((e: Error) => {
  document.body.textContent = `${german(e?.message ?? String(e))}\n\n${e?.stack ?? ""}`;
  document.body.style.cssText = "color:#f0d0c0;background:#300;font:14px monospace;padding:20px;white-space:pre-wrap";
});
