/**
 * The shapes of the block style: trees, boats, rafts, tusks, the parts of a camp, and the sheet of marks on the blocks' tops. Each is
 * made once from numbers alone. Wood, earth and leaves have their own colours; a side's colour comes from
 * data/block-style.json and nowhere else.
 */
import * as T from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import style from "../../data/block-style.json" with { type: "json" };
import { COLOURS as SIDE_COLOURS, type SideColours } from "../scene/settings.ts";
import type { Part } from "../kits/kit.ts";
import { H, type MarkSign, SAIL } from "../scene/blocks.ts";

const clamp = (u: number) => Math.max(0, Math.min(1, u));
type Colour = string | T.Color | ((x: number, y: number, z: number) => T.Color);

/** A shape in one colour, or a colour by place, ready to be merged with others. */
export function paint(g: T.BufferGeometry, c: Colour): T.BufferGeometry {
  if (!g.attributes.normal) g.computeVertexNormals();
  if (g.index) g = g.toNonIndexed();
  for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k);
  const p = g.attributes.position;
  const a = new Float32Array(p.count * 3);
  const k = new T.Color();
  for (let i = 0; i < p.count; i++) {
    k.set(typeof c === "function" ? c(p.getX(i), p.getY(i), p.getZ(i)) : c);
    a.set([k.r, k.g, k.b], i * 3);
  }
  g.setAttribute("color", new T.BufferAttribute(a, 3));
  return g;
}
export const box = (l: number, h: number, w: number, x: number, y: number, z: number, c: Colour, turn = 0) => {
  const g = new T.BoxGeometry(l, h, w);
  if (turn) g.rotateY(turn);
  g.translate(x, y, z);
  return paint(g, c);
};
export const shade = (c: string, k: number) => new T.Color(c).multiplyScalar(k);
export const cylinder = (r: number, top: number, h: number, x: number, y: number, z: number, c: Colour, n = 14) => {
  const g = new T.CylinderGeometry(top, r, h, n);
  g.translate(x, y, z);
  return paint(g, c);
};
/** A pitched roof standing on y, its ridge along x. */
export const roof = (l: number, h: number, w: number, x: number, y: number, z: number, c: Colour, turn = 0) => {
  const [a, b] = [l / 2, w / 2];
  const P = [[-a, 0, b], [a, 0, b], [a, h, 0], [-a, h, 0], [a, 0, -b], [-a, 0, -b]];
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute([0, 1, 2, 0, 2, 3, 4, 5, 3, 4, 3, 2, 1, 4, 2, 5, 0, 3].flatMap((i) => P[i]!), 3));
  if (turn) g.rotateY(turn);
  g.translate(x, y, z);
  return paint(g, c);
};

/** A tree, about one unit across: four or five crowns, darker below. `k` picks one of a few. */
export function treeShape(k: number, fine = true): T.BufferGeometry {
  const L: T.BufferGeometry[] = [];
  const n = 4 + (k % 2);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + k;
    const r = i ? 0.3 + 0.12 * H(i, k) : 0;
    const s = i ? 0.3 + 0.1 * H(i, k + 9) : 0.42;
    const g = new T.IcosahedronGeometry(1, fine ? 2 : 0);
    g.deleteAttribute("normal");
    g.deleteAttribute("uv");
    const q = mergeVertices(g);
    const p = q.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const [x, y, z] = [p.getX(j), p.getY(j), p.getZ(j)];
      const e = 1 + 0.22 * Math.sin(x * 7 + i * 3 + k) * Math.sin(y * 8 + i) + 0.1 * Math.sin(z * 11 + k) + 0.1 * (H(j, i + k) - 0.5);
      p.setXYZ(j, x * e * s + Math.cos(a) * r, y * e * s * 0.85 + (i ? 0.5 + 0.2 * H(i, k + 4) : 0.8), z * e * s + Math.sin(a) * r);
    }
    q.computeVertexNormals();
    const c = new T.Color("#33472a").lerp(new T.Color("#5a6632"), H(i, k + 2));
    // What looks steeply down is never seen from the high camera.
    const nm = q.attributes.normal;
    const ix = [...q.index!.array];
    q.setIndex(ix.filter((_, o) => ((f) => nm.getY(ix[f]!) + nm.getY(ix[f + 1]!) + nm.getY(ix[f + 2]!) > -1.2)(o - (o % 3))));
    L.push(paint(q, (_x, y) => c.clone().multiplyScalar(0.5 + 0.6 * clamp(y - 0.3))));
  }
  return mergeGeometries(L);
}

/** A canoe, 1 long along x: a hull, darker inside, with thwarts. */
export function boatShape(wide = 0.42): T.BufferGeometry {
  const s = new T.Shape();
  const w = wide / 2;
  s.moveTo(-0.5, 0);
  s.quadraticCurveTo(-0.3, w, 0, w);
  s.quadraticCurveTo(0.3, w, 0.5, 0);
  s.quadraticCurveTo(0.3, -w, 0, -w);
  s.quadraticCurveTo(-0.3, -w, -0.5, 0);
  const hull = new T.ExtrudeGeometry(s, { depth: 0.15, bevelEnabled: false, curveSegments: 7 });
  hull.rotateX(-Math.PI / 2);
  const inside = new T.ShapeGeometry(s, 7);
  inside.rotateX(-Math.PI / 2);
  inside.scale(0.86, 1, 0.74);
  inside.translate(0, 0.153, 0);
  return mergeGeometries([paint(hull, "#6b4c2e"), paint(inside, "#1c130c"), ...[-0.22, 0.02, 0.26].map((x) => box(0.035, 0.02, wide * 0.8, x, 0.165, 0, "#7d5b38"))]);
}

/** A sea-going ship, 1 long along x: a hull with its deck, raised ends, a mast and a square sail that leans back, so that it is seen from above. */
export function shipShape(): T.BufferGeometry {
  const hull = boatShape(0.3);
  hull.scale(1, 1.1, 1);
  const sail = new T.BoxGeometry(0.03, 0.46, 0.56);
  sail.rotateZ(SAIL.lean);
  sail.translate(SAIL.at, SAIL.up, 0);
  return mergeGeometries([
    hull,
    box(0.72, 0.03, 0.2, 0, 0.17, 0, "#7d5b38"),
    box(0.1, 0.16, 0.12, -0.44, 0.2, 0, "#5a3f27"),
    box(0.07, 0.13, 0.06, 0.45, 0.19, 0, "#5a3f27"),
    box(0.03, 0.62, 0.03, 0.04, 0.46, 0, "#5a3f27"),
    paint(sail, "#e6d9b4"),
  ]);
}

/** A raft, 1 long: logs across, earth on top (Polybius 3.46, Livy 21.28), a rail on both sides (invented). */
export function raftShape(): T.BufferGeometry {
  const L: T.BufferGeometry[] = [];
  for (let i = 0; i < 9; i++) L.push(box(0.1, 0.1, 0.56 + 0.05 * H(i), -0.44 + i * 0.11, 0.03, 0, i & 1 ? "#5a3f27" : "#46301d"));
  const g = new T.BoxGeometry(0.93, 0.06, 0.46, 14, 1, 7);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, 0.035 + 0.03 * H(Math.round(p.getX(i) * 40), Math.round(p.getZ(i) * 40)));
  g.translate(0, 0.1, 0);
  L.push(paint(g, (x, _y, z) => shade("#54422a", 0.75 + 0.5 * H(Math.round(x * 30), Math.round(z * 30)))));
  for (const z of [-0.25, 0.25]) L.push(box(0.98, 0.045, 0.035, 0, 0.13, z, "#8a7044"));
  return mergeGeometries(L);
}

export function tuskShape(): T.BufferGeometry {
  const c = new T.QuadraticBezierCurve3(new T.Vector3(-6, 0, 0), new T.Vector3(5, -3, 0), new T.Vector3(9, 3, 0));
  return paint(new T.TubeGeometry(c, 6, 1.8, 5), "#d8cba6");
}

/** The plain shapes a camp is put together from (src/kits/camp/), each 1 by 1 by 1 and white; a tent stands on its floor. */
export function partShape(kind: Part["shape"]): T.BufferGeometry {
  // A wheel stands upright along the way it rolls; a hood is a cloth over bows.
  if (kind === "wheel") return paint(new T.CylinderGeometry(0.5, 0.5, 1, 12).rotateX(Math.PI / 2), "#ffffff");
  if (kind === "hood") return paint(new T.CylinderGeometry(0.5, 0.5, 1, 12, 1, false, 0, Math.PI).scale(2, 1, 1).rotateZ(Math.PI / 2), "#ffffff");
  if (kind === "box") return paint(new T.BoxGeometry(1, 1, 1), "#ffffff");
  if (kind !== "tent") return paint(new T.CylinderGeometry(kind === "stake" ? 0.12 : 0.5, 0.5, 1, 5), "#ffffff");
  const P = [[-0.5, 0, 0.5], [0.5, 0, 0.5], [0.5, 1, 0], [-0.5, 1, 0], [0.5, 0, -0.5], [-0.5, 0, -0.5]];
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute([0, 1, 2, 0, 2, 3, 4, 5, 3, 4, 3, 2, 1, 4, 2, 5, 0, 3].flatMap((i) => P[i]!), 3));
  return paint(g, "#ffffff");
}

// ---------- the marks, one picture for all sides
const MARKS = ["x", "slash", "dart", "stone", "tusk", "pack", "none", "x small", "slash small"] as const;
/** The marks that are drawn lighter where every block carries a whole one: the side's colour has to stay the strongest thing. */
const SMALL: Partial<Record<MarkSign, (typeof MARKS)[number]>> = { x: "x small", slash: "slash small" };
// "trodden" is no side: the pale ground under an army on the campaign map, drawn as low plates.
const COLOURS: Record<string, SideColours> = { ...SIDE_COLOURS, trodden: style.campaign.trodden };
const SIDES = Object.keys(COLOURS);
/** On trial (src/scene/troop-views.ts) the ground under an army is dark earth, without a rim. */
const colourOf = (side: string, trial: boolean): SideColours => (trial && side === "trodden" ? style.views.ground : COLOURS[side]!);
export const sideColour = (side: string, trial = false) => colourOf(side, trial).side;

/** `rimmed`: with a light rim round every top, for the campaign map, where a small green block has to show on green land. */
export function markSheet(rimmed: boolean, trial = false): T.CanvasTexture {
  const S = 256;
  const c = document.createElement("canvas");
  [c.width, c.height] = [S * MARKS.length, S * SIDES.length];
  const x = c.getContext("2d")!;
  const dot = (px: number, py: number, r: number) => (x.moveTo(px + r, py), x.arc(px, py, r, 0, 7));
  SIDES.forEach((sd, j) =>
    MARKS.forEach((mk, i) => {
      x.save();
      x.beginPath();
      x.rect(i * S, j * S, S, S);
      x.clip();
      x.translate(i * S, j * S);
      x.scale(S / 800, S / 800);
      const o = colourOf(sd, trial);
      x.fillStyle = o.top;
      x.fillRect(0, 0, 800, 800);
      for (let k = 0; k < 200; k++) {
        x.fillStyle = `rgba(${k & 1 ? "0,0,0" : "255,240,200"},${0.03 + 0.05 * H(k, 2)})`;
        x.save();
        x.translate(H(k, 3) * 800, H(k, 4) * 800);
        x.rotate(-0.7);
        x.fillRect(0, 0, 60 + H(k, 5) * 200, 3 + H(k, 6) * 7);
        x.restore();
      }
      // A second colour runs through the top in a broad stripe, for a people that shares its first colour with another; dark edges keep it apart.
      if (o.stripe) {
        x.fillStyle = o.side;
        x.fillRect(0, 250, 800, 300);
        x.fillStyle = o.stripe;
        x.fillRect(0, 285, 800, 230);
      }
      x.strokeStyle = x.fillStyle = o.mark;
      x.lineCap = mk === "x" || mk === "slash" ? "butt" : "round";
      x.lineJoin = "round";
      x.lineWidth = 78;
      x.beginPath();
      if (mk === "x") { x.moveTo(90, 90); x.lineTo(710, 710); x.moveTo(710, 90); x.lineTo(90, 710); }
      if (mk === "x small") { x.lineWidth = 66; x.moveTo(190, 190); x.lineTo(610, 610); x.moveTo(610, 190); x.lineTo(190, 610); }
      if (mk === "slash small") { x.lineWidth = 66; x.moveTo(190, 610); x.lineTo(610, 190); }
      if (mk === "slash") { x.moveTo(110, 690); x.lineTo(690, 110); }
      if (mk === "dart") { x.moveTo(140, 400); x.lineTo(650, 400); x.moveTo(480, 250); x.lineTo(660, 400); x.lineTo(480, 550); }
      if (mk === "tusk") { x.moveTo(330, 250); x.quadraticCurveTo(640, 230, 690, 350); x.moveTo(330, 550); x.quadraticCurveTo(640, 570, 690, 450); }
      if (mk === "pack") { x.moveTo(270, 60); x.lineTo(270, 740); x.moveTo(530, 60); x.lineTo(530, 740); }
      x.stroke();
      if (mk === "stone") { x.beginPath(); dot(400, 400, 170); x.fill(); }
      if (rimmed) {
        const rim = mk.endsWith("small") ? 14 : 34;
        x.lineWidth = rim;
        x.strokeRect(rim / 2, rim / 2, 800 - rim, 800 - rim);
      }
      x.restore();
    }),
  );
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  t.flipY = false;
  return t;
}
/** The empty top on that picture: its column and the number of columns. */
export const PLAIN = [MARKS.indexOf("none"), MARKS.length] as const;
/** Where a block's part of its mark lies on that picture: left, top, width, height. */
export const markAt = (side: string, mark: MarkSign, [u, v, su, sv]: readonly number[]) => [
  (MARKS.indexOf((su === 1 && SMALL[mark]) || mark) + u!) / MARKS.length, (SIDES.indexOf(side) + v!) / SIDES.length, su! / MARKS.length, sv! / SIDES.length,
];
