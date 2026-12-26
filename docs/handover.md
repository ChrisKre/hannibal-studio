# Handover

Rewritten 25 and 26 Dec 2026 at the owner's request (Workshop 5, [quality-and-consistency](design/quality-and-consistency.md)). The version of 6 Dec is in git history. What is built and what comes next: [plan.md](plan.md). How an episode is made: [workflow.md](workflow.md). Today's counts: `npm run status`.

## Where things stand

- **The look is changing.** On 26 Dec the owner decided the [block style](design/square-formations.md): dark 3D ground seen from high above, troops as units of blocks. It is **decided, not built**: every still, film, element picture and storyboard still shows the painted look, and the commands draw it. A trial scene exists ([block-renderer-trial](design/block-renderer-trial.md)); it has not been timed on the owner's PC. Do not write the new look into docs as built, and do not polish the old one.
- **In production:** episode 4, "Über Rhône und Alpen", its Rhône half as the pilot. The Story of the whole episode has the owner's yes (beat sheet version 2, 26 Dec). The new script `rhone-uebergang-b` is fact-checked; the owner: "ok, not perfect yet". Episode 4 still names the old script `rhone-uebergang`, because scenes, storyboard, voice and music hang on its beat ids. Script and scenes are refined in one pass in [#375](https://github.com/ChrisKre/hannibal-studio/issues/375), when he says so.
- **Not yet given:** the yes to the Storyboard (version 10, drawn in the old look), to a Film, to a Release. No fact is signed and no element or sound is released, which only a release needs.
- **The studio app** is built: editor, agent tools, takes, Episode pages. The owner finds the editor slow, hard to understand and buggy, and the map too flat. Five workshops looked into it (25 Dec); their questions are collected in [#441](https://github.com/ChrisKre/hannibal-studio/issues/441). The block style answers some of them.
- **Step 1** (the half minute) is built up to the film and was never closed: the silent test [#17](https://github.com/ChrisKre/hannibal-studio/issues/17) is missing.
- **Routines:** Showrunner and Dramaturg run on Saturdays; both first runs, on 26 Dec, brought a pull request. Read, Verify, Propose and Product owner are off since 20 Dec; the owner says when they start again.

## Known traps

- **Without the owner's library the numbers mislead.** `npm run status` then reports 97 facts as "not yet verified" and the Rhône reviews as "lapsed"; with it, 459 of 460 are verified and both reviews are current ([#377](https://github.com/ChrisKre/hannibal-studio/issues/377)). Cloud sessions: `HANNIBAL_LIBRARY=/mnt/project-files/library`.
- **The repository is public.** Never put words of the owner's books, private links or personal details into it, its issues or its pull requests.
- `main` is not protected. The shell guard reads the command's text and misses a plain `git push` ([#379](https://github.com/ChrisKre/hannibal-studio/issues/379)).
- A fresh clone has no pre-commit check until `git config core.hooksPath .githooks` is set. `npm ci` comes before `npm test`: without it the library tests fail.
- The guard refuses shell commands that merely mention the folders of the owner's signatures, the verdicts, the reviews or the releases. Use the editing tools for docs that name them.
- `npm run -s` when writing a packet to a file.
- Stages are not in git (`data/cache/`), so ground is not checked on GitHub or in a fresh cloud session. `npm run map -- fetch` needs OpenStreetMap and Copernicus hosts that a cloud session may not reach; the tiles are also on the public bucket `copernicus-dem-30m`.
- Chrome tests are skipped, not failed, where Chrome is missing: read the count of skipped tests. Some cloud sessions need `CHROME` to name a wrapper that adds `--no-sandbox`.
- Merge `main` locally, not with GitHub's button: `docs/decisions.md` needs git's `union` driver ([lanes](lanes.md#shared-files)).
- Node's type stripping refuses constructor parameter properties (`constructor(private x)`): write fields out.
- Do not trust `docs/history/content/`: written from memory.

## Machine

The owner's PC: Windows 11, Ryzen 9 5900X (12 cores), 32 GB, RTX 3080 (off for rendering; whether the block style's renderer may use it is open), Node 22.20, Chrome 158, ffmpeg 8.1.2. The film has not been rendered there yet; in the cloud a 20-minute episode in 4K takes about 15 hours with 3 workers ([content](content.md#films-npm-run-film-15-332)).

## Open questions

- How step 1 is closed: the silent test on the half minute or on the Rhône half (recommended: the Rhône half).
- Whether the repository stays public, and `main` is protected on GitHub ([#378](https://github.com/ChrisKre/hannibal-studio/issues/378)).
- When the four paused routines start again, and which lanes work after the workshops.
- Whether one 3D renderer serves editor and film, after the trial's numbers from the owner's PC ([#438](https://github.com/ChrisKre/hannibal-studio/issues/438), [#439](https://github.com/ChrisKre/hannibal-studio/issues/439)).
- When script and scenes of the Rhône half are refined ([#375](https://github.com/ChrisKre/hannibal-studio/issues/375)).
- The rest, in order: [questions for the owner](design/quality-and-consistency.md#questions-for-the-owner).

## Next

1. The owner runs the trial page on the PC, and answers the workshops' questions ([#441](https://github.com/ChrisKre/hannibal-studio/issues/441)).
2. The renderer for the block style, if the numbers hold; then block units in the element catalogue.
3. The Rhône half: research [#361](https://github.com/ChrisKre/hannibal-studio/issues/361), [#285](https://github.com/ChrisKre/hannibal-studio/issues/285) and [#449](https://github.com/ChrisKre/hannibal-studio/issues/449), then the refinement [#375](https://github.com/ChrisKre/hannibal-studio/issues/375) (proposed: the script now, the scenes once the block style can be drawn; [question 7](design/quality-and-consistency.md#questions-for-the-owner)), then the first finished film [#336](https://github.com/ChrisKre/hannibal-studio/issues/336).
4. The Alps half: its story is approved; the script waits for gate G7 ([#30](https://github.com/ChrisKre/hannibal-studio/issues/30)) and the research [#450](https://github.com/ChrisKre/hannibal-studio/issues/450) and [#452](https://github.com/ChrisKre/hannibal-studio/issues/452).
