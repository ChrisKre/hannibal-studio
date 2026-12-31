/**
 * Lab, "a whole episode from its pieces": puts pages of the book into the two Rhône scenes, IN A COPY OF THE REPOSITORY.
 * Never run it in a working tree you want to keep: it changes content/scenes. It is a trial of the pieces together,
 * not a proposal for these beats. node scratch/lab/whole/pages.ts ROOT
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Leaf } from "../../../src/kits/book/index.ts";

const root = process.argv[2];
if (!root) throw new Error("Usage: node scratch/lab/whole/pages.ts ROOT_OF_A_COPY");

type Put = { leaves: Leaf[]; without: { signs?: string[]; texts?: string[] } };
const PUT: Record<string, Put> = {
  "rhone-feldzug": {
    leaves: [
      { id: "scipio-kommt", page: "person", from: "marsch-scipio", to: "marsch-scipio +6.5", who: ["publius-scipio"], words: "Publius Cornelius Scipio", note: "Roms Konsul", of: "rome", facts: ["scipio-consul"] },
      { id: "polybios-sagt", page: "source", from: "entscheidung-gesandte +10.5", to: "entscheidung-gesandte +17.5", words: "Häuptlinge vom Po sprechen zum Heer", source: "Polybios", facts: ["celts-speak-to-the-army"] },
      { id: "die-wahl", page: "question", from: "entscheidung-wahl +0.5", to: "entscheidung-wahl +7.5", words: "Kämpfen oder weiterziehen?" },
      { id: "das-heer", page: "numbers", from: "zu-spaet-alpen +5.5", to: "zu-spaet-alpen +14.5", words: "Hannibals Fußvolk", note: "Mann", source: "Polybios", lines: [
        { words: "am Ebro", number: 90000, facts: ["army-at-the-ebro"] },
        { words: "über die Pyrenäen", number: 50000, facts: ["army-over-the-pyrenees"] },
        { words: "an der Rhône", number: 38000, facts: ["army-at-the-rhone"] },
      ] },
    ],
    without: { signs: ["scipio"], texts: ["38.000 zu Fuß · 8.000 Reiter"] },
  },
  "rhone-am-fluss": {
    leaves: [
      { id: "hannos-weg", page: "plan", from: "falle-hanno +11", to: "falle-hanno +21", words: "In den Rücken", note: "Hannos Auftrag", way: [[-7284, -12300], [-7150, -11850], [-5300, -11850], [-4850, -12500], [-5400, -13250]], of: "carthage", facts: ["livy-hanno-orders"], assume: "The line is drawn for the picture: the real way goes a day's march upstream, far outside this view." },
      { id: "ufer-frei", page: "outcome", from: "uebergang-flucht +4.5", to: "uebergang-flucht.end", words: "Das Ufer ist frei", of: "gauls", facts: ["gauls-caught-from-behind"] },
    ],
    without: {},
  },
};
for (const [id, put] of Object.entries(PUT)) {
  const file = join(root, "content", "scenes", `${id}.json`), s = JSON.parse(readFileSync(file, "utf8"));
  s.signs = (s.signs ?? []).filter((x: { id: string }) => !put.without.signs?.includes(x.id));
  s.texts = s.texts.filter((x: { text: string }) => !put.without.texts?.includes(x.text));
  s.leaves = put.leaves;
  writeFileSync(file, JSON.stringify(s, null, 2) + "\n");
}
