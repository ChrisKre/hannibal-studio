/**
 * What flashes, smokes, flies or glows over the ground, in picture pixels: strikes, smoke, arrows of a volley, arrows of a
 * plan, highlights. Every look draws them the same; each follows from the second alone.
 */
type Ctx = CanvasRenderingContext2D;

/**
 * A strike in the painted look (#220): a hot core that flares and dies in the first third, short rays, and a ring that
 * widens to 34 units with a dark edge so it reads on light ground. `age` runs 0 to 1. From the second alone.
 */
export function drawStrike(ctx: Ctx, x: number, y: number, age: number, u: number): void {
  ctx.save();
  const core = Math.max(0, 1 - age / 0.35);
  if (core > 0) {
    const r = (10 + 14 * (1 - core)) * u;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255, 252, 235, ${core.toFixed(3)})`);
    g.addColorStop(0.35, `rgba(255, 196, 90, ${(0.85 * core).toFixed(3)})`);
    g.addColorStop(1, "rgba(200, 80, 20, 0)");
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    ctx.globalCompositeOperation = "source-over";
    // Eight short rays.
    ctx.strokeStyle = `rgba(255, 240, 200, ${core.toFixed(3)})`;
    ctx.lineWidth = 2 * u;
    ctx.lineCap = "round";
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + 0.3;
      const [r0, r1] = [(7 + 10 * (1 - core)) * u, (14 + 16 * (1 - core)) * u];
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
      ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
      ctx.stroke();
    }
  }
  const ring = (8 + 26 * age) * u;
  ctx.globalAlpha = 1 - age;
  ctx.beginPath();
  ctx.arc(x, y, ring, 0, 2 * Math.PI);
  ctx.strokeStyle = "rgba(40, 18, 6, 0.8)";
  ctx.lineWidth = (5.5 - 3 * age) * u;
  ctx.stroke();
  ctx.strokeStyle = "#fff4d6";
  ctx.lineWidth = (3.2 - 1.8 * age) * u;
  ctx.stroke();
  ctx.restore();
}

/** A column of smoke: soft puffs that rise and drift east, thinning as they go. From the second alone. */
export function drawSmoke(ctx: Ctx, x: number, y: number, age: number, fade: number, u: number): void {
  ctx.save();
  for (let i = 0; i < 14; i++) {
    const born = i * 0.35;
    const life = age - born;
    if (life < 0) continue;
    const k = (life % 4.9) / 4.9;
    const r = (8 + 26 * k) * u;
    const px = x + (6 * k + 3 * Math.sin(i * 1.7 + life)) * u * 2;
    const py = y - (8 + 150 * k) * u;
    const g = ctx.createRadialGradient(px, py, 0, px, py, r);
    const al = 0.8 * (1 - k) * fade;
    g.addColorStop(0, `rgba(222, 214, 200, ${al.toFixed(4)})`);
    g.addColorStop(1, "rgba(222, 214, 200, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(px - r, py - r, 2 * r, 2 * r);
  }
  ctx.restore();
}

/** One arrow of a volley: in flight, lifted off its ground shadow by a high arc; then stuck slanting in the ground. */
export function drawShot(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, f: number, stuck: number, seed: number, u: number): void {
  const len = 11 * u;
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const arc = Math.min(160 * u, dist * 0.45);
  const at = (q: number): [number, number, number] => [x0 + (x1 - x0) * q, y0 + (y1 - y0) * q, 4 * arc * q * (1 - q)];
  ctx.save();
  ctx.lineCap = "round";
  if (f < 1) {
    const [gx, gy, lift] = at(f);
    const [hx, hy, hl] = at(Math.min(1, f + 0.02));
    const ang = Math.atan2(hy - hl - (gy - lift), hx - gx);
    const [dx, dy] = [Math.cos(ang), Math.sin(ang)];
    const g = Math.atan2(y1 - y0, x1 - x0);
    // The shadow on the ground, faint and blurred by height.
    ctx.strokeStyle = `rgba(20, 14, 6, ${(0.3 * (1 - lift / (arc + 1) * 0.6)).toFixed(3)})`;
    ctx.lineWidth = 1.6 * u;
    ctx.beginPath();
    ctx.moveTo(gx - Math.cos(g) * len, gy - Math.sin(g) * len);
    ctx.lineTo(gx, gy);
    ctx.stroke();
    const [x, y] = [gx, gy - lift];
    ctx.strokeStyle = "rgba(28, 20, 10, 0.95)";
    ctx.lineWidth = 1.6 * u;
    ctx.beginPath();
    ctx.moveTo(x - dx * len, y - dy * len);
    ctx.lineTo(x, y);
    ctx.stroke();
    // Fletching, pale.
    ctx.strokeStyle = "rgba(250, 244, 226, 0.85)";
    ctx.lineWidth = 1.1 * u;
    const [ex, ey] = [x - dx * len, y - dy * len];
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - dx * 3 * u - dy * s * 2.2 * u, ey - dy * 3 * u + dx * s * 2.2 * u);
      ctx.stroke();
    }
  } else {
    const alpha = Math.max(0, 1 - stuck / 2.5);
    if (alpha > 0.01) {
      // Stuck: a short shaft slanting back the way it came, its shadow on the ground.
      const g = Math.atan2(y1 - y0, x1 - x0) + Math.PI + (((seed * 0.618) % 1) - 0.5) * 0.5;
      const l = 6 * u;
      ctx.strokeStyle = `rgba(20, 14, 6, ${(0.3 * alpha).toFixed(3)})`;
      ctx.lineWidth = 1.4 * u;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + Math.cos(g) * l * 1.3 + 2 * u, y1 + Math.sin(g) * l * 0.6 + 1.5 * u);
      ctx.stroke();
      ctx.strokeStyle = `rgba(28, 20, 10, ${(0.95 * alpha).toFixed(3)})`;
      ctx.lineWidth = 1.5 * u;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + Math.cos(g) * l, y1 + Math.sin(g) * l - l * 0.7);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** A highlight along a line in picture units: drawn up to `grow` of its length, a soft wide glow under a bright core. */
export function drawHighlight(ctx: CanvasRenderingContext2D, pts: [number, number][], grow: number, alpha: number, t: number, u: number): void {
  if (pts.length < 2 || grow <= 0 || alpha <= 0) return;
  const lens = [0];
  for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  const end = lens[lens.length - 1]! * Math.min(1, grow);
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0]![0], pts[0]![1]);
    for (let i = 1; i < pts.length; i++) {
      if (lens[i]! <= end) { ctx.lineTo(pts[i]![0], pts[i]![1]); continue; }
      const f = (end - lens[i - 1]!) / (lens[i]! - lens[i - 1]! || 1);
      ctx.lineTo(pts[i - 1]![0] + (pts[i]![0] - pts[i - 1]![0]) * f, pts[i - 1]![1] + (pts[i]![1] - pts[i - 1]![1]) * f);
      break;
    }
  };
  // Once it has run its length it breathes slowly, about every two seconds.
  const breathe = grow >= 1 ? 0.8 + 0.2 * Math.sin(t * 3.1) : 1;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.globalCompositeOperation = "screen";
  for (const [w, a, blur] of [[20, 0.22, 16], [9, 0.3, 6], [3, 0.55, 2]] as const) {
    ctx.strokeStyle = `rgba(240, 190, 90, ${(a * alpha * breathe).toFixed(3)})`;
    ctx.lineWidth = w * u;
    ctx.shadowColor = `rgba(255, 210, 120, ${(0.8 * alpha).toFixed(3)})`;
    ctx.shadowBlur = blur * u;
    path();
    ctx.stroke();
  }
  ctx.restore();
}

/** An arrow that arcs over the ground, so that it does not read as a way marched. It grows from its start. */
export function drawArrow(ctx: Ctx, [x0, y0]: [number, number], [xe, ye]: [number, number], grown: number, u: number, halo: string, ink: string): void {
  const len = Math.hypot(xe - x0, ye - y0);
  // The control point lifts the middle by a fifth of the length, on the upper side of the picture.
  let [nx, ny] = [-(ye - y0) / len, (xe - x0) / len];
  if (ny > 0) [nx, ny] = [-nx, -ny];
  const [cx, cy] = [(x0 + xe) / 2 + nx * len * 0.2, (y0 + ye) / 2 + ny * len * 0.2];
  // The first part of the curve, up to `grow` (de Casteljau).
  const g = grown;
  const [qx, qy] = [x0 + (cx - x0) * g, y0 + (cy - y0) * g];
  const [x1, y1] = [(1 - g) ** 2 * x0 + 2 * (1 - g) * g * cx + g * g * xe, (1 - g) ** 2 * y0 + 2 * (1 - g) * g * cy + g * g * ye];
  const ang = Math.atan2(y1 - qy, x1 - qx);
  const head = 12 * u;
  for (const [style, width] of [[halo, 6.5], [ink, 3]] as const) {
    ctx.strokeStyle = style;
    ctx.fillStyle = style;
    ctx.lineWidth = width * u;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(qx, qy, x1 - Math.cos(ang) * head * 0.6, y1 - Math.sin(ang) * head * 0.6);
    ctx.stroke();
    const grow = width > 4 ? 1.5 * u : 0;
    ctx.beginPath();
    ctx.moveTo(x1 + Math.cos(ang) * grow, y1 + Math.sin(ang) * grow);
    ctx.lineTo(x1 - Math.cos(ang - 0.42) * (head + grow), y1 - Math.sin(ang - 0.42) * (head + grow));
    ctx.lineTo(x1 - Math.cos(ang + 0.42) * (head + grow), y1 - Math.sin(ang + 0.42) * (head + grow));
    ctx.closePath();
    ctx.fill();
  }
}
