import { writeFileSync } from "node:fs";
import { compile, type Encounter } from "../src/scene/encounter.ts";
import { LENGTH as L, type BattleUnit } from "../src/scene/battle.ts";
const at = JSON.parse(process.env.AT ?? "[-800,-9400]");
const U = (id: string, group: string, a: number, d: number, facing = 0, kind = "foot", blocks = 25, files = 5): BattleUnit => ({ id, group, blocks, files, at: [Math.round(a * L), Math.round(d * L)], facing, ...(kind !== "foot" ? { piece: `block.${kind}` } : {}) });
const say = "Test clip, invented: nothing here is a claim.";
const E: Encounter[] = [];
// A: who meets whom. Same second of contact, foot left, horse right.
const A = 0;
E.push({ id: "fuss", version: 3, from: A, until: A + 34, at, ahead: 0, assume: say, units: [U("f1", "gruen", -23, -3), U("f2", "gruen", -17, -3), U("g1", "gall", -23, 3, 180), U("g2", "gall", -17, 3, 180)], meet: [{ units: ["f1", "f2"], on: ["g1", "g2"], contact: A + 9 }], ends: [] });
E.push({ id: "reiter", version: 3, from: A, until: A + 34, at, ahead: 0, assume: say, units: [U("n1", "gruenr", 13, -13, 0, "horse", 12, 4), U("n2", "gruenr", 23, -13, 0, "horse", 12, 4), U("r1", "rotr", 13, 13, 180, "horse", 12, 4), U("r2", "rotr", 23, 13, 180, "horse", 12, 4)], meet: [{ units: ["n1", "n2"], on: ["r1", "r2"], contact: A + 9 }], ends: [{ units: ["r1", "r2"], at: A + 28, how: "flee", winner: "follow" }] });
// B: the same order three times, versions 1, 2, 3.
const B = 34;
[1, 2, 3].forEach((v, i) => { const x = (i - 1) * 27; E.push({ id: `v${v}`, version: Number((process.env.VS ?? "1,2,3").split(",")[i]), from: B, until: B + 36, at, ahead: 0, assume: say, units: [U("a1", "gruen", x - 6, -2.2), U("a2", "gruen", x, -2.2), U("a3", "gruen", x + 6, -2.2), U("b1", "gall", x - 6, 2.2, 180), U("b2", "gall", x, 2.2, 180), U("b3", "gall", x + 6, 2.2, 180)], meet: [{ units: ["a1", "a2", "a3"], on: ["b1", "b2", "b3"], contact: B + 7 }], ends: [{ units: ["b1", "b2", "b3"], at: B + 28, how: "flee" }] }); });
// C: from where. Foot holds the front of each; horse comes from the side, from behind, fresh foot from both sides.
const C = 70;
for (const [i, from] of (["left", "rear", "both"] as const).entries()) { const x = (i - 1) * 28; const f = `c${i}`;
  const units = [U(`${f}g`, "gruen", x, -2, 0, "foot", 35, 7), U(`${f}r`, "rot", x, 1, 180, "foot", 35, 7)];
  const meet: Encounter["meet"] = [{ units: [`${f}g`], on: [`${f}r`], contact: C + 5 }];
  if (from === "left") units.push(U(`${f}h`, "gruenr", x + 14, 13, 180, "horse", 12, 4)), meet.push({ units: [`${f}h`], on: [`${f}r`], from: "left", contact: C + 11 });
  if (from === "rear") units.push(U(`${f}h`, "gruenr", x + 3, 20, 180, "horse", 12, 4)), meet.push({ units: [`${f}h`], on: [`${f}r`], from: "rear", contact: C + 11 });
  if (from === "both") units.push(U(`${f}p`, "gruen", x - 11, 3.5, 90, "foot", 20, 4), U(`${f}q`, "gruen", x + 11, 3.5, -90, "foot", 20, 4)), meet.push({ units: [`${f}p`], on: [`${f}r`], from: "right", contact: C + 13 }, { units: [`${f}q`], on: [`${f}r`], from: "left", contact: C + 14 });
  E.push({ id: `seite-${from}`, version: 4 + i, from: C, until: C + 32, at, ahead: 0, assume: say, units, meet, ends: [{ units: [`${f}r`], at: C + 26, how: "flee" }] }); }
// D: more than two, one after the other.
const D = 102;
E.push({ id: "kette", version: 5, from: D, until: D + 50, at, ahead: 0, assume: say,
  units: [U("l1", "gruen", -12, -2.5), U("l2", "gruen", -4, -2.5), U("l3", "gruen", 4, -2.5), U("m1", "rot", -12, 3, 180, "foot", 30, 6), U("m2", "rot", -4, 3, 180, "foot", 30, 6), U("m3", "rot", 4, 3, 180, "foot", 30, 6), U("z", "gruenr", 25, -8, -30, "horse", 16, 4), U("res", "rot", -22, 12, 160, "foot", 25, 5)],
  meet: [{ units: ["l1", "l2", "l3"], on: ["m1", "m2", "m3"], contact: D + 8 }, { units: ["z"], on: ["m3"], from: "left", contact: D + 16 }, { units: ["res"], on: ["l1"], from: "left", contact: D + 25 }, { units: ["z"], on: ["m2"], from: "left", contact: D + 33 }],
  ends: [{ units: ["m3"], at: D + 25, how: "flee" }, { units: ["m2"], at: D + 41, how: "flee" }] });
// E: a structure is one of the things that meet.
const F = 152;
const p2 = (a: number, d: number): [number, number] => [Math.round(a * L), Math.round(d * L)];
E.push({ id: "wall", version: 6, from: F, until: F + 34, at: [-800, -9400], ahead: 0, assume: say,
  units: [U("dl", "gruen", -6.6, 5, 180, "foot", 18, 9), U("dr", "gruen", 6.6, 5, 180, "foot", 18, 9), U("dg", "gruen", 0, 4, 180, "foot", 12, 3), U("al", "rot", -6.3, -10, 0, "foot", 32, 8), U("ar", "rot", 6.3, -10, 0, "foot", 32, 8), U("ag", "rot", 0, -10.5, 0, "foot", 20, 4)],
  man: [{ units: ["dl", "dr", "dg"], at: [p2(-6.4, -0.5), p2(6.4, -0.5), p2(0, -0.2)], from: F + 0.5 }],
  meet: [{ units: ["al", "ar", "ag"], on: ["dl", "dr", "dg"], contact: F + 15 }], ends: [{ units: ["al", "ar", "ag"], at: F + 27, how: "flee" }] });
const G = (id: string, side: string, el = "counter.foot") => ({ id, element: el, side, for: "carthaginians", count: 1, basis: "invented", note: "x", keys: [] });
const all = E.map((e) => compile(e, "a"));
for (const [i, r] of all.entries()) { if (r.problems.length) console.log(E[i]!.id, r.problems); }
const key = (t: number, look: number[], w: number, seconds = 0) => ({ at: `a +${t}`, seconds, look, width_km: w });
const cy = at[1] + 60;
writeFileSync("content/scenes/proto.json", JSON.stringify({ format: 1, title: "Proto", script: "proto", stage: "rhone-crossing", status: "draft", timing: { words_per_minute: 130, pause: 0.6, tail: 1.5, how: "x" }, places: {}, near: [],
  camera: [key(0, [at[0], cy], 4), key(B, [at[0], cy], 4.2), key(C, [at[0], cy + 120], 4.2), key(D, [at[0], cy + 120], 4), key(F, [-800, -9420], 4)],
  flashes: [], falls: [], arrows: [], smoke: [], texts: [], realms: [], spotlights: [], moods: [], groups: [G("gruen", "carthage"), G("gruenr", "carthage", "counter.horse"), G("rot", "rome"), G("rotr", "rome", "counter.horse"), G("gall", "gauls")],
  time: [{ at: "a", light: "day", hour: "x", assume: "test" }], battles: all.map((r) => r.battle) }, null, 1));
writeFileSync("content/scripts/proto.json", JSON.stringify({ title: "Proto", language: "de", beats: [{ id: "a", text: Array(400).fill("Wort").join(" "), see: "x", without_fact: "label" }] }));
