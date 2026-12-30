/** The moving clips: each picture follows from its second alone. */
import { clamp, ease, mix } from "./common.js";
import * as linien from "./styles/linien.js";
import * as papier from "./styles/papier.js";
import * as schild from "./styles/ep1-schild.js";

const span = (t, a, b) => ease((t - a) / (b - a));

export const CLIPS = {
  // The lines light up from north to south, the towns grow out of them, the view turns and draws back.
  linien: {
    seconds: 11,
    frame(ctx, d, t) {
      const go = span(t, 0, 8.5), s = linien.STILL;
      linien.draw(ctx, d, 1, {
        yaw: mix(0.42, s.yaw, go), tilt: mix(1.12, s.tilt, go), zoom: mix(1.75, s.zoom, go),
        x: mix(960, s.x, go), y: mix(600, s.y, go), rise: span(t, 1, 5.5), reveal: clamp((t + 0.4) / 4.4), words: span(t, 7.8, 9),
      });
    },
  },
  // Sheet after sheet comes down, from the youngest land to the oldest, while the light goes round.
  papier: {
    seconds: 13,
    frame(ctx, d, t) {
      const START = 0.2, EACH = 1.15, FALL = 1.05, s = papier.STILL, back = span(t, 8.2, 10.2);
      const lift = s.lift.map((_, k) => { const f = clamp((t - START - k * EACH) / FALL); return (1 - f) ** 3; });
      papier.draw(ctx, d, 1, {
        lift, light: mix(-0.35, s.light, span(t, 0, 10.5)), words: span(t, 9.8, 10.8), flags: clamp((t - 9.6) / 1.6),
        zoom: mix(1.3, 1, back) + 0.12 * (1 - span(t, 0, 8.2)), x: mix(-190, 0, back),
      }, 2);
      const a = 1 - span(t, 8.2, 9), k = Math.min(6, Math.floor((t - START - 0.2) / EACH));
      if (a <= 0 || k < 0) return;
      const since = t - START - 0.2 - k * EACH;
      ctx.globalAlpha = a * clamp(since * 5); ctx.fillStyle = papier.SHEETS[Math.max(1, k)];
      ctx.font = `600 ${k ? 170 : 130}px Fraunces`; ctx.letterSpacing = "-6px";
      ctx.fillText(k ? String(papier.STEPS[k]).replace(".", ",") : "unter 42", 90, 560); ctx.letterSpacing = "0px";
      ctx.fillStyle = "#f6ecd2"; ctx.font = "400 34px Fraunces"; ctx.fillText(k ? "Jahre alt und älter im Schnitt" : "Jahre alt im Schnitt", 98, 624);
      ctx.globalAlpha = 1;
    },
  },
  // A light sweeps over the dark country from west to east; the signs throw it back and stay lit. Then down to the Wendland.
  "ep1-schild": {
    seconds: 15,
    frame(ctx, d, t) {
      const beam = -60 + ((t - 0.6) / 4.6) * (d.w + 200);
      const light = (x, y) => { const q = beam - x - y * 0.12; return q < 0 ? 0 : 0.8 + 0.2 * clamp(1 - q / 120); };
      const go = ease((t - 7.6) / 5);
      schild.draw(ctx, d, 1, undefined, { t: go, light, title: ease((t - 5) / 0.6), words: ease((t - 5.6) / 0.8) * (go > 0 && go < 1 ? clamp(Math.abs(go - 0.5) * 5 - 1) : 1) });
    },
  },
};
