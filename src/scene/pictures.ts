/** Which moments of a sketch are drawn for the cards of a storyboard (src/scene/sketches.ts draws them). */
import { type Scene, type SceneFile, timeOf } from "./model.ts";

/** A sketch is a scene file and may say which moments it draws. */
export interface SketchFile extends SceneFile {
  /** Times as a scene writes them ("beat", "beat +4", "beat.end -1"), in place of one picture for each beat the camera names. */
  pictures?: string[];
}
export interface Picture {
  sketch: string;
  beat: string;
  t: number;
  /** The card's file without its ending: the beat, `BEAT-2` for its second picture. */
  name: string;
}

/** How far into its beat a card's picture is taken: what happens in it has happened by then, and nothing has left yet. */
export const INTO = 0.7;

/** The beat a time of a scene names; none for plain seconds. */
const beatOf = (when: string | number) => /^\s*([\w-]+?)(\.end)?\s*([+-]\s*[\d.]+)?\s*$/.exec(String(when))?.[1];

/** The moments a sketch draws, in its order: its `pictures`, or one for each beat named in `at` of its camera. */
export function picturesOf(id: string, s: Scene): Omit<Picture, "name">[] {
  const asked = (s.file as unknown as SketchFile).pictures;
  const known = (when: string | number) => s.beats.find((b) => b.id === beatOf(when));
  const ms = (t: number) => Math.round(t * 1000) / 1000;
  if (asked)
    return asked.map((when) => {
      const b = known(when);
      if (!b) throw new Error(`sketch ${id}: the picture "${when}" names no beat of the script`);
      const t = when.trim() === b.id ? b.start + INTO * (b.end - b.start) : timeOf(when, s.beats);
      if (t < b.start || t > b.end) throw new Error(`sketch ${id}: the picture "${when}" lies outside its beat`);
      return { sketch: id, beat: b.id, t: ms(t) };
    });
  const beats = new Set(s.file.camera.flatMap((k) => known(k.at) ?? []));
  return [...beats].map((b) => ({ sketch: id, beat: b.id, t: ms(b.start + INTO * (b.end - b.start)) }));
}
