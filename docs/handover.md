# Handover

Rewritten at the end of every session. Last: 5 Dec 2026.

## Where things stand

Step 0 is approved and its harness is built. Step 1 has not started. See [plan.md](plan.md).

**Exists:** the docs, the harness (`npm run check | status | sign`, `npm test`, Claude Code hooks, git pre-commit), the content formats ([content.md](content.md)), and the surviving old files in [history/](history/).

**Does not exist:** any text, fact, script, scene, map or renderer. `content/` and `library/` are empty.

**Git:** `main`, pushed to a private GitHub repository. Pre-commit hooks are active through `core.hooksPath = .githooks`.

## Lost from the old build

- `provenance.json`: the surviving file was a copy of `travel.rs` and was removed. Data origins must be recorded again from scratch.
- `handover.md`, `README.md` (credits and the publishing checklist), and every mock-up picture. Only their recipes survive in `history/mockups/`. `cannae.py` can redraw the ground and troops. `moods.py` cannot run without its input films.

## Machine

Windows 11, NVIDIA RTX 3080, 24 logical cores, Node 22.20, ffmpeg 8.1.2, Python 3.14. No Rust. TypeScript runs directly in Node (type stripping), so nothing needs installing yet.

## Known traps

- `content/checks/` is the owner's. The guard blocks edits and shell commands that touch it, and `sign` refuses to run without a terminal. A determined agent could still fake one, so before publishing those commits will be signed with the owner's key.
- Do not trust anything in `history/content/`: all of it is from memory. Known flaws are listed in [step-0-report.md](step-0-report.md#2-contradictions).
- The old docs say downloads are impossible. They are possible now.

## Open questions

- Which text-to-speech voice (step 2): engine, voice, and a licence that allows monetised videos

## Next

Step 1.1: download Paton's Polybius 3.50–56 (and Strabo 4.6.12 and Livy 21.38 as rivals), record each in `meta.json`, and confirm the licence of each translation before using it.
