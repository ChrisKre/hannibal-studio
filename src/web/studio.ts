/**
 * The editor page (`npm run studio`). Without `scene=` in the address it lists the scenes in content/scenes/; with it, it
 * shows that scene in the editor's view (src/web/editor.ts, grown out of the preview page): play, the time slider, the
 * beats, pan and zoom, stills drawn by headless Chrome, and the session (#248).
 */
import { german } from "../studio/german.ts";

interface SceneEntry {
  id: string;
  title: string;
  stage: string;
  script: string;
  seconds: number | null;
  beats: number | null;
  problem: string | null;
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
td.num{font-variant-numeric:tabular-nums;text-align:right}
.problem{color:#e0a080}
a{color:#e0b070}
`;
const BACK = "#back{position:fixed;left:10px;top:30px;z-index:5;background:#2a1d15cc;border:1px solid #6b4c38;border-radius:3px;padding:3px 9px;font:13px system-ui,sans-serif;color:#eadcc0;text-decoration:none}";

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, ...kids: (Node | string)[]) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  e.append(...kids);
  return e;
};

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
  const rows = scenes.map((s) => {
    const tr = el(
      "tr",
      { class: s.problem ? "broken" : "scene", "data-scene": s.id },
      el("td", { class: "title" }, s.problem ? s.title : el("a", { href: sceneHref(s.id, look) }, s.title)),
      el("td", {}, s.id),
      el("td", {}, s.stage),
      el("td", { class: "num" }, s.seconds === null ? "–" : `${s.seconds.toFixed(1)} s`),
      el("td", { class: "num" }, s.beats === null ? "–" : String(s.beats)),
      el("td", { class: s.problem ? "problem" : "" }, s.problem === null ? "bereit" : german(s.problem)),
    );
    if (!s.problem) tr.addEventListener("click", () => (location.href = sceneHref(s.id, look)));
    return tr;
  });
  document.body.append(
    el(
      "main",
      {},
      el("h1", {}, "Hannibal studio · Szenen"),
      el("p", {}, el("a", { href: "/?map" }, "Kampagnenkarte im Lauf des Krieges")),
      el("div", { class: "sub" }, `${scenes.length} Szenen in content/scenes/, ${scenes.filter((s) => !s.problem).length} bereit`),
      el("table", {}, el("tr", {}, ...["Titel", "Szene", "Bühne", "Länge", "Beats", "Stand"].map((h) => el("th", {}, h))), ...rows),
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
