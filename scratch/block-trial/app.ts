/** Throw-away (block trial): the scene to play and edit by hand, and the measuring that writes its numbers down. */
// @ts-nocheck
import { createLook } from "./look.ts";
import { again, clearings, compose, ink, loadTrial } from "./scene.ts";

const $ = (id) => document.getElementById(id);
const SPANS = [[0, 15.8, "Cold open"], [249.9, 271.6, "The crossing"], [434.1, 498.5, "Elephants on rafts"]];
const wait = () => new Promise((r) => requestAnimationFrame(r));
const med = (a) => [...a].sort((p, q) => p - q)[a.length >> 1];
const slow = (a) => [...a].sort((p, q) => p - q)[Math.min(a.length - 1, Math.floor(a.length * 0.95))];
const r1 = (v) => Math.round(v * 10) / 10;

export async function boot(read, content, save) {
  const t0 = performance.now();
  const look = await createLook("", read);
  const d = await loadTrial(content, "rhone-uebergang-nah");
  look.plant(clearings(d.scene));
  const stage = $("stage");
  const over = $("over");
  stage.prepend(look.canvas);
  const box = () => {
    const r = stage.getBoundingClientRect();
    const k = Math.min(window.devicePixelRatio || 1, 2560 / r.width);
    return [Math.round(r.width * k), Math.round((r.width * k * 9) / 16)];
  };
  const S = { t: 262, span: 1, play: false, free: null, light: "", extra: 0, busy: false, dirty: true, last: null };
  const ox = over.getContext("2d");
  const LIGHT = { evening: ["evening", 0], night: ["evening", 1], day: ["day", 0], golden: ["golden", 0] };
  const paint = (w, h, t = S.t, v = S.free, light = S.light, extra = S.extra) => {
    const c = compose(look, d.scene, t, extra);
    const L = light ? { rung: LIGHT[light][0], next: LIGHT[light][0], mix: 0, night: LIGHT[light][1] } : c.light;
    look.draw(v ?? c.view, w, h, t, L, c.things, c.blocks, { ss: 1, shadow: 2048 });
    if (over.width !== w || over.height !== h) [over.width, over.height] = [w, h];
    ox.clearRect(0, 0, w, h);
    c.view = v ?? c.view;
    c.light = L;
    ink(ox, look, c, w, h, t);
    S.last = c;
  };
  paint(...box());
  look.finish();
  const open = performance.now() - t0;

  const clock = () => {
    $("time").value = String((S.t - SPANS[S.span][0]) / (SPANS[S.span][1] - SPANS[S.span][0]));
    const b = d.scene.beats.find((q) => S.t < q.end) ?? d.scene.beats.at(-1);
    $("beat").textContent = `${b.id} · ${S.t.toFixed(1)} s`;
    $("cam").textContent = S.free ? "Back to the scene camera" : "Scene camera";
    $("cam").disabled = !S.free;
  };
  let was = 0;
  const loop = (now) => {
    requestAnimationFrame(loop);
    if (S.busy) return;
    const dt = Math.min(0.1, (now - was) / 1000);
    was = now;
    if (S.play) {
      S.t += dt;
      if (S.t > SPANS[S.span][1]) S.t = SPANS[S.span][0];
    } else if (!S.dirty) return;
    S.dirty = false;
    paint(...box());
    if (S.play) $("fps").textContent = `${Math.round(1 / Math.max(dt, 0.001))} pictures a second`;
    else $("fps").textContent = "";
    clock();
  };
  requestAnimationFrame(loop);

  // ---------- by hand
  const spans = $("spans");
  SPANS.forEach((s, i) => {
    const b = document.createElement("button");
    b.textContent = s[2];
    b.onclick = () => { S.span = i; S.t = s[0] + 0.05; S.free = null; S.dirty = true; press(spans, b); };
    spans.append(b);
  });
  const press = (p, b) => [...p.querySelectorAll("button")].forEach((q) => q.setAttribute("aria-pressed", String(q === b)));
  press(spans, spans.children[1]);
  $("play").onclick = () => { S.play = !S.play; $("play").textContent = S.play ? "Pause" : "Play"; };
  $("time").oninput = (e) => { const s = SPANS[S.span]; S.t = s[0] + Number(e.target.value) * (s[1] - s[0]); S.dirty = true; };
  $("cam").onclick = () => { S.free = null; S.dirty = true; };
  $("light").onchange = (e) => { S.light = e.target.value; S.dirty = true; };
  const undo = [];
  const shift = (g, i, dx, dy) => { for (const k of d.file.groups.find((q) => q.id === g).keys) if (k.points) k.points[i] = [k.points[i][0] + dx, k.points[i][1] + dy]; };
  $("undo").onclick = () => { const u = undo.pop(); if (!u) return; shift(u.g, u.i, -u.dx, -u.dy); again(d); look.plant(clearings(d.scene)); $("undo").disabled = !undo.length; S.dirty = true; };
  $("undo").disabled = true;
  const place = (e) => { const r = stage.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * over.width, ((e.clientY - r.top) / r.height) * over.height]; };
  const near = (x, y) => {
    let best = null;
    for (const p of S.last.over.picks) {
      const [X, Y] = look.project(p.x, p.y, p.z, over.width, over.height);
      const q = Math.hypot(X - x, Y - y);
      if (q < (32 * over.width) / 1280 && (!best || q < best.q)) best = { ...p, q };
    }
    return best;
  };
  let grab = null;
  stage.onpointerdown = (e) => {
    if (S.busy) return;
    const [x, y] = place(e);
    const u = near(x, y);
    const v = S.free ?? S.last.view;
    grab = u ? { u, at: look.pick(x, y, over.width, over.height), dx: 0, dy: 0 } : { x, y, v: { ...v } };
    stage.setPointerCapture(e.pointerId);
    e.preventDefault();
  };
  stage.onpointermove = (e) => {
    const [x, y] = place(e);
    if (!grab) { stage.style.cursor = S.last && near(x, y) ? "grab" : "move"; return; }
    if (grab.u) {
      const p = look.pick(x, y, over.width, over.height);
      const [dx, dy] = [p[0] - grab.at[0] - grab.dx, p[1] - grab.at[1] - grab.dy];
      shift(grab.u.group, grab.u.index, dx, dy);
      grab.dx += dx;
      grab.dy += dy;
      again(d);
    } else {
      const k = grab.v.width / over.width;
      S.free = { ...grab.v, x: grab.v.x - (x - grab.x) * k, y: grab.v.y + ((y - grab.y) * k) / 0.866 };
    }
    S.dirty = true;
  };
  stage.onpointerup = stage.onpointercancel = () => {
    if (grab?.u && (grab.dx || grab.dy)) { undo.push({ g: grab.u.group, i: grab.u.index, dx: grab.dx, dy: grab.dy }); $("undo").disabled = false; look.plant(clearings(d.scene)); S.dirty = true; }
    grab = null;
  };
  stage.addEventListener("wheel", (e) => {
    e.preventDefault();
    const v = S.free ?? S.last.view;
    S.free = { ...v, width: Math.max(900, Math.min(70000, v.width * Math.exp(e.deltaY * 0.0012))) };
    S.dirty = true;
  }, { passive: false });
  addEventListener("resize", () => { S.dirty = true; });

  // ---------- measuring
  const gl = look.R.getContext();
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const card = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  $("card").textContent = String(card);
  const hash = async (c) => {
    const q = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    const h = new Uint8Array(await crypto.subtle.digest("SHA-256", q));
    return [...h.slice(0, 8)].map((b) => b.toString(16).padStart(2, "0")).join("");
  };
  async function measure(say, o = {}) {
    S.busy = true;
    S.play = false;
    $("play").textContent = "Play";
    const out = { started: new Date().toISOString(), card: String(card), browser: navigator.userAgent, cores: navigator.hardwareConcurrency, screen: `${screen.width}x${screen.height}@${devicePixelRatio}`, open: Math.round(open), steps: [] };
    const [w, h] = o.size ?? [1920, 1080];
    const limit = o.limit ?? 5000;
    /** n pictures: the drawing time with the card finished, and the time from one shown picture to the next. */
    const run = async (id, name, n, f) => {
      say(name);
      await wait();
      const [cost, gap] = [[], []];
      f(0);
      look.finish();
      const from = performance.now();
      for (let i = 0; i < n && performance.now() - from < limit; i++) {
        const a = performance.now();
        f(i / n);
        look.finish();
        cost.push(performance.now() - a);
      }
      const mid = performance.now();
      let last = 0;
      for (let i = 0; i < n && performance.now() - mid < limit; i++) {
        const now = await wait();
        if (last) gap.push(now - last);
        last = now;
        f(i / n);
      }
      out.steps.push({ id, name, w, h, n: cost.length, ms: r1(med(cost)), slow: r1(slow(cost)), shown: gap.length ? r1(med(gap)) : null, shownSlow: gap.length ? r1(slow(gap)) : null });
    };
    const v = { x: -6100, y: -12800, width: 5100 };
    let at = 0;
    say("Warming up");
    for (let i = 0; i < 12; i++) { paint(w, h, 250 + i, v, i % 2 ? "night" : "", 0); look.finish(); }
    await run("play", "Playing the crossing", 90, (u) => paint(w, h, 252 + u * 6, null, "", 0));
    await run("scrub", "Scrubbing through time", 60, (u) => paint(w, h, 250 + ((u * 7) % 1) * 21, null, "", 0));
    await run("pan", "Moving the map", 60, (u) => paint(w, h, 262, { ...v, x: v.x + 3000 * Math.sin(u * 6.28), y: v.y + 1500 * u }, "", 0));
    await run("zoom", "Zooming from close to the whole stage", 60, (u) => paint(w, h, 262, { ...v, width: 1500 * 40 ** u }, "", 0));
    await run("light", "Changing the light", 40, (u) => paint(w, h, 262, v, ["evening", "night", "day", "golden"][Math.floor(u * 40) % 4], 0));
    await run("drag", "Dragging a unit", 60, (u) => { const x = 300 * Math.sin(u * 3.14); shift("gallier", 1, x - at, 0); at = x; again(d); paint(w, h, 262, v, "", 0); });
    shift("gallier", 1, -at, 0);
    again(d);
    await run("crowd", "Playing with 60 more units (1,500 blocks)", 60, (u) => paint(w, h, 252 + u * 4, null, "", 60));
    // The film: the finished picture leaves the browser as a file, and the same second must give the same picture.
    const fc = document.createElement("canvas");
    const fx = fc.getContext("2d", { alpha: false, willReadFrequently: false });
    const film = [];
    const still = (t, W, H, ss) => {
      const c = compose(look, d.scene, t);
      look.draw(c.view, W, H, t, c.light, c.things, c.blocks, { ss, shadow: 4096 });
      if (fc.width !== W) [fc.width, fc.height] = [W, H];
      fx.drawImage(look.canvas, 0, 0);
      ink(fx, look, c, W, H, t);
    };
    for (const [W, H, ss] of o.film ?? [[1920, 1080, 1.5], [3840, 2160, 1], [3840, 2160, 1.5]]) {
      say(`Film pictures, ${W} × ${H}${ss > 1 ? `, drawn ${ss} times larger` : ""}`);
      await wait();
      const [dr, en, first, second] = [[], [], [], []];
      let size = 0;
      try {
        still(6, W, H, ss);
        look.finish();
        const from = performance.now();
        const times = [3, 9, 252, 258, 266, 440, 452, 480];
        for (const t of times) {
          if (performance.now() - from > limit * 4) break;
          const a = performance.now();
          still(t, W, H, ss);
          fx.getImageData(0, 0, 1, 1);
          const b = performance.now();
          // src/film/film.ts hands ffmpeg raw pixels, so that is what leaves the page here too.
          size += fx.getImageData(0, 0, W, H).data.length;
          dr.push(b - a);
          en.push(performance.now() - b);
        }
        for (const list of [first, second]) for (const t of times.slice(0, Math.min(dr.length, 4))) { still(t, W, H, ss); list.push(await hash(fc)); }
        film.push({ w: W, h: H, ss, n: dr.length, draw: r1(med(dr)), drawSlow: r1(slow(dr)), file: r1(med(en)), mb: r1(size / dr.length / 1e5) / 10, same: `${first.filter((q, i) => q === second[i]).length} of ${first.length}`, hashes: first });
      } catch (e) { film.push({ w: W, h: H, ss, error: String(e.message ?? e) }); }
    }
    out.film = film;
    const m = performance.memory;
    out.jsMB = m ? Math.round(m.usedJSHeapSize / 1e6) : null;
    out.triangles = look.R.info.render.triangles;
    out.lost = gl.isContextLost();
    S.busy = false;
    S.dirty = true;
    await save?.(out);
    return out;
  }
  return { S, look, d, paint, measure, open, clock };
}
