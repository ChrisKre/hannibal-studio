/** What a scene needs to hang its movements on the spoken text (voice.ts writes the times). */
import { mix, seg } from "./kit.ts";
declare const DATA: any;
type Said = { beat: string; n: number; text: string; at: number; end: number };

export const said = (beat: string, n = 1): Said => DATA.voice.sentences.find((s: Said) => s.beat === beat && s.n === n);
export const on = (beat: string, n = 1) => said(beat, n).at, off = (beat: string, n = 1) => said(beat, n).end;
/** When a word is spoken: its place among the letters of its sentence. */
export const spoken = (beat: string, n: number, w: string) => { const s = said(beat, n), i = s.text.indexOf(w); if (i < 0) throw new Error(`${w} is not in ${beat} ${n}`); return mix(s.at, s.end, i / s.text.length); };
/** Up between a and a+up, down between b and b+down. */
export const span = (t: number, a: number, b: number, up = 0.5, down = 0.5) => seg(t, a, a + up) * (1 - seg(t, b, b + down));
