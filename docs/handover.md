# Handover

Rewritten 25 Dec 2026 at the owner's request (Workshop 5, [quality-and-consistency](design/quality-and-consistency.md)). The version of 6 Dec is in git history. What is built and what comes next: [plan.md](plan.md). How an episode is made: [workflow.md](workflow.md). Today's counts: `npm run status`.

## Where things stand

- **In production:** episode 4, "Über Rhône und Alpen", its Rhône half as the pilot. The Story has the owner's yes (17 Dec). The new script `rhone-uebergang-b` is fact-checked; the owner: "ok, not perfect yet". Episode 4 still names the old script `rhone-uebergang`, because scenes, storyboard, voice and music hang on its beat ids. Script and scenes are refined in one pass in [#375](https://github.com/ChrisKre/hannibal-studio/issues/375), when he says so.
- **Not yet given:** the yes to the Storyboard (version 10), to a Film, to a Release. No fact is signed and no element or sound is released, which only a release needs.
- **The studio app** is built: editor, agent tools, takes, Episode pages. The owner finds the editor slow, hard to understand and buggy, and the map too flat. Five workshops look into it (25 Dec): editor speed, editor use, elements, map depth, consistency. They write design pages and stories, no features. Nothing in them is decided until the owner answers.
- **Step 1** (the half minute) is built up to the film and was never closed: the silent test [#17](https://github.com/ChrisKre/hannibal-studio/issues/17) is missing.
- **Routines:** Showrunner and Dramaturg run on Saturdays, first on 26 Dec. Read, Verify, Propose and Product owner are off since 20 Dec; the owner says when they start again.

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

The owner's PC: Windows 11, Ryzen 9 5900X (12 cores), 32 GB, RTX 3080 (off for rendering), Node 22.20, Chrome 158, ffmpeg 8.1.2. The film has not been rendered there yet; in the cloud a 20-minute episode in 4K takes about 15 hours with 3 workers ([content](content.md#films-npm-run-film-15-332)).

## Open questions

- How step 1 is closed: the silent test on the half minute or on the Rhône half (recommended: the Rhône half).
- Whether the repository stays public, and `main` is protected on GitHub ([#378](https://github.com/ChrisKre/hannibal-studio/issues/378)).
- When the four paused routines start again, and which lanes work after the workshops.
- When script and scenes of the Rhône half are refined ([#375](https://github.com/ChrisKre/hannibal-studio/issues/375)).
- The rest, in order: [questions for the owner](design/quality-and-consistency.md#questions-for-the-owner).

## Next

1. The owner reads the workshops' questions, collected in one tracking issue.
2. The Rhône half: research [#361](https://github.com/ChrisKre/hannibal-studio/issues/361) and [#285](https://github.com/ChrisKre/hannibal-studio/issues/285), then the refinement [#375](https://github.com/ChrisKre/hannibal-studio/issues/375), then the first finished film [#336](https://github.com/ChrisKre/hannibal-studio/issues/336).
3. The Alps half's beat sheet [#360](https://github.com/ChrisKre/hannibal-studio/issues/360): the Dramaturg's run may bring it on 26 Dec, although the issue wanted the Rhône rewrite heard first.
