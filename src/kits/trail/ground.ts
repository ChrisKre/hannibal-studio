/** The trail in the shader of the campaign map's ground: it colours the land `c` before towns, rivers and the sea are laid over it. */
import * as T from "three";
import style from "../../../data/block-style.json" with { type: "json" };

/** The map makes its ground this much lighter at the very end. */
const LIFT = 1.6;
const { r, g, b } = new T.Color(style.campaign.trail.colour).multiplyScalar(1 / LIFT);
const f = (v: number) => v.toFixed(4);
export const TRAIL_GLSL = `if(tro>.5){vec2 tk=(wp.xz-trb.xy)/trb.zw;if(tk.x>0.&&tk.x<1.&&tk.y>0.&&tk.y<1.)c=mix(c,vec3(${f(r)},${f(g)},${f(b)}),${f(style.campaign.trail.strength)}*texture2D(tr,tk).r);}`;
