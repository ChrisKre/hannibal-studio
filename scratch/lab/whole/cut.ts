/** The review cut of an episode with fewer pictures a second, so that a cloud machine draws it in minutes: node cut.ts ROOT FPS WxH EPISODE */
import { join, resolve } from "node:path";
const [root, fps, size, episode] = process.argv.slice(2);
if (!episode) throw new Error("Usage: node scratch/lab/whole/cut.ts ROOT FPS WxH EPISODE");
const { master } = await import(join(resolve(root!), "src/film/master.ts"));
process.exit(await master(resolve(root!), [episode, "--size", size!, "--workers", "4"], Number(fps)));
