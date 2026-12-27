# Handover

Rewritten 25 and 26 Dec 2026 at the owner's request (Workshop 5, [quality-and-consistency](https://github.com/ChrisKre/hannibal-studio/blob/5ec5c2d/docs/design/quality-and-consistency.md)). The version of 6 Dec is in git history. What is built and what comes next: [plan.md](plan.md). How an episode is made: [workflow.md](workflow.md). Today's counts: `npm run status`.

## Where things stand

- **The look is the [block style](style.md)**, decided 26 Dec and built for the four Rhône scenes: editor, stills, films and element pictures draw it, and the painted look is deleted ([renderer](features/renderer/README.md)). Its finish, "ink plus depth", is pull request 496. The storyboard's stills, the published Episode pages and the thumbnails still show the old look.
- **In production:** episode 4, "Über Rhône und Alpen", its Rhône half as the pilot. The Story of the whole episode has the owner's yes (beat sheet version 2, 26 Dec). The new script `rhone-uebergang-b` is fact-checked; the owner: "ok, not perfect yet". Episode 4 still names the old script `rhone-uebergang`, because scenes, storyboard, voice and music hang on its beat ids. The script is refined; the scenes are redone from it, in blocks ([#375](https://github.com/ChrisKre/hannibal-studio/issues/375)).
- **Not yet given:** the yes to the Storyboard (version 10, drawn in the old look), to a Film, to a Release. No fact is signed and no element or sound is released, which only a release needs.
- **The studio app** is built: editor, agent tools, takes, Episode pages. The owner finds the editor slow, hard to understand and buggy, and the map too flat. Five workshops looked into it (25 Dec); their questions are collected in [#441](https://github.com/ChrisKre/hannibal-studio/issues/441). The block style answers some of them.
- **Step 1** (the half minute) is closed (owner, 26 Dec). Its silent test [#17](https://github.com/ChrisKre/hannibal-studio/issues/17) is done on the Rhône half.
- **Several rules changed on 26 Dec** ([decisions](decisions.md)): `review` comes with the yes to the Film. **And on 27 Dec:** the owner's word starts work, every pull request links an issue, lanes are only labels, fights are slow, and on the campaign map a block is 1,000 men.
- **Routines:** Showrunner and Dramaturg run on Saturdays; both first runs, on 26 Dec, brought a pull request. Read, Verify, Propose and Product owner are off since 20 Dec and stay off (owner, 26 Dec). The stored instructions of Propose still let it write script beats, which the owner stopped on 17 Dec: correct them before it is switched on.

## Known traps

- **Without the owner's library the numbers mislead.** `npm run status` then reports 97 facts as "not yet verified" and the Rhône reviews as "lapsed"; with it, 459 of 460 are verified and both reviews are current ([#377](https://github.com/ChrisKre/hannibal-studio/issues/377)). Cloud sessions: `HANNIBAL_LIBRARY=/mnt/project-files/library`.
- **The repository is public.** Never put words of the owner's books, private links or personal details into it, its issues or its pull requests.
- GitHub protects `main` since 26 Dec: a direct push is refused, and a pull request merges only once its `check` has passed. The shell guard alone reads the command's text and misses a plain `git push` ([#379](https://github.com/ChrisKre/hannibal-studio/issues/379)).
- A fresh clone has no pre-commit check until `git config core.hooksPath .githooks` is set. `npm ci` comes before `npm test`: without it the library tests fail.
- The guard refuses shell commands that merely mention the folders of the owner's signatures, the verdicts, the reviews or the releases. Use the editing tools for docs that name them.
- `npm run -s` when writing a packet to a file.
- Stages are not in git (`data/cache/`), so ground is not checked on GitHub or in a fresh cloud session. `npm run map -- fetch` needs OpenStreetMap and Copernicus hosts that a cloud session may not reach; the tiles are also on the public bucket `copernicus-dem-30m`.
- Chrome tests are skipped, not failed, where Chrome is missing: read the count of skipped tests. Some cloud sessions need `CHROME` to name a wrapper that adds `--no-sandbox`.
- Merge `main` locally, not with GitHub's button: the log in `docs/decisions/` needs git's `union` driver ([lanes](lanes.md#shared-files)).
- Node's type stripping refuses constructor parameter properties (`constructor(private x)`): write fields out.

## Machine

The owner's PC: Windows 11, Ryzen 9 5900X (12 cores), 32 GB, RTX 3080 (off for films until the owner says otherwise), Node 22.20, Chrome 158, ffmpeg 8.1.2. The film has not been rendered there yet; in the cloud a 20-minute episode in 4K takes about 15 hours with 3 workers ([content](features/film-and-packaging/formats.md#films-npm-run-film-15-332)).

## Open questions

- When the four paused routines start again.
- Whether films may be drawn with the graphics card in the new finish ([#455](https://github.com/ChrisKre/hannibal-studio/issues/455)); two runs of the first finish on the owner's PC gave the same file.
- The rest, in order: [#441](https://github.com/ChrisKre/hannibal-studio/issues/441).

## Next

1. The owner answers the tempo clip and the workshops of [#503](https://github.com/ChrisKre/hannibal-studio/issues/503), and reviews the open pull requests.
2. Then the basic fights the Rhône film needs ([#303](https://github.com/ChrisKre/hannibal-studio/issues/303)), fire, smoke and camps.
3. The Rhône half: research [#361](https://github.com/ChrisKre/hannibal-studio/issues/361), [#285](https://github.com/ChrisKre/hannibal-studio/issues/285) and [#449](https://github.com/ChrisKre/hannibal-studio/issues/449), then the refinement [#375](https://github.com/ChrisKre/hannibal-studio/issues/375) (the script is refined, the scenes follow in blocks), then the first finished film [#336](https://github.com/ChrisKre/hannibal-studio/issues/336).
4. The Alps half: its story is approved; the script waits for gate G7 ([#30](https://github.com/ChrisKre/hannibal-studio/issues/30)) and the research [#450](https://github.com/ChrisKre/hannibal-studio/issues/450) and [#452](https://github.com/ChrisKre/hannibal-studio/issues/452).
