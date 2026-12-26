/**
 * The preview page (`npm run preview`): the stage with pan and zoom, the scene with a time slider and its beats, and a
 * button for a still drawn by headless Chrome with the GPU off (what the film will show).
 *
 * The page keeps state for the controls only (the second, the free camera). Every picture is drawFrame of the scene's
 * moment at that second; playing only moves the slider.
 */
import { momentOf, type View } from "../scene/model.ts";
import { drawFrame, projector } from "./frame.ts";
import { zoomed } from "./free-view.ts";
import type { Spot } from "./lens.ts";
import { lensPanel } from "./lens-panel.ts";
import { UNITS } from "./ground.ts";
import { loadScene, lookOf } from "./scene-load.ts";
import { soundPlayer } from "./sound.ts";

const CSS = `
body{margin:0;background:#1c140f;color:#eadcc0;font:14px/1.4 Georgia,serif;display:flex;height:100vh;overflow:hidden}
#left{flex:1;display:flex;flex-direction:column;min-width:0}
#stage{flex:1;display:flex;align-items:center;justify-content:center;min-height:0;position:relative}
canvas{background:#4a2a1d;cursor:grab;max-width:100%;max-height:100%}
canvas.dragging{cursor:grabbing}
#bar{display:flex;gap:10px;align-items:center;padding:8px 12px;background:#2a1d15;border-top:1px solid #4a3426}
#bar input[type=range]{flex:1}
#soundbar{padding:4px 12px;background:#2a1d15;border-top:1px solid #3b2a1e}
#soundbar select{background:#4a3426;color:#eadcc0;border:1px solid #6b4c38;border-radius:3px;font:inherit}
button{background:#4a3426;color:#eadcc0;border:1px solid #6b4c38;border-radius:3px;padding:4px 10px;font:inherit;cursor:pointer}
button.on{background:#8a5a2b}
#time{font-variant-numeric:tabular-nums;min-width:120px}
#status{padding:4px 12px;font-size:12px;color:#b8a789;background:#22180f;min-height:18px}
#side{width:390px;overflow:auto;background:#24190f;border-left:1px solid #4a3426;padding:10px 14px}
h1{font-size:16px;margin:4px 0 10px}
.beat{padding:8px;margin:0 0 8px;border:1px solid #3b2a1e;border-radius:4px;cursor:pointer}
.beat.now{border-color:#c88a3c;background:#33241a}
.beat .h{display:flex;justify-content:space-between;color:#c8a878;font-size:12px}
.beat .text{margin:4px 0}
.beat .see{font-size:12px;color:#a8977a;font-family:system-ui,sans-serif}
.beat .facts{font-size:11px;color:#8f7f66;font-family:system-ui,sans-serif;margin-top:3px}
.legend{font-size:12px;font-family:system-ui,sans-serif;color:#b8a789;border-top:1px solid #3b2a1e;margin-top:12px;padding-top:8px}
.legend b{color:#eadcc0}
`;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, ...kids: (Node | string)[]) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  e.append(...kids);
  return e;
};

async function main(): Promise<void> {
  const query = new URLSearchParams(location.search);
  const name = query.get("scene")!;
  const look = { ...lookOf(query), orPainted: true };
  document.head.append(el("style", {}, CSS));
  document.body.append(el("div", { id: "status" }, "Lade die Bühne …"));
  const { scene, assets, script } = await loadScene(name, look);
  document.body.textContent = "";

  const canvas = el("canvas");
  const slider = el("input", { type: "range", min: "0", max: String(scene.seconds), step: "0.01", value: "0" }) as HTMLInputElement;
  const time = el("span", { id: "time" });
  const play = el("button", {}, "▶ Abspielen");
  const free = el("button", { title: "Karte selbst verschieben (ziehen) und zoomen (Mausrad)" }, "Kamera: frei");
  const lensButton = el("button", { title: "Färbt das Bild nach Belegen: Fakt, erschlossen, vermutet, erfunden. Klick auf ein Ding zeigt seine Fakten und Stellen. Nie im Film." }, "Beleg-Linse");
  const still = el("button", { title: "Dieses Bild in Chrome ohne Grafikkarte zeichnen lassen, wie der Film" }, "Standbild speichern");
  const status = el("div", { id: "status" });
  const sound = soundPlayer(name, (text) => (status.textContent = text));
  const beats = scene.beats.map((b, i) => {
    const facts = script.beats[i]?.facts ?? [];
    const d = el(
      "div",
      { class: "beat" },
      el("div", { class: "h" }, el("span", {}, `${i + 1}. ${b.id}`), el("span", {}, `${b.start.toFixed(1)}–${b.end.toFixed(1)} s · ${b.words} Wörter`)),
      el("div", { class: "text" }, b.text),
      el("div", { class: "see" }, b.see),
      el("div", { class: "facts" }, facts.length ? `Fakten: ${facts.join(", ")}` : `ohne Fakt: ${script.beats[i]?.without_fact ?? "?"}`),
    );
    d.addEventListener("click", () => seek(b.start + 0.01));
    return d;
  });
  const legend = el(
    "div",
    { class: "legend" },
    el("div", {}, el("b", {}, "Belegt: "), "was die Fakten der Beats sagen (Allobroger, Kolonne, Tiere über den Rand, Tag 9, Schnee auf den Gipfeln, die Poebene)."),
    el("div", {}, el("b", {}, "Rekonstruiert: "), "die Route (kurze Striche), der Abschnitt des Überfalls und der Schlucht: Strecken der gezeichneten Route, keine bekannten Orte."),
    el("div", {}, el("b", {}, "Gewählt: "), "Zeiten (130 Wörter/min + 0,6 s), Kamera, Stimmungen, Zahl und Abstand der Zeichen, Schneegrenze 2750 m."),
    el("div", {}, el("b", {}, "Blöcke: "), "ihre Zahl ist keine Zahl von Männern."),
  );
  document.body.append(
    el("div", { id: "left" }, el("div", { id: "stage" }, canvas), el("div", { id: "bar" }, play, slider, time, free, lensButton, still), el("div", { id: "soundbar" }, sound.bar), status),
    el("div", { id: "side" }, el("h1", {}, scene.file.title), el("div", {}, ...beats), legend),
  );
  const lens = lensPanel(scene, () => redraw());
  document.getElementById("side")!.prepend(lens.panel);
  lensButton.addEventListener("click", () => lensButton.classList.toggle("on", lens.toggle()));

  const ctx = canvas.getContext("2d")!;
  let t = 0;
  // The free camera starts on the whole stage, for exploring.
  const box = assets.stage.box;
  let view: View | null = { x: (box.west + box.east) / 2, y: (box.south + box.north) / 2, mpu: (box.east - box.west) / 1280 };
  let pending = false;

  const size = () => {
    const host = canvas.parentElement!.getBoundingClientRect();
    const w = Math.max(320, Math.floor(Math.min(host.width, (host.height * 16) / 9)));
    const h = Math.round((w * 9) / 16);
    const dpr = window.devicePixelRatio || 1;
    [canvas.width, canvas.height] = [Math.round(w * dpr), Math.round(h * dpr)];
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
  };
  /** Where a place falls in the canvas: by the slanted camera of the blocks, or straight from above in the old look. */
  const spot = (v: View, scale: number): Spot => {
    const blocks = assets.blocks;
    if (blocks) {
      blocks.aim(v, canvas.width, canvas.height);
      return (p) => blocks.px(p);
    }
    const P = projector(v, canvas.width, canvas.height, scale);
    return ([x, y]) => [P.x(x), P.y(y)];
  };
  const lean = assets.blocks?.lean ?? 1;
  const render = () => {
    pending = false;
    const m = momentOf(scene, t);
    const scale = Math.min(canvas.width, canvas.height) / UNITS;
    drawFrame(ctx, assets, scene, m, scale, view ?? m.view);
    lens.draw(ctx, t, spot(view ?? m.view, scale), scale);
    time.textContent = `${t.toFixed(2)} / ${scene.seconds.toFixed(2)} s`;
    beats.forEach((d, i) => d.classList.toggle("now", i === m.beat.index));
    const v = view ?? m.view;
    status.textContent = `${view ? "Kamera frei (ziehen, Mausrad; Knopf schaltet zur Szenen-Kamera)" : "Szenen-Kamera"} · Bildbreite ${((v.mpu * 1280) / 1000).toFixed(1)} km · Mitte ${(v.x / 1000).toFixed(1)} / ${(v.y / 1000).toFixed(1)} km`;
  };
  const redraw = () => {
    if (!pending) {
      pending = true;
      requestAnimationFrame(render);
    }
  };
  const setTime = (s: number) => {
    t = Math.min(scene.seconds, Math.max(0, s));
    slider.value = String(t);
    redraw();
  };
  /** A second the owner chose: the picture goes there, and the sound plays a snippet of it, or plays on from it (#334). */
  const seek = (s: number) => {
    setTime(s);
    if (playing) sound.play(t, () => t);
    else sound.scrub(t);
  };
  const setFree = (on: boolean) => {
    view = on ? { ...(view ?? momentOf(scene, t).view) } : null;
    free.textContent = on ? "Kamera: frei" : "Kamera: Szene";
    free.classList.toggle("on", on);
    redraw();
  };

  slider.addEventListener("input", () => seek(Number(slider.value)));
  free.addEventListener("click", () => setFree(!view));
  let playing = false;
  let last = 0;
  let frame = 0;
  const tick = (now: number) => {
    if (!playing) return;
    // The sound is the clock while it plays (#334); before its stems are in, the frame clock.
    setTime(sound.time() ?? t + (now - last) / 1000);
    last = now;
    if (t >= scene.seconds) stop();
    else frame = requestAnimationFrame(tick);
  };
  const stop = () => {
    playing = false;
    // Without this, play, pause and play within one frame leaves two loops running (#428).
    cancelAnimationFrame(frame);
    sound.stop();
    play.textContent = "▶ Abspielen";
  };
  play.addEventListener("click", () => {
    if (playing) return stop();
    if (t >= scene.seconds) setTime(0);
    playing = true;
    play.textContent = "❚❚ Pause";
    sound.play(t, () => t);
    last = performance.now();
    frame = requestAnimationFrame(tick);
  });
  addEventListener("keydown", (e) => {
    if (e.key === " ") {
      e.preventDefault();
      // A held key repeats: only the first press counts.
      if (!e.repeat) play.click();
    } else if (e.key === "ArrowRight") seek(t + (e.shiftKey ? 1 : 0.1));
    else if (e.key === "ArrowLeft") seek(t - (e.shiftKey ? 1 : 0.1));
  });

  // Pan and zoom: any touch of the map frees the camera.
  let drag: { x: number; y: number } | null = null;
  canvas.addEventListener("pointerdown", (e) => {
    lens.down(e);
    if (!view) setFree(true);
    drag = { x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add("dragging");
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag || !view) return;
    const unit = canvas.clientHeight / UNITS;
    view.x -= ((e.clientX - drag.x) / unit) * view.mpu;
    view.y += ((e.clientY - drag.y) / unit) * view.mpu * lean;
    drag = { x: e.clientX, y: e.clientY };
    redraw();
  });
  canvas.addEventListener("pointerup", (e) => {
    const scale = Math.min(canvas.width, canvas.height) / UNITS;
    lens.up(e, canvas, spot(view ?? momentOf(scene, t).view, scale), scale);
    drag = null;
    canvas.classList.remove("dragging");
  });
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      if (!view) setFree(true);
      const r = canvas.getBoundingClientRect();
      const unit = r.height / UNITS;
      // Keep the point under the pointer where it is.
      const [ux, uy] = [(e.clientX - r.left - r.width / 2) / unit, (e.clientY - r.top - r.height / 2) / unit];
      view = zoomed(view!, assets.stage.box, e.deltaY, e.deltaMode, ux, uy * lean);
      redraw();
    },
    { passive: false },
  );

  still.addEventListener("click", async () => {
    status.textContent = `Standbild bei ${t.toFixed(2)} s wird in Chrome (ohne Grafikkarte) gezeichnet …`;
    const r = await fetch(`/still?scene=${encodeURIComponent(name)}&t=${t.toFixed(3)}${assets.blocks ? `&look=blocks${look.light ? `&light=${look.light}` : ""}` : assets.painted ? `&look=painted${look.light ? `&light=${look.light}` : ""}${look.counters ? `&counters=${look.counters}` : ""}` : ""}`, { method: "POST" });
    const body = r.ok ? ((await r.json()) as { written: string[] }) : null;
    status.textContent = body ? `Gespeichert: ${body.written.join(", ")} (Szenen-Kamera, 1920 × 1080)` : `Fehler: ${await r.text()}`;
  });

  addEventListener("resize", () => {
    size();
    redraw();
  });
  size();
  setFree(true);
}

main().catch((e: Error) => {
  document.body.textContent = `Fehler: ${e?.stack ?? e}`;
  document.body.style.cssText = "color:#f0d0c0;background:#300;font:14px monospace;padding:20px;white-space:pre-wrap";
});
