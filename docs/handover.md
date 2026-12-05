# Handover

Rewritten at the end of every session. Last: 5 Dec 2026.

## Where things stand

Step 1.1 (texts) is done. Next is 1.2 (facts). See [plan.md](plan.md).

**Exists:**
- The harness: `npm run check | status | sign | library`, `npm test` (14 tests), Claude Code hooks, git pre-commit.
- Seven free documents in `library/free/`, 37 passages, each rebuilt from a pinned, hashed download recorded in its `meta.json`:
  - Polybius 3.50–56: `polybius-paton` (the one to cite), `polybius-shuckburgh` (a second English), `polybius-greek` (Büttner-Wobst, the arbiter).
  - Strabo 4.6: `strabo-jones`, `strabo-greek` (Meineke).
  - Livy 21.31–38: `livy-foster`, `livy-latin`.
- Every licence has been checked and written down: public domain in the US and the EU. The Perseus encodings are CC BY-SA 4.0 and need a credit.

**Does not exist:** any source entry, fact, script, scene, map or renderer.

**Git:** `main` on private GitHub (`ChrisKre/hannibal-studio`). The library work is not committed yet.

## What the texts already showed

- **"Along the Isère" (Paton 3.50.1) is not Polybius.** The Greek says παρὰ τὸν ποταμόν, "along the river"; Shuckburgh also has "along the river bank". An editor's emendation favours one family of routes. Cite the Greek here.
- **"Polybius never names the pass" is wrong as it stood.** Strabo 4.6.12 reports that Polybius names four passes, one "through the Taurini, which Hannibal crossed" (ἣν Ἀννίβας διῆλθεν, in Meineke's Greek too). Whether the clause is Polybius's or Strabo's needs a modern commentary. It is a disputed fact or an open question, never a plain one.
- **The date on the pass** is in Polybius only as "close on the setting of the Pleiads" (3.54.1). A calendar date needs either a calculation (proposed: compute it for 218 BC at the Alps' latitude) or a cited scholar.
- **Livy 21.38** records a disagreement about the pass (Poenine vs. Cremo) and Cincius Alimentus's figure, from Hannibal's own mouth, of 36,000 lost after the Rhône. Both are useful in step 2.
- **Section numbers differ between editions** (Paton 3.50.8/9 against one Greek 3.50.8; Foster 21.31 has 11 sections, the Latin 12). Facts cite Paton's and Foster's numbering.
- My step-0 report gave Jones's death as 1932. It was 1954, so his Strabo has been free in the EU only since 2025. Corrected in the report.

## Machine

Windows 11, NVIDIA RTX 3080, 24 logical cores, Node 22.20, ffmpeg 8.1.2, Python 3.14. No Rust. TypeScript runs directly in Node. Downloads are cached in `data/cache/downloads` (ignored by git).

## Known traps

- `content/checks/` is the owner's. The guards block edits and shell commands that touch it, even a command that only mentions the path.
- Do not trust `history/content/`: it was all written from memory.
- Never write code through escaped template strings in a shell heredoc: the backslashes get lost. Use the Write tool.
- Passage hashes ignore line endings (`.gitattributes` keeps LF as well).

## Open questions

- Which text-to-speech voice (step 2): engine, voice, and a licence that allows monetised videos

## Next

Step 1.2: source entries for Polybius 3.50–56, then the facts for the ambush-to-summit half minute, each `compared` against Paton with the Greek consulted, plus rivals from Livy and Strabo. After the facts are done once by hand, the `research` skill gets written.
