# Handover

What a new session must know that no other page says. What is built and what comes next: [plan.md](plan.md). How an episode is made, and which routines run: [workflow.md](workflow.md). Today's counts: `npm run status`.

## Where things stand

- **Hannibal, in production:** episode 4, its Rhône half as the pilot. The owner called the script `rhone-uebergang-d` good (30 Dec); he has not said yes to a Storyboard, a Film or a Release, and by the notes of that day has not seen the two scenes to its new words.
- **All 30 episodes** have a beat sheet and a script, all drafts. Only the beat sheet of episode 4 has a recorded yes.
- **Caesar, the map explainers and Stuttgart:** their [start pages](../AGENTS.md).
- **The editor:** the owner found it slow, hard to understand and buggy (25 Dec); the questions are collected in [#441](https://github.com/ChrisKre/hannibal-studio/issues/441).

## Known traps

- **Without the owner's library the numbers mislead.** `npm run status` then calls facts from his books "not yet verified" and most reviews "lapsed", which is not so ([#377](https://github.com/ChrisKre/hannibal-studio/issues/377)). Cloud sessions: `HANNIBAL_LIBRARY=/mnt/project-files/library`.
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

- When the Product owner run starts again.
- Whether films may be drawn with the graphics card in the new finish ([#455](https://github.com/ChrisKre/hannibal-studio/issues/455)); two runs of the first finish on the owner's PC gave the same file.
- The rest, in order: [#441](https://github.com/ChrisKre/hannibal-studio/issues/441).

## Next

Tempo, glitches and basic fights: the owner's answer to the tempo clip is not recorded ([#503](https://github.com/ChrisKre/hannibal-studio/issues/503)), and no further animation was to be built before it. Then the first finished film, the Rhône half from end to end ([#336](https://github.com/ChrisKre/hannibal-studio/issues/336)). What it still lacks: [#285](https://github.com/ChrisKre/hannibal-studio/issues/285), [#361](https://github.com/ChrisKre/hannibal-studio/issues/361), [#449](https://github.com/ChrisKre/hannibal-studio/issues/449). For the Alps half: gate G7 ([#30](https://github.com/ChrisKre/hannibal-studio/issues/30)) and [#452](https://github.com/ChrisKre/hannibal-studio/issues/452).
