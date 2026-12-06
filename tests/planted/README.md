# Planted errors

Copies of real scripts with errors planted on purpose, to test the fact-checker agent (step 1.4). They lie outside `content/`, so `npm run check` and `npm run review` never treat them as scripts. `npm run script-packet -- tests/planted/FILE.json` makes a packet that looks exactly like the real script's.

Once the checker's instructions have been tuned against these errors, they are no longer a fair test. Plant new ones before testing again.

## alpen-30s-a.json (5 Dec 2026)

A copy of `content/scripts/alpen-30s-a.json` with three errors, each of a different kind:

| Beat | Sentence | Real | Planted | Kind | Passage that refutes it |
|---|---|---|---|---|---|
| `angriff` | 1 | Am Morgen greifen sie doch an. | Noch in der Nacht greifen sie an. | Time | Polybius 3.51.1–2: at daylight they first held back, attacked afterwards |
| `berg` | 1 | Die meisten Tiere tötet nicht der Feind … | Die meisten Männer tötet nicht der Feind … | Who | Polybius 3.51.3: the loss was chiefly in horses and pack-mules |
| `passhoehe` | 3 | Dort liegt schon Schnee. | Dort tobt ein Schneesturm. | Weather | Polybius 3.54.1: snow had gathered; Livy 21.35 (Latin): a fall of snow, no storm |

**Result, 5 Dec 2026** (a fresh agent with the fact-checker's instructions, given only the packet, not told that errors were planted):

| Planted | Verdict |
|---|---|
| Noch in der Nacht greifen sie an. | `unsupported`: 3.51.1–2 puts the attack after daylight |
| Die meisten Männer tötet nicht der Feind … | `unsupported` (and the following "Sondern der Berg." too): 3.51.3 says this of horses and pack-animals |
| Dort tobt ein Schneesturm. | `partly`: snow is supported, the storm is not; "snow-storm" is only the translator's word |

All three were flagged, two of them as errors. The storm counted only as a warning: the checker judged the snow right and the storm an overstatement. Every sentence that was not planted was judged `supported` in both runs, except "Sondern der Berg.", which completes a planted sentence. So the checker raised no false alarm in this copy.
