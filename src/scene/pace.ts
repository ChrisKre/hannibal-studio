/** Layout units a second: about one and a half counters (19 to 26 units wide), or a fortieth of the picture's width (pace-check.ts). */
export const PACE = {
  max: 32,
  /** An army drawn as men on the campaign map: a good one and a half times a man's height a second, a calm walk (#649). */
  army: 18,
};
/** The share of an army's march over which it gets into step, and out of it: between them it keeps one pace. */
export const STEP_IN = 0.02;
