/**
 * Handles on the units of a fight, over the picture (#456): pull the unit to move it, the round handle behind it to turn
 * it, the two at its front to make it wider, the yellow arrow before it to give it a way; a way's places can be pulled,
 * added and taken out. A way that ends on a foe becomes a meeting (#539). While a pull lasts, the blocks are drawn as they will form up. One pull is one step to undo.
 */
import type { Side } from "../scene/battle.ts";
import type { Bends } from "../scene/lead.ts";
import { type Foe, foeAt, foesOf, latest, pairsOf, reaches, sideFrom, struck } from "../scene/foe-hand.ts";
import type { Pair, Scene } from "../scene/model.ts";
import { battleDeeds } from "../scene/deeds.ts";
import { ahead, beside, blocksOf, type March, marchesOf, pieceOfUnit, type Pose, secondsFor, sizeOf, type Standing, standing } from "../scene/unit-hand.ts";
import type { Op } from "../studio/ops.ts";
import { marchOps, meetOps, moveOps, turnOps, unitField, wayOps } from "../studio/unit-ops.ts";
import { type GripHooks, headingOf, mountGrips, towards } from "./editor-grips.ts";

export interface UnitHooks extends GripHooks {
  name: string;
  scene(): Scene;
  time(): number;
  /** Targets of the units chosen, the one the panel shows first. */
  picked(): string[];
  /** Handles are out: nothing plays, nothing is compared. */
  idle(): boolean;
  act(ops: Op[], note: string): Promise<unknown>;
  clock(s: number): string;
  nameOf(target: string): string;
  /** Asks for a reason in one line; null when the owner cancels. */
  why(question: string): Promise<string | null>;
}
/** From which side somebody comes at a unit, seen from that unit. */
export const FROM: Record<Side | "front", string> = { front: "von vorn", left: "von links", right: "von rechts", rear: "von hinten" };
export const UNIT = /^battles\/(\d+)\/units\/([\w-]+)$/;
export const unitAt = (target: string) => {
  const m = UNIT.exec(target);
  return m ? { battle: Number(m[1]), id: m[2]! } : null;
};
/** What can be taken hold of: the chosen units where they stand, the way they go or will go, and whether they can be sent on one now. */
type Look = { poses: { id: string; on: Standing }[]; way: March | null; canGo: boolean };

export function mountUnits(wrap: HTMLElement, hooks: UnitHooks) {
  /** What a pull shows, on the stage; it stays until the scene has been worked out anew. */
  let preview: { ghosts: Pose[]; way?: Pair[]; foes?: Pose[] } | null = null;
  const { pull: follow, wet, grip, line, polygons, wipe, pulling } = mountGrips(wrap, "units", hooks, () => paint());
  const pull = (e: PointerEvent, on: (to: Pair) => string, drop: (to: Pair) => Promise<void>) => follow(e, on, drop, () => (preview = null));

  const deedNow = (id: string) => {
    const t = hooks.time();
    return battleDeeds(hooks.scene(), unitAt(hooks.picked()[0]!)!.battle).get(id)?.find((d) => t >= d.from && t < d.to)?.do ?? "";
  };
  let known: { key: string; scene: Scene; look: Look } | null = null;
  const look = (): Look => {
    const scene = hooks.scene();
    const units = hooks.picked().map(unitAt).filter((x) => x !== null);
    const t = hooks.time();
    const key = JSON.stringify([units, t]);
    if (known?.key === key && known.scene === scene) return known.look;
    const battle = units[0]?.battle ?? 0;
    const poses = units.filter((u) => u.battle === battle).flatMap(({ id }) => {
      const on = standing(scene, battle, id, t);
      return on ? [{ id, on }] : [];
    });
    let way: March | null = null;
    if (units.length) {
      const all = marchesOf(scene, battle, units[0]!.id);
      const now = all.findLast((m) => m.from <= t + 0.05);
      const anchor = poses[0]?.on.anchor;
      way = now && (t <= now.to || (anchor?.kind === "march" && anchor.step === now.step)) ? now : (all.find((m) => m.from > t) ?? null);
    }
    // On a way of its own, in a fight or on the run it takes no new way; who stands or is just landing does.
    const free = poses.length > 0 && poses.every(({ id }) => ["stand", "land"].includes(battleDeeds(scene, battle).get(id)?.find((d) => t >= d.from && t < d.to)?.do ?? ""));
    known = { key, scene, look: { poses, way, canGo: free } };
    return known.look;
  };
  /** A line as wide as the ones who go it, every 20 metres. */
  const alongWay = (points: Pair[], half: number): Pair[] =>
    points.slice(1).flatMap((q, i) => {
      const p = points[i]!;
      const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const r = beside(headingOf(p, q));
      const n = Math.max(1, Math.ceil(d / 20));
      return Array.from({ length: n }, (_, k) => (k + 1) / n).flatMap((u) => [-half, 0, half].map((s): Pair => [p[0] + (q[0] - p[0]) * u + r[0] * s, p[1] + (q[1] - p[1]) * u + r[1] * s]));
    });

  const middle = (poses: Look["poses"]): Pair => [poses.reduce((a, p) => a + p.on.at[0], 0) / poses.length, poses.reduce((a, p) => a + p.on.at[1], 0) / poses.length];
  /** The units as they will stand at the end of a way. */
  const arrived = (poses: Look["poses"], points: Pair[], bends?: Bends): Pose[] => {
    if (!poses.length) return [];
    const c = middle(poses);
    const [a, z] = [points.at(-2)!, points.at(-1)!];
    const h0 = poses[0]!.on.h;
    const h = bends === "front" ? h0 : headingOf(a, z);
    const [f0, r0, f, r] = [ahead(h0), beside(h0), ahead(h), beside(h)];
    return poses.map(({ on }) => {
      const d: Pair = [on.at[0] - c[0], on.at[1] - c[1]];
      const [u, v] = [d[0] * f0[0] + d[1] * f0[1], d[0] * r0[0] + d[1] * r0[1]];
      return { ...on, at: [z[0] + f[0] * u + r[0] * v, z[1] + f[1] * u + r[1] * v], h: on.h - h0 + h };
    });
  };
  const halfOf = (poses: Look["poses"]) => {
    if (!poses.length) return 0;
    const [c, r] = [middle(poses), beside(poses[0]!.on.h)];
    return Math.max(...poses.map(({ on }) => Math.abs((on.at[0] - c[0]) * r[0] + (on.at[1] - c[1]) * r[1]) + sizeOf(on).wide / 2));
  };
  const lengthOf = (points: Pair[]) => points.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - points[i]![0], p[1] - points[i]![1]), 0);
  const label = (n: number, one: string) => (n > 1 ? `${n} Einheiten` : one);

  /** Begins to pull the chosen units to another place; false when the hand cannot move them now. */
  /** Once the fight moves them, a pull would only change where they stood before it. */
  const fighting = () => look().poses.some(({ id }) => ["fight", "push", "give", "flee"].includes(deedNow(id)));
  const grab = (e: PointerEvent): boolean => {
    const { poses } = look();
    const [first] = poses;
    if (!first || poses.some((p) => !p.on.anchor) || fighting()) return false;
    const battle = unitAt(hooks.picked()[0]!)!.battle;
    const r = wrap.getBoundingClientRect();
    const start = hooks.ground([e.clientX - r.left, e.clientY - r.top]);
    const moved = (to: Pair) => poses.map(({ on }): Pose => ({ ...on, at: [on.at[0] + to[0] - start[0], on.at[1] + to[1] - start[1]] }));
    pull(e, (to) => {
      preview = { ghosts: moved(to) };
      return `${Math.round(Math.hypot(to[0] - start[0], to[1] - start[1]))} m nach ${towards(headingOf(start, to))}`;
    }, async (to) => {
      if (await wet(moved(to).flatMap((p) => blocksOf(p).map((b) => b[0]!)), "Dort steht die Einheit im Wasser. Ohne Boote geht das nicht, deshalb ist nichts geändert.")) return;
      // Who marched there together moves together, once.
      const ops = poses.flatMap(({ id, on }) => moveOps(hooks.name, battle, id, on, [to[0] - start[0], to[1] - start[1]]));
      const once = [...new Map(ops.map((o) => [JSON.stringify(o), o])).values()];
      await hooks.act(once, `${label(poses.length, "Einheit")} verschoben`);
    });
    return true;
  };

  /**
   * What it means that a way ends here: a meeting, when a foe is under the hand. `way` are its places without the one under
   * the hand; the first stretches are marched since `from`, the last one is the attack.
   */
  const meeting = (battle: number, mine: Look["poses"], foes: Foe[], way: Pair[], from: number, to: Pair) => {
    const foe = mine.length ? foeAt(foes, to) : null;
    if (!foe) return null;
    const last = way.at(-1)!;
    const side = sideFrom(foe.on, last);
    const pairs = pairsOf(mine, foe, foes, side);
    const m = { ...pairs, ...(side ? { from: side } : {}) };
    const ghosts = struck(mine, m, foes);
    const piece = mine[0]!.on.piece;
    // Straight from where they stand everybody has a way of his own; after a march they come from its last place.
    const legs = ghosts.map((g, i) => reaches([way.length > 1 ? last : mine.find((u) => u.id === m.units[i])!.on.at, g.at], piece, foe.on.piece));
    const contact = from + (way.length > 1 ? secondsFor(way, piece) - 1 : 0) + Math.max(...legs);
    const end = latest(hooks.scene(), battle, [...m.units, ...m.on]);
    const name = m.on.length > 1 ? `${m.on.length} Einheiten` : hooks.nameOf(`battles/${battle}/units/${foe.id}`);
    return { m, contact, end, ghosts, foes: foes.filter((q) => m.on.includes(q.id)).map((q) => q.on), way: [...way, middle(ghosts.map((on) => ({ id: "", on: on as Standing })))], words: `greift an: ${name}, ${FROM[side ?? "front"]} · Berührung etwa ${hooks.clock(contact)}`, name };
  };
  type Meeting = NonNullable<ReturnType<typeof meeting>>;
  /** Writes the meeting, after its reason. `step` is the march that led there. */
  const strike = async (battle: number, q: Meeting, half: number, step: number | null) => {
    if (q.contact > q.end - 1) return hooks.say(`Sie kämen erst um ${hooks.clock(q.contact)} an, und um ${hooks.clock(q.end)} ist das Gefecht für einen von ihnen zu Ende. Schick sie früher los, oder lass den Gegner länger stehen. Es ist nichts geändert.`);
    if (await wet(alongWay(q.way, half), "Der Weg führt durchs Wasser. Ohne Boote geht das nicht, deshalb ist nichts geändert.")) return;
    const old = hooks.scene().file.battles[battle]!.version === undefined;
    const why = await hooks.why(`${label(q.m.units.length, "Die Einheit")} ${q.m.units.length > 1 ? "greifen" : "greift"} ${FROM[q.m.from ?? "front"]} an: ${q.name}, Berührung um ${hooks.clock(q.contact)}. Das ist ein Ereignis. Sag in einem Satz, warum es so ist, oder nenne den Fakt.${old ? " Dieses Gefecht ist von der alten Art. Es bekommt damit Fassung 1, und alle seine Einheiten bewegen sich etwas anders." : ""}`);
    if (why === null) return;
    await hooks.act(meetOps(hooks.scene(), hooks.name, battle, q.m, q.contact, why, step === null ? undefined : { step, points: q.way.slice(1, -1) }), `Angriff ${FROM[q.m.from ?? "front"]} auf ${q.name}`);
  };

  /** Pulls one place of a way; `add` puts a new one before it. */
  const pullPoint = (e: PointerEvent, w: March, i: number, add: boolean, poses: Look["poses"], battle: number) => {
    const bends = (hooks.scene().file.battles[battle]!.steps[w.step] as { bends?: Bends }).bends;
    const way = (to: Pair): Pair[] => [...w.points.slice(0, i), to, ...w.points.slice(add ? i : i + 1)];
    const piece = pieceOfUnit(hooks.scene(), hooks.scene().file.battles[battle]!, w.units[0]!);
    // Pulled onto a foe, the end of the way is the beginning of a fight, for all who march there.
    const ends = !add && i === w.points.length - 1;
    const all = ends ? w.units.flatMap((id) => {
      const on = standing(hooks.scene(), battle, id, Math.max(w.from, hooks.time()));
      return on ? [{ id, on }] : [];
    }) : [];
    const foes = ends ? foesOf(hooks.scene(), battle, w.units, hooks.time()) : [];
    const meets = (to: Pair) => (ends && all.length === w.units.length ? meeting(battle, all, foes, w.points.slice(0, -1), w.from, to) : null);
    pull(e, (to) => {
      const q = meets(to);
      if (q) {
        preview = q;
        return q.words;
      }
      preview = { ghosts: arrived(poses, way(to), bends), way: way(to) };
      return `${Math.round(lengthOf(way(to)))} m · kommt etwa ${hooks.clock(w.from + secondsFor(way(to), piece))} an`;
    }, async (to) => {
      const q = meets(to);
      if (q) return strike(battle, q, halfOf(all), w.step);
      if (await wet(alongWay(way(to), halfOf(poses)), "Der Weg führt durchs Wasser. Ohne Boote geht das nicht, deshalb ist nichts geändert.")) return;
      await hooks.act(wayOps(hooks.scene(), hooks.name, battle, w.step, way(to).slice(1)), "Weg geändert");
    });
  };

  const paint = () => {
    if (preview) {
      wipe(pulling());
      if (preview.way) line(preview.way);
      polygons(preview.ghosts.flatMap(blocksOf));
      polygons((preview.foes ?? []).flatMap(blocksOf), "ghost foe");
      return;
    }
    wipe();
    if (!hooks.idle() || !hooks.picked().length) return;
    const { poses, way, canGo } = look();
    const battle = unitAt(hooks.picked()[0]!)?.battle;
    if (battle === undefined) return;
    const scene = hooks.scene();
    const [t, first] = [hooks.time(), poses[0]];
    const mine = way ? poses.filter((p) => way.units.includes(p.id)) : [];
    if (way) {
      line(way.points, way.from > t + 0.05 ? "later" : "");
      way.points.forEach((p, i) => {
        if (!i) return;
        const last = i === way.points.length - 1;
        const b = grip(last ? "end" : "", String(i), last ? `Ziel des Weges, an um ${hooks.clock(way.to)}. Ziehen verschiebt es` : "Ziehen verschiebt den Punkt, Doppelklick nimmt ihn weg", p, (e) => pullPoint(e, way, i, false, mine, battle));
        if (way.points.length > 2) b.addEventListener("dblclick", () => void hooks.act(wayOps(scene, hooks.name, battle, way.step, way.points.filter((_, k) => k > 0 && k !== i)), "Punkt aus dem Weg genommen"));
        const q = way.points[i - 1]!;
        const [a, z] = [hooks.px(q), hooks.px(p)];
        if (Math.hypot(a[0] - z[0], a[1] - z[1]) > 60) grip("more", "", "Ziehen macht hier einen Bogen", [(q[0] + p[0]) / 2, (q[1] + p[1]) / 2], (e) => pullPoint(e, way, i, true, mine, battle));
      });
    }
    if (!first) return;
    if (poses.length === 1 && first.on.anchor && canGo) {
      const { id, on } = first;
      const { wide, deep, L } = sizeOf(on);
      const [f, r] = [ahead(on.h), beside(on.h)];
      const back = deep + 2.2 * L;
      const behind: Pair = [on.at[0] - f[0] * back, on.at[1] - f[1] * back];
      line([[on.at[0] - f[0] * deep, on.at[1] - f[1] * deep], behind], "stem");
      // Behind the unit: so that the arrow has the room before it.
      grip("turn", "↻", "Ziehen dreht die Einheit", behind, (e) => {
        const turned = (to: Pair) => headingOf(to, on.at);
        pull(e, (to) => {
          preview = { ghosts: [{ ...on, h: turned(to) }] };
          return `schaut nach ${towards(turned(to))}`;
        }, async (to) => void (await hooks.act(turnOps(scene, hooks.name, battle, id, on, turned(to) - on.h), "Einheit gedreht")));
      });
      const gap = wide / on.files;
      for (const side of [-1, 1]) {
        const files = (to: Pair) => Math.max(1, Math.min(on.blocks, Math.round((2 * Math.abs((to[0] - on.at[0]) * r[0] + (to[1] - on.at[1]) * r[1]) - 1.2 * L) / gap)));
        const at = side * (wide / 2 + 0.6 * L);
        grip("wide", "↔", "Ziehen macht die Front breiter oder schmaler, für das ganze Gefecht", [on.at[0] + r[0] * at - f[0] * 0.5 * L, on.at[1] + r[1] * at - f[1] * 0.5 * L], (e) =>
          pull(e, (to) => {
            preview = { ghosts: [{ ...on, files: files(to) }] };
            return `${files(to)} nebeneinander, ${Math.ceil(on.blocks / files(to))} hintereinander`;
          }, async (to) => void (files(to) !== on.files && (await hooks.act(unitField(hooks.name, battle, id, "files", files(to)), "Front geändert")))));
      }
    }
    // A way already begins here: its own places are pulled.
    if (canGo && !(way && Math.abs(way.from - t) < 0.3)) {
      const c = middle(poses);
      const f = ahead(first.on.h);
      const L = sizeOf(first.on).L;
      const tip: Pair = [c[0] + f[0] * 2.6 * L, c[1] + f[1] * 2.6 * L];
      const piece = first.on.piece;
      grip("go", "➤", `Ziehen gibt ${poses.length > 1 ? "den Einheiten" : "der Einheit"} einen Weg, ab ${hooks.clock(t)}. Auf einem Gegner wird ein Angriff daraus`, tip, (e) => {
        const foes = foesOf(scene, battle, poses.map((p) => p.id), t);
        const meets = (to: Pair) => meeting(battle, poses, foes, [c], t, to);
        pull(e, (to) => {
          const q = meets(to);
          if (q) {
            preview = q;
            return q.words;
          }
          preview = { ghosts: arrived(poses, [c, to]), way: [c, to] };
          return `${Math.round(lengthOf([c, to]))} m · kommt etwa ${hooks.clock(t + secondsFor([c, to], piece))} an`;
        }, async (to) => {
          const q = meets(to);
          if (q) return strike(battle, q, halfOf(poses), null);
          if (await wet(alongWay([c, to], halfOf(poses)), "Der Weg führt durchs Wasser. Ohne Boote geht das nicht, deshalb ist nichts geändert.")) return;
          await hooks.act(marchOps(scene, hooks.name, battle, poses.map((p) => p.id), t, [to]), `${label(poses.length, "Einheit")} auf den Weg geschickt`);
        });
      }).style.rotate = `${(first.on.h * 180) / Math.PI}deg`;
    }
  };
  return {
    /** Puts everything where it is now; called with every picture. */
    draw: () => {
      if (!pulling()) paint();
    },
    grab,
    /** Can the chosen units be moved where they stand now? */
    free: () => {
      const { poses } = look();
      return poses.length > 0 && poses.every((p) => p.on.anchor) && !fighting();
    },
    pulling,
  };
}
