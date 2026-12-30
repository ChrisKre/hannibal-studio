/** The clips. Each shows one way to move data on a map, with real figures from prep.ts. */
import { aligned, BLUES, C, circle, clamp, de, dot, equalEarth, head, land, line, mix, morph, nameOf, OWID, perPerson, rect, row, seg, shapes, text, W } from "./kit.ts";
import type { Clip, Ctx, P, Shape } from "./kit.ts";
declare const d3: any;
declare const DATA: any;
const NOW = 2025;
const S = DATA.show;

/** 1. The map becomes a ranking and goes back. */
const ranking: Clip = { id: "1-rangliste", seconds: 10, make() {
  const all = shapes(equalEarth());
  const list = S.top_co2_2025 as { code: string; value: number }[];
  const x0 = 470, wide = 1180, top = 205, step = 80, h = 46;
  const bars = list.map((r, i) => {
    const s = all.find((x) => x.code === r.code)!, w = (wide * r.value) / list[0].value;
    return { ...r, s, w, y: top + i * step, to: aligned(s.main, rect(x0, top + i * step, w, h)) };
  });
  const chosen = new Set(list.map((r) => r.code));
  return (g, t) => {
    head(g, "Die zehn größten CO₂-Verursacher", "Ausstoß im Jahr 2025, ohne Landnutzung", OWID);
    land(g, all, (s) => (chosen.has(s.code!) ? null : C.land), 1 - seg(t, 1.6, 2.8) + seg(t, 8, 9.2));
    g.save(); g.globalAlpha = seg(t, 2.6, 3.4) * (1 - seg(t, 6.8, 7.3)); line(g, [[x0, top - 14], [x0, top + 10 * step - 20]], C.axis, 1.5); g.restore();
    [...bars].reverse().forEach((b) => {
      const i = bars.indexOf(b), k = seg(t, 1.6 + i * 0.13, 3.4 + i * 0.13) - seg(t, 7 + i * 0.08, 8.8 + i * 0.08);
      morph(g, b.s, b.to, k, d3.interpolateRgb(C.land, C.blue)(seg(t, 0.5, 1.2)));
      const a = seg(t, 3.2 + i * 0.13, 3.8 + i * 0.13) * (1 - seg(t, 6.8, 7.2));
      text(g, nameOf(b.code), x0 - 22, b.y + h / 2, { align: "right", size: 30, weight: b.code === "DEU" ? 700 : 500, alpha: a });
      text(g, `${de(b.value / 1000, b.value < 1000 ? 2 : 1)} Mrd. t`, x0 + b.w + 18, b.y + h / 2, { size: 28, color: C.ink2, weight: b.code === "DEU" ? 700 : 500, alpha: a });
    });
  };
} };

/** 2. The map becomes a scatter plot and goes back. */
const scatter: Clip = { id: "2-punktwolke", seconds: 12, make() {
  const all = shapes(equalEarth());
  const x = d3.scaleLog([700, 160000], [220, 1780]), y = d3.scaleLog([0.03, 60], [930, 200]);
  const size = d3.scaleSqrt([0, 1.5e9], [0, 52]);
  const items = all.flatMap((s) => {
    const r = s.code ? row(s.code, 2022) : null;
    if (!r?.g || !r.p || !r.c) return [];
    const rad = Math.max(4, size(r.p));
    return [{ s, r: rad, to: aligned(s.main, circle(s.at[0], s.at[1], rad)), x: x(r.g / r.p) as number, y: y((r.c * 1e6) / r.p) as number }];
  }).sort((a, b) => b.r - a.r);
  const has = new Set(items.map((i) => i.s.code));
  const fit = S.income_co2, trend = (v: number): P => [x(v), y(10 ** (fit.intercept + fit.slope * Math.log10(v)))];
  const names: Record<string, [number, number, CanvasTextAlign]> = { DEU: [0, 34, "center"], CHN: [0, -66, "center"], IND: [0, 72, "center"], USA: [0, -48, "center"], PRK: [0, -26, "center"], COD: [0, 38, "center"], CHE: [0, 28, "center"], QAT: [0, -22, "center"] };
  return (g, t) => {
    head(g, "In reichen Ländern entsteht mehr CO₂ pro Kopf", "Jeder Kreis ist ein Land, seine Fläche zeigt die Zahl der Menschen. 2022", OWID + ", Wirtschaftskraft: Maddison Project 2023 (in Dollar von 2011)");
    const back = seg(t, 9, 9.6), axes = seg(t, 2.6, 3.6) * (1 - back);
    g.save(); g.globalAlpha = axes;
    for (const v of [1000, 3000, 10000, 30000, 100000]) { line(g, [[x(v), 190], [x(v), 940]], C.grid, 1.5); text(g, `${de(v)} $`, x(v), 965, { size: 22, color: C.ink2, align: "center" }); }
    for (const v of [0.1, 1, 10]) { line(g, [[200, y(v)], [1800, y(v)]], C.grid, 1.5); text(g, `${de(v, v < 1 ? 1 : 0)} t`, 185, y(v), { size: 22, color: C.ink2, align: "right" }); }
    text(g, "Wirtschaftskraft je Mensch", 1800, 1000, { size: 22, color: C.ink2, align: "right" });
    text(g, "CO₂ je Mensch", 60, 180, { size: 22, color: C.ink2 });
    g.restore();
    land(g, all, (s) => (has.has(s.code) && t > 1.2 && t < 11.2 ? null : C.land), 1 - seg(t, 2.2, 3.2) + seg(t, 10, 11));
    for (const i of items) {
      const late = ((i.x - 220) / 1560) * 0.8;
      const round = seg(t, 1.2, 2.2) - seg(t, 10.8, 11.7), go = seg(t, 2.2 + late, 3.8 + late) - seg(t, 9 + late * 0.5, 10.6 + late * 0.5);
      const fill = d3.interpolateRgb(C.land, i.s.code === "DEU" ? C.orange : C.blue)(seg(t, 0.8, 1.6) - seg(t, 11, 11.8));
      if (round < 1) morph(g, i.s, i.to, round, fill);
      else dot(g, mix(i.s.at[0], i.x, go), mix(i.s.at[1], i.y, go), i.r, fill, 0.85);
    }
    const k = seg(t, 5, 6.2), a = trend(1100), b = trend(90000);
    if (k > 0 && back < 1) { g.save(); g.globalAlpha = 1 - back; line(g, [a, [mix(a[0], b[0], k), mix(a[1], b[1], k)]], C.ink, 3, [10, 8]); g.restore(); }
    for (const i of items) { const n = names[i.s.code!]; if (n) text(g, nameOf(i.s.code!), i.x + n[0], i.y + n[1], { align: n[2], size: 24, weight: 600, halo: true, alpha: seg(t, 4.6, 5.2) * (1 - back) }); }
    text(g, "Beides geht zusammen.", 1780, 820, { size: 30, weight: 700, align: "right", alpha: seg(t, 6, 6.6) * (1 - back), halo: true });
    text(g, "Dass das eine das andere verursacht, zeigt das Bild allein nicht.", 1780, 862, { size: 24, color: C.ink2, align: "right", alpha: seg(t, 6.4, 7) * (1 - back), halo: true });
  };
} };

/** 3. Countries take the size of their people. */
const people: Clip = { id: "3-menschen-statt-flaeche", seconds: 10, make() {
  const all = shapes(equalEarth());
  const list = all.filter((s) => s.code && row(s.code, NOW).p);
  const k = Math.sqrt((0.62 * d3.sum(list, (s: Shape) => s.area)) / (Math.PI * d3.sum(list, (s: Shape) => row(s.code!, NOW).p)));
  const nodes = list.map((s) => ({ s, x: s.at[0], y: s.at[1], r: Math.max(1.5, k * Math.sqrt(row(s.code!, NOW).p!)) }));
  d3.forceSimulation(nodes).force("x", d3.forceX((n: any) => n.s.at[0]).strength(0.12)).force("y", d3.forceY((n: any) => n.s.at[1]).strength(0.12)).force("c", d3.forceCollide((n: any) => n.r + 1.2).iterations(6)).stop().tick(400);
  const items = nodes.map((n) => ({ ...n, to: aligned(n.s.main, circle(n.x, n.y, n.r)) }));
  const two = new Set(["CHN", "IND"]);
  return (g, t) => {
    head(g, "Zwei Länder, ein Drittel der Menschheit", t < 3 || t > 8 ? "Größe = Fläche des Landes" : "Größe = Zahl der Menschen, 2025", "Quelle: Our World in Data (CC BY 4.0), Bevölkerung aus mehreren Quellen (2024)");
    const kk = seg(t, 1.5, 4) - seg(t, 7.2, 9.2);
    land(g, all, (s) => (s.code && DATA.countries[s.code].p.at(-1) ? null : C.land), 1 - kk);
    for (const i of items) morph(g, i.s, i.to, kk, two.has(i.s.code!) ? d3.interpolateRgb("#9dc8f7", C.orange)(seg(t, 3.6, 4.4) - seg(t, 7, 7.6)) : "#9dc8f7");
    const a = seg(t, 3.8, 4.4) * (1 - seg(t, 6.9, 7.3));
    for (const i of items) if (i.r > 34) {
      const n = nameOf(i.s.code!), fit = Math.min(30, (i.r * 3) / n.length);
      if (fit >= 13) text(g, n, i.x, i.y, { size: fit, weight: 600, align: "center", alpha: a });
    }
    text(g, `${de(S.top_people_2025[1].sum)} %`, 60, 860, { size: 92, weight: 700, alpha: seg(t, 4.4, 5) * (1 - seg(t, 6.9, 7.3)) });
    text(g, "aller Menschen leben in", 60, 930, { size: 28, color: C.ink2, alpha: seg(t, 4.4, 5) * (1 - seg(t, 6.9, 7.3)) });
    text(g, "Indien und China", 60, 966, { size: 28, color: C.ink2, alpha: seg(t, 4.4, 5) * (1 - seg(t, 6.9, 7.3)) });
  };
} };

/** 4. Comparison: countries fill a bar until it is half full, and a second bar answers. */
const half: Clip = { id: "4-bis-zur-haelfte", seconds: 11, make() {
  const all = shapes(equalEarth(220, 165, 1800, 815));
  const x0 = 260, wide = 1560, h = 48, y1 = 862, y2 = 950;
  const colors = [C.blue, C.orange, C.aqua];
  const total = DATA.world.c.at(-1), folk = DATA.world.p.at(-1);
  let sum = 0, heads = 0;
  const parts = (S.top_co2_2025 as any[]).slice(0, 3).map((r, i) => {
    const s = all.find((q) => q.code === r.code)!, w = (wide * r.value) / total, x = x0 + sum, hw = (wide * row(r.code, NOW).p!) / folk, hx = x0 + heads;
    sum += w; heads += hw;
    return { code: r.code, s, w, x, hw, hx, share: r.sum, color: colors[i], to: aligned(s.main, rect(x, y1, w, h)), too: aligned(s.main, rect(hx, y2, hw, h)), at: 1 + i * 1.4 };
  });
  const count = ["1 Land", "2 Länder", "3 Länder"];
  return (g, t) => {
    head(g, "Drei Länder stoßen mehr CO₂ aus als alle anderen zusammen", "Anteil am weltweiten Ausstoß 2025, ohne Landnutzung", OWID + ", Bevölkerung: mehrere Quellen (2024)");
    land(g, all);
    for (const p of parts) { g.save(); g.globalAlpha = seg(t, p.at - 0.6, p.at); g.fillStyle = p.color; g.fill(p.s.path); g.strokeStyle = "#fff"; g.lineWidth = 1; g.stroke(p.s.path); g.restore(); }
    const bar = (y: number, a: number, label: string) => { g.save(); g.globalAlpha = a; g.fillStyle = C.land; g.fillRect(x0, y, wide, h); g.restore(); text(g, label, x0 - 24, y + h / 2, { align: "right", size: 28, weight: 600, alpha: a }); };
    const second = seg(t, 6, 6.6);
    bar(y1, 1, "CO₂"); bar(y2, second, "Menschen");
    for (const p of parts) {
      const k = seg(t, p.at, p.at + 1.1);
      if (k > 0) morph(g, p.s, p.to, k, p.color);
      const i = parts.indexOf(p), k2 = seg(t, 6.3 + i * 0.35, 7.5 + i * 0.35);
      if (k2 > 0) morph(g, p.s, p.too, k2, p.color);
      text(g, nameOf(p.code), p.x + 9, y1 + h / 2, { size: 21, weight: 600, color: "#fff", alpha: seg(t, p.at + 1, p.at + 1.3) });
    }
    const half = x0 + wide / 2;
    line(g, [[half, y1 - 12], [half, y1 + h + 8]], C.ink, 2.5); text(g, "Hälfte", half, y1 - 30, { size: 22, weight: 600, align: "center", halo: true });
    const n = parts.filter((p) => t > p.at + 0.9).length;
    if (n) { text(g, count[n - 1], 60, 560, { size: 34, weight: 600 }); text(g, `${de(parts[n - 1].share)} %`, 60, 632, { size: 92, weight: 700 }); text(g, "des CO₂", 60, 700, { size: 28, color: C.ink2 }); }
    const share = d3.sum(parts, (p: any) => (100 * row(p.code, NOW).p!) / folk);
    text(g, `${de(share)} % der Menschen`, x0 + heads + 20, y2 + h / 2, { size: 28, weight: 700, alpha: seg(t, 8, 8.6) });
  };
} };

/** 5. Change over time: the years run, the map takes on colour, two lines draw themselves. */
const years: Clip = { id: "5-jahre-laufen", seconds: 12, make() {
  const all = shapes(equalEarth(200, 160, 1880, 1000));
  const stops = [0.1, 0.5, 1, 2.5, 5, 10, 20];
  const colour = d3.scaleLinear(stops.map(Math.log), BLUES).clamp(true);
  const at = (code: string, y: number) => { const a = perPerson(code, Math.floor(y)), b = perPerson(code, Math.min(NOW, Math.floor(y) + 1)); return a === null || b === null ? a ?? b : mix(a, b, y % 1); };
  const X = d3.scaleLinear([1950, NOW], [80, 440]), Y = d3.scaleLinear([0, 15], [960, 720]);
  const cross = S.china_passes_germany[0] as number;
  return (g, t) => {
    const y = mix(1950, NOW, clamp((t - 1) / 8.5));
    head(g, "China hat Deutschland überholt, auch pro Kopf", "CO₂ je Mensch und Jahr, ohne Landnutzung", OWID);
    land(g, all, (s) => { const v = s.code ? at(s.code, y) : null; return v === null ? C.land : colour(Math.log(Math.max(v, 0.05))); });
    text(g, String(Math.floor(y)), 60, 640, { size: 110, weight: 700 });
    line(g, [[X(1950), Y(0)], [X(NOW), Y(0)]], C.axis, 1.5);
    for (const v of [5, 10, 15]) { line(g, [[X(1950), Y(v)], [X(NOW), Y(v)]], C.grid, 1.5); text(g, `${v} t`, X(1950) - 8, Y(v), { size: 18, color: C.ink2, align: "right" }); }
    for (const [code, color, dy] of [["DEU", C.orange, 24], ["CHN", C.blue, -24]] as const) {
      const pts: P[] = d3.range(1950, Math.floor(y) + 1).map((q: number) => [X(q), Y(perPerson(code, q)!)]);
      pts.push([X(y), Y(at(code, y)!)]);
      line(g, pts, color, 4); const e = pts[pts.length - 1]; dot(g, e[0], e[1], 7, color);
      text(g, nameOf(code), e[0] + 14, y < 2018 ? e[1] : e[1] + dy, { size: 22, weight: 600, halo: true });
    }
    if (y >= cross) text(g, `Seit ${cross}`, X(cross) - 20, Y(13), { size: 24, weight: 700, align: "center", halo: true, alpha: seg(t, 9.4, 9.9) });
    const lx = 1290, lw = 480, grad = g.createLinearGradient(lx, 0, lx + lw, 0);
    stops.forEach((v, i) => { grad.addColorStop(i / 6, BLUES[i]); text(g, de(v, v % 1 ? 1 : 0), lx + (lw * i) / 6, 1062, { size: 19, color: C.ink2, align: "center" }); });
    g.fillStyle = grad; g.fillRect(lx, 1030, lw, 16);
    text(g, "Tonnen", lx + lw + 26, 1038, { size: 19, color: C.ink2 });
    g.fillStyle = C.land; g.fillRect(lx - 170, 1030, 26, 16); text(g, "keine Daten", lx - 136, 1038, { size: 19, color: C.ink2 });
  };
} };

/** 6. One point moves: where the middle of all emissions lies. */
const centre: Clip = { id: "6-schwerpunkt", seconds: 12, make() {
  const middle = DATA.geo.filter((s: any) => s.code).map((s: any) => ({ code: s.code, at: d3.geoCentroid(s.geometry) }));
  const world = { type: "FeatureCollection", features: DATA.geo.map((s: any) => ({ type: "Feature", geometry: s.geometry })) };
  const size = d3.scaleSqrt([0, 12500], [0, 72]);
  const marks: Record<number, [number, number, CanvasTextAlign]> = { 1900: [0, 34, "center"], 1950: [-20, 0, "right"], 1975: [0, -32, "center"], 2000: [0, -32, "center"], 2025: [24, 30, "left"] };
  return (g, t) => {
    const y = mix(DATA.from, DATA.to, clamp((t - 1) / 9)), i = Math.floor(y - DATA.from);
    head(g, "Der Schwerpunkt des CO₂ ist nach Asien gewandert", "Kreise: Ausstoß je Land. Orange: die Mitte von allen, 1900 bis 2025", OWID + ". Eigene Rechnung: der Ausstoß jedes Landes liegt vereinfacht in der Landesmitte.");
    const turn = mix(20, -45, seg(t, 1.5, 9.5));
    const proj = d3.geoOrthographic().rotate([turn, -62]).scale(425).translate([1080, 592]).clipAngle(90).precision(0.4);
    const path = d3.geoPath(proj, g);
    g.save(); g.beginPath(); g.rect(0, 160, W, 860); g.clip();
    g.beginPath(); path({ type: "Sphere" }); g.fillStyle = "#f5f7f9"; g.fill();
    g.beginPath(); path(world); g.fillStyle = "#dfe2e6"; g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 1; g.stroke();
    const eye = [-turn, 62];
    for (const m of middle) { const a = row(m.code, DATA.from + i).c ?? 0, b = row(m.code, Math.min(DATA.to, DATA.from + i + 1)).c ?? 0, c = mix(a, b, y % 1), far = d3.geoDistance(eye, m.at); if (c > 0 && far < 1.5) { const p = proj(m.at); dot(g, p[0], p[1], size(c), C.blue, 0.5); } }
    const upto = DATA.centre.slice(0, i + 1), last = DATA.centre[Math.min(i + 1, DATA.centre.length - 1)];
    const tip = d3.geoInterpolate(DATA.centre[i], last)(y % 1);
    const pts: P[] = [...upto, tip].map((p: P) => proj(p));
    line(g, pts, "#fff", 12); line(g, pts, C.orange, 6);
    for (const [q, [dx, dy, al]] of Object.entries(marks)) if (y >= +q) { const p = proj(DATA.centre[+q - DATA.from]); dot(g, p[0], p[1], 8, C.orange); text(g, q, p[0] + dx, p[1] + dy, { size: 28, weight: 700, align: al, halo: true }); }
    const e = pts[pts.length - 1]; dot(g, e[0], e[1], 14, C.orange);
    g.restore();
    text(g, String(Math.floor(y)), 60, 920, { size: 120, weight: 700 });
  };
} };

/** 7. Flows: lines run out from one place, the picture widens with them, a counter counts. */
const flows: Clip = { id: "7-stroeme", seconds: 11, make() {
  const home = DATA.frankfurt as P, R = 6371;
  const list = (DATA.flights as any[]).map((f) => ({ ...f, km: d3.geoDistance(home, f.at) * R })).sort((a, b) => a.km - b.km);
  const max = list[list.length - 1].km;
  const world = { type: "FeatureCollection", features: DATA.geo.map((s: any) => ({ type: "Feature", geometry: s.geometry })) };
  return (g, t) => {
    const k = clamp((t - 1) / 7), reach = max * 1.01 * (0.75 * k * k + 0.25 * k), view = Math.max(1500, reach * 1.12);
    const x0 = 1060, y0 = 600, scale = (430 / view) * R;
    head(g, `Von Frankfurt ohne Umstieg an ${list.length} Orte`, "Jede Linie ein Direktziel. Entfernung und Richtung sind maßstäblich", "Quelle: OpenFlights (ODbL), Streckendaten Stand Juni 2014, seither nicht aktualisiert");
    const proj = d3.geoAzimuthalEquidistant().rotate([-home[0], -home[1]]).scale(scale).translate([x0, y0]).clipAngle(140).precision(0.5);
    const path = d3.geoPath(proj, g);
    g.save(); g.beginPath(); g.rect(420, 165, 1500, 850); g.clip();
    g.beginPath(); path(world); g.fillStyle = C.land; g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 1; g.stroke();
    for (const km of [1000, 3000, 6000, 9000, 12000]) { const r = (km / R) * scale; if (r > 90 && r < 900) { g.beginPath(); g.arc(x0, y0, r, 0, 7); g.strokeStyle = C.axis; g.lineWidth = 1.5; g.stroke(); if (r < 420) text(g, `${de(km)} km`, x0, y0 + r, { size: 20, color: C.ink2, align: "center", halo: true }); } }
    let n = 0;
    for (const f of list) {
      const p = proj(f.at), far = Math.min(1, reach / f.km); if (far >= 1) n++;
      const e: P = [mix(x0, p[0], far), mix(y0, p[1], far)];
      g.globalAlpha = far < 1 ? 0.35 : 0.5; line(g, [[x0, y0], e], C.blue, 1.6); g.globalAlpha = 1;
      if (far >= 1) dot(g, e[0], e[1], 5, C.blue);
      // Small planes keep flying: position from the second alone.
      if (far >= 1) { const q = ((t * 2600) / f.km + f.km / 777) % 1; dot(g, mix(x0, p[0], q), mix(y0, p[1], q), 5, C.orange); }
    }
    dot(g, x0, y0, 10, C.ink);
    g.restore();
    text(g, String(n), 60, 560, { size: 130, weight: 700 });
    text(g, "Direktziele", 60, 645, { size: 30, color: C.ink2 });
    text(g, `bis ${de(Math.round(Math.min(reach, max) / 100) * 100)} km`, 60, 685, { size: 30, color: C.ink2 });
  };
} };

/** 8. Distribution: every country falls to its value. */
const spread: Clip = { id: "8-verteilung", seconds: 11, make() {
  const all = shapes(equalEarth());
  const X = d3.scaleLinear([0, 32], [130, 1800]), size = d3.scaleSqrt([0, 1.5e9], [0, 72]), mean = (DATA.world.c.at(-1) * 1e6) / DATA.world.p.at(-1);
  const nodes = all.filter((s) => s.code && row(s.code, NOW).p && row(s.code, NOW).c !== null).map((s) => { const v = perPerson(s.code!, NOW)!; return { s, v, r: Math.max(2.5, size(row(s.code!, NOW).p!)), fx: X(v), x: X(v), y: 590 + (s.at[1] - 590) * 0.2 }; });
  d3.forceSimulation(nodes).force("y", d3.forceY(590).strength(0.05)).force("c", d3.forceCollide((n: any) => n.r + 1).iterations(8)).stop().tick(500);
  const items = nodes.map((n) => ({ ...n, to: aligned(n.s.main, circle(n.x, n.y, n.r)) }));
  const has = new Set(items.map((i) => i.s.code));
  const tags: Record<string, [number, number]> = { IND: [0, 0], CHN: [0, 0], USA: [0, 0], DEU: [0, -40], QAT: [0, -28], SAU: [0, -34] };
  return (g, t) => {
    head(g, "Die meisten Menschen leben unter dem Durchschnitt", "CO₂ je Mensch 2025. Jeder Kreis ein Land, seine Fläche zeigt die Zahl der Menschen", OWID + ", Bevölkerung: mehrere Quellen (2024)");
    const back = seg(t, 9, 10.6), a = seg(t, 2.6, 3.4) * (1 - seg(t, 8.8, 9.3));
    land(g, all, (s) => (has.has(s.code) ? null : C.land), 1 - seg(t, 1, 2) + back);
    g.save(); g.globalAlpha = a; line(g, [[X(0), 965], [X(32), 965]], C.axis, 1.5);
    for (const v of [0, 5, 10, 15, 20, 25, 30]) text(g, `${v} t`, X(v), 992, { size: 22, color: C.ink2, align: "center" });
    g.restore();
    for (const i of items) {
      const late = (i.v / 32) * 1.2, k = seg(t, 1.2 + late, 3 + late) - seg(t, 9 + late * 0.3, 10.4 + late * 0.3), side = seg(t, 5.2, 5.8) * (1 - seg(t, 8.8, 9.3));
      morph(g, i.s, i.to, k, d3.interpolateRgb("#9dc8f7", i.v < mean ? C.blue : C.orange)(side));
    }
    for (const i of items) { const o = tags[i.s.code!]; if (o) { const inside = o[1] === 0; text(g, nameOf(i.s.code!), i.x, i.y + o[1], { size: inside ? 22 : 24, weight: 600, align: "center", halo: !inside, alpha: a * seg(t, 4.2, 4.7), color: inside && t > 5.5 ? "#fff" : C.ink }); } }
    const m = seg(t, 4.8, 5.4) * (1 - seg(t, 8.8, 9.3));
    if (m > 0) { g.save(); g.globalAlpha = m; line(g, [[X(mean), 200], [X(mean), 965]], C.ink, 2.5, [10, 7]); g.restore(); }
    text(g, `Weltdurchschnitt ${de(mean, 1)} t`, X(mean) + 16, 214, { size: 26, weight: 600, alpha: m });
    const left = seg(t, 5.6, 6.2) * (1 - seg(t, 8.8, 9.3));
    text(g, `${de(S.average_2025.people_below_percent)} %`, X(mean) + 16, 290, { size: 84, weight: 700, alpha: left });
    text(g, "der Menschen leben in Ländern links der Linie", X(mean) + 16, 352, { size: 28, color: C.ink2, alpha: left });
  };
} };

/** 9. Two things that moved together and part: a small pair of lines on every country, then the count for the world. */
const scissors: Clip = { id: "9-scheren", seconds: 13, make() {
  const euro = d3.geoConicEqualArea().parallels([40, 62]).rotate([-13, 0]).center([0, 52.5]).scale(1540).translate([1020, 590]).clipExtent([[380, 160], [W, 1015]]);
  const near = shapes(euro), all = shapes(equalEarth(200, 170, 1880, 1000));
  const apart = new Set(S.apart_1990_2022.codes as string[]);
  const place: Record<string, P> = { DEU: [10.2, 51.2], FRA: [2.4, 46.6], GBR: [-2.6, 54], ESP: [-4, 40], ITA: [12.6, 42.8], POL: [19.6, 52.9], SWE: [15.6, 60.4], NOR: [4.2, 62.2], FIN: [27.6, 63], ROU: [25, 45.4], UKR: [32.5, 49.6], GRC: [22.6, 39] };
  const w = 108, h = 88, X = d3.scaleLinear([1990, 2022], [0, w]), Y = d3.scaleLinear([0, 400], [h, 0]);
  return (g, t) => {
    const out = seg(t, 8, 9), y = mix(1990, 2022, clamp((t - 1.2) / 5.2));
    head(g, "Wirtschaft und CO₂ gehen nicht mehr überall zusammen", out < 0.5 ? "Veränderung seit 1990 (1990 = 100), Ausstoß im Land selbst" : "Blau: Wirtschaft größer und CO₂-Ausstoß kleiner als 1990. Stand 2022", OWID + ", Wirtschaftskraft: Maddison Project 2023");
    if (out < 1) {
      g.save(); g.globalAlpha = 1 - out;
      land(g, near);
      for (const [code, at] of Object.entries(place)) {
        const p = euro(at), x0 = p[0] - w / 2, y0 = p[1] - h / 2, a = seg(t, 0.4, 1);
        g.save(); g.globalAlpha *= a; g.translate(x0, y0);
        g.fillStyle = "rgba(255,255,255,0.92)"; g.beginPath(); g.roundRect(-12, -30, w + 24, h + 40, 8); g.fill();
        text(g, nameOf(code), w / 2, -13, { size: 18, weight: 600, align: "center" });
        line(g, [[0, Y(100)], [w, Y(100)]], C.axis, 1.2);
        const track = (k: "g" | "c"): P[] => { const base = row(code, 1990)[k]!, v = (q: number) => (100 * row(code, q)[k]!) / base, f = Math.floor(y), pts: P[] = d3.range(1990, f + 1).map((q: number) => [X(q), Y(v(q))]); if (f < 2022) pts.push([X(y), Y(mix(v(f), v(f + 1), y - f))]); return pts; };
        const A = track("g"), B = track("c");
        g.beginPath(); [...A, ...[...B].reverse()].forEach((q, i) => g[i ? "lineTo" : "moveTo"](q[0], q[1])); g.closePath(); g.fillStyle = "rgba(37,125,224,0.10)"; g.fill();
        line(g, A, C.orange, 3.5); line(g, B, C.blue, 3.5);
        g.restore();
      }
      text(g, String(Math.floor(y)), 60, 640, { size: 110, weight: 700 });
      line(g, [[60, 730], [110, 730]], C.orange, 5); text(g, "Wirtschaftskraft", 126, 730, { size: 26 });
      line(g, [[60, 772], [110, 772]], C.blue, 5); text(g, "CO₂-Ausstoß", 126, 772, { size: 26 });
      line(g, [[60, 814], [110, 814]], C.axis, 2); text(g, "Stand 1990", 126, 814, { size: 26, color: C.ink2 });
      g.restore();
    }
    if (out > 0) {
      g.save(); g.globalAlpha = out;
      land(g, all, (s) => (s.code && apart.has(s.code) ? d3.interpolateRgb(C.land, C.blue)(seg(t, 8.8, 9.8)) : C.land));
      const q = S.apart_1990_2022;
      text(g, `${q.count} von ${q.of}`, 60, 700, { size: 84, weight: 700, alpha: seg(t, 9.4, 10) }); text(g, "Ländern", 60, 762, { size: 30, color: C.ink2, alpha: seg(t, 9.4, 10) });
      text(g, "Rechnet man eingeführte Waren mit:", 60, 850, { size: 24, color: C.ink2, alpha: seg(t, 10.4, 11) });
      text(g, `${q.also_by_consumption} der ${q.with_trade_data} mit Handelsdaten`, 60, 886, { size: 26, weight: 700, alpha: seg(t, 10.4, 11) });
      g.restore();
    }
  };
} };

/** 10. Categories: every word is a point, then the points gather and can be counted. */
const words: Clip = { id: "10-punkte-zaehlen", seconds: 11, make() {
  const proj = equalEarth(), all = shapes(proj);
  const colors = [C.blue, C.orange, "#9a9ea5"], names = ["aus „cha“", "aus „te“", "andere"], across = 11, gap = 34;
  const seen = [0, 0, 0];
  const items = (DATA.tea as any[]).map((r) => { const k = r.kind - 1, n = seen[k]++, p = proj(r.at); return { k, n, x: p[0], y: p[1], X: 330 + k * 560 + (n % across) * gap, Y: 900 - Math.floor(n / across) * gap }; });
  return (g, t) => {
    head(g, "Tee oder Chai: zwei Wörter gingen um die Welt", "Jeder Punkt ist eine von 230 untersuchten Sprachen. Beide Wörter kommen aus China", "Quelle: World Atlas of Language Structures, Karte 138A (CC BY 4.0). Eine Auswahl von Sprachen, keine Zählung aller Sprecher");
    const back = seg(t, 9, 10);
    land(g, all, () => C.land, 1 - seg(t, 5, 6) + back);
    for (const i of items) {
      const on = seg(t, 0.8 + i.k * 1.2 + (i.n % 23) * 0.03, 1.2 + i.k * 1.2 + (i.n % 23) * 0.03), late = (i.n / 110) * 0.8, k = seg(t, 5 + late, 6.2 + late) - seg(t, 8.8 + late * 0.5, 10 + late * 0.5);
      if (on > 0) dot(g, mix(i.x, i.X, k), mix(i.y, i.Y, k), mix(9, 14, k) * on, colors[i.k]);
    }
    const a = seg(t, 6.8, 7.3) * (1 - seg(t, 8.6, 8.9)), key = seg(t, 0.8, 1.2) * (1 - seg(t, 5, 5.4));
    names.forEach((n, k) => {
      text(g, String(seen[k]), 316 + k * 560, 900 - Math.ceil(seen[k] / across) * gap - 74, { size: 72, weight: 700, alpha: a }); text(g, n, 316 + k * 560, 950, { size: 30, color: C.ink2, alpha: a });
      dot(g, 74, 850 + k * 44, 11, colors[k], key); text(g, n, 98, 850 + k * 44, { size: 26, alpha: key });
    });
  };
} };

/** 11. A ranking that keeps changing, beside the map that fills. */
const race: Clip = { id: "11-rennen", seconds: 15, make() {
  const all = shapes(equalEarth(960, 230, 1880, 900)), top = 230, step = 88, h = 46, x0 = 300, X = d3.scaleLinear([0, 30], [0, 560]);
  const list = DATA.sun as { code: string; share: number[] }[];
  const ranks = d3.range(16).map((i: number) => { const o = [...list].sort((a, b) => b.share[i] - a.share[i] || (a.code < b.code ? -1 : 1)); return new Map(o.map((r, n) => [r.code, n])); });
  const tone = d3.scaleLinear([0, 5, 10, 15, 20, 25, 28], ["#dfe9f5", ...BLUES.slice(1)]).clamp(true), of = new Map(list.map((r) => [r.code, r]));
  return (g, t) => {
    const q = clamp((t - 1) / 12) * 15, i = Math.min(14, Math.floor(q)), f = q - i;
    const val = (r: { share: number[] }) => mix(r.share[i], r.share[i + 1], f);
    head(g, "Pakistan holt beim Solarstrom auf", "Anteil der Sonne am Strom. Nur Länder ab 10 TWh mit Zahlen für jedes Jahr", "Quelle: Our World in Data (CC BY 4.0) nach Ember und Energy Institute");
    land(g, all, (s) => { const r = s.code && of.get(s.code); return r ? tone(val(r)) : C.land; });
    text(g, "Grau: nicht dabei", 1860, 950, { size: 22, color: C.ink2, align: "right" });
    g.save(); g.beginPath(); g.rect(0, top - 20, 960, 8 * step - 8); g.clip();
    for (const r of list) {
      const n = mix(ranks[i].get(r.code)!, ranks[i + 1].get(r.code)!, seg(f, 0.1, 1)); if (n > 8.5) continue;
      const y = top + n * step, v = val(r), pk = r.code === "PAK", w = X(v);
      g.globalAlpha = clamp(8.5 - n) ; g.fillStyle = pk ? C.orange : C.blue; g.fillRect(x0, y, w, h);
      text(g, nameOf(r.code), x0 - 18, y + h / 2, { size: 28, align: "right", weight: pk ? 700 : 500 }); text(g, `${de(v, 1)} %`, x0 + w + 14, y + h / 2, { size: 26, color: C.ink2, weight: pk ? 700 : 500 });
    }
    g.restore();
    line(g, [[x0, top - 16], [x0, top + 8 * step - 30]], C.axis, 1.5);
    text(g, String(2010 + Math.floor(q + 0.001)), 1400, 960, { size: 110, weight: 700, align: "center" });
    const p = of.get("PAK")!, a = seg(t, 0.6, 1);
    text(g, `Pakistan: Platz ${ranks[Math.floor(q + 0.001)].get("PAK")! + 1} von ${list.length}, ${de(val(p), 1)} %`, 60, 975, { size: 30, weight: 700, alpha: a });
  };
} };

/** 12. One place opens into its whole history: every day of 76 summers. */
const days: Clip = { id: "12-ein-ort-alle-tage", seconds: 12, make() {
  const at: P = [11.58, 50.93], base = d3.geoConicEqualArea().parallels([40, 62]).rotate([-11.58, 0]).center([0, 50.93]).translate([960, 590]);
  const world = { type: "FeatureCollection", features: DATA.geo.map((s: any) => ({ type: "Feature", geometry: s.geometry })) };
  const x0 = 190, y0 = 200, ch = 10, from = 91, to = 274, cw = 1130 / (to - from), ys: number[] = d3.range(1950, 2026), h = ys.length * ch;
  const box = rect(x0, y0, 1130, h), start = aligned(box, circle(960, 590, 13));
  const n = (y: number) => DATA.hot[y].filter((v: number | null) => v !== null && v >= 30).length, count = ys.map(n), bx = 1370, bw = 8;
  const months: [string, number][] = [["April", 91], ["Mai", 121], ["Juni", 152], ["Juli", 182], ["August", 213], ["September", 244]];
  const m = S.jena_days_of_30;
  return (g, t) => {
    const open = seg(t, 2.2, 3.4);
    head(g, "In Jena gibt es doppelt so viele heiße Tage wie früher", open < 0.5 ? "Tage mit 30 Grad oder mehr" : "Jede Zeile ein Jahr, jede Spalte ein Tag. Orange: 30 Grad oder mehr. Hell: 25 bis 30 Grad", "Quelle: NOAA GHCN-Daily, Station Jena (GM000004204). Eine einzelne Messstelle, nicht um Umzüge der Station bereinigt");
    if (open < 1) {
      g.save(); g.globalAlpha = 1 - open; g.beginPath(); g.rect(0, 165, W, 850); g.clip();
      base.scale(mix(900, 5200, seg(t, 0.4, 2.4))); g.beginPath(); d3.geoPath(base, g)(world); g.fillStyle = C.land; g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 1.5; g.stroke();
      g.restore(); const p = base(at); text(g, "Jena", p[0], p[1] - 40, { size: 32, weight: 700, align: "center", halo: true, alpha: 1 - seg(t, 2.2, 2.6) });
    }
    const k = seg(t, 2.2, 3.4); g.beginPath(); box.forEach((p, i) => g[i ? "lineTo" : "moveTo"](mix(start[i][0], p[0], k), mix(start[i][1], p[1], k))); g.closePath(); g.fillStyle = d3.interpolateRgb(C.orange, "#f3f4f6")(k); g.fill();
    if (t < 3.3) return;
    const upto = clamp((t - 3.5) / 4) * ys.length;
    for (const [s, d] of months) text(g, s, x0 + (d - from) * cw, y0 + h + 22, { size: 20, color: C.ink2, alpha: k });
    ys.forEach((y, r) => {
      if (y % 10 === 0) text(g, String(y), x0 - 14, y0 + r * ch + ch / 2, { size: 20, color: C.ink2, align: "right" });
      if (r > upto) return;
      for (let d = from; d < to; d++) { const v = DATA.hot[y][d]; if (v !== null && v >= 25) { g.fillStyle = v >= 30 ? C.orange : "#fbd9c5"; g.fillRect(x0 + (d - from) * cw, y0 + r * ch, cw, ch - 1); } }
      g.fillStyle = C.orange; g.globalAlpha = 1; g.fillRect(bx, y0 + r * ch, count[r] * bw * clamp(upto - r), ch - 2);
    });
    text(g, "Heiße Tage im Jahr", bx, y0 + h + 22, { size: 20, color: C.ink2 });
    const a = seg(t, 8, 8.6);
    for (const [f, l, v, s] of [[1950, 1979, m.mean_1950_1979, "1950 bis 1979"], [2010, 2025, m.mean_2010_2025, "2010 bis 2025"]] as const) {
      const X = bx + v * bw; g.save(); g.globalAlpha = a; line(g, [[X, y0 + (f - 1950) * ch], [X, y0 + (l - 1949) * ch]], C.ink, 3); g.restore();
      const y = f === 1950 ? y0 + 130 : y0 + 575; text(g, `${de(v, 1)} Tage`, 1860, y, { size: 42, weight: 700, align: "right", alpha: a, halo: true }); text(g, `im Schnitt ${s}`, 1860, y + 38, { size: 21, color: C.ink2, align: "right", alpha: a, halo: true });
    }
  };
} };

export const CLIPS: Clip[] = [ranking, scatter, people, half, years, centre, flows, spread, scissors, words, race, days];
