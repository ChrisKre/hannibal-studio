/**
 * The file name of a still: three decimals, so that 7 and 7.0 are the same picture, and the rung where one was asked for.
 * `blocks` stays in the name so that no page takes an old picture in renders/ for one of today's.
 */
export const stillName = (scene: string, t: number, light?: string) => `${scene}-blocks-${light ? `${light}-` : ""}${t.toFixed(3).replace(".", "s")}.png`;
