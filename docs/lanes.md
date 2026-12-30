# Lanes

How work is split so that several threads and routines can run at once without getting in each other's way. Decided on 6 December 2026, loosened on 27 December ([decisions](decisions.md)). Work is asked for in GitHub issues and arrives as pull requests; see [Workflow](#workflow).

## Who owns what

**A lane is a label.** It shows which area an issue or a pull request touches, and so whose rules and checks apply. No lane is switched on or off, and a thread may work in several (owner, 27 Dec). Two threads never change the same files at once: look at the open pull requests first, and ask in the other thread or on its issue.

| Lane | Owns and delivers | Does not own | Hands to |
|---|---|---|---|
| Library | The owner's books in the private library (`HANNIBAL_LIBRARY`, never git): Word, PDF, scans and photos turned into page-numbered passages; `library/free/` downloads | Facts | Research: passages to cite |
| Research | `content/sources/`, `content/facts/`; rivals, open questions, `contradiction` issues | Wording for viewers, where things sit on the map | Script: verified facts. Scene: places and dates as facts |
| Script | `content/scripts/`: German beats, each with `see` and its facts; read aloud; the description's source list. `content/episodes/` (span, question, threads, status `outline` and `draft`; `review` comes with the owner's yes to the Film) and the pronunciation list for names. `content/series/plan.json`, the series plan (the showrunner, its one writer). `content/beatsheets/`, how each episode is told (the dramaturg, its one writer; approved by the owner before the script) | Facts (ask Research), pictures | Scene: beats and their order. Export: subtitle text |
| Map | Elevation data and `data/provenance.json`, relief, rivers from heights, coastlines, the look of the ground ([block style](style.md#the-block-style)); campaign map and stages; stills | What moves, camera, moods, timing, labels and popups placed in a scene | Scene: the ground and the look |
| Scene | The visual brief (storyboard, `content/briefs/`), approved by the owner before the scene; `content/scenes/` and their drawing: armies, troops, routes, moods, camera, labels, popups, captions, timing from beats | The ground (Map), what is true (Research), the editing interface (Studio app) | Studio app: what can be drawn and changed. Export: a scene that plays |
| Studio app | The episode pages and the series overview (Artifact pages until the editor exists); the page the owner works in: play button and timeline, scene list, inspector for labels, popups, captions and camera; saving to the scene files | What a scene can hold (Scene), fact text (Research) | The owner |
| Export | The narration (the studio's German text-to-speech, beat lengths from its audio); frames from Chrome, ffmpeg, identical renders, `.srt`, sound, music and mix, the finished film; transparent layers for DaVinci as an option; description with sources and credits | Anything shown in a frame | The owner |
| Harness | `npm run` commands, `src/check/`, hooks, `.github/`, routines, templates | Content of any kind | Every lane: the checks they run |

**The whole way from a book to a film, and where the owner says yes, is on one page: [workflow](workflow.md).** The studio delivers the finished film, with sound and music; DaVinci is optional (decided 15 Dec, [decisions](decisions.md)). Work that needs the owner's PC (renders, `HANNIBAL_LIBRARY`) runs in a session there; two sessions at once each use their own `git worktree`.

## Roles

Each craft is a skill of the one assistant; only independent checks are separate agents ([decisions](decisions.md)). A skill is written after its work has been done once by hand ([plan](plan.md)).

| Lane | Craft | Skill or agent | When |
|---|---|---|---|
| Library | Digitisation: text extraction, text recognition, proofreading | No skill until one book is done by hand | Milestone 2 |
| Research | Historian reading Greek and Latin | `research` skill | Exists |
| Research, check | Independent fact checker | `fact-verifier` agent | Exists |
| Script | German documentary writer (screenwriter) | `script` skill, [draft](design/roles/script.md) | After its pilot step |
| Script | Dramaturg: the beat sheet before the script | `dramaturg` skill, [draft](design/roles/dramaturg.md) | After its pilot step |
| Script, check | Script fact checker | `fact-checker` agent | Step 1.4 |
| Script, check | A second reader for the telling | Drama check, [draft](design/roles/drama-check.md) ([#283](https://github.com/ChrisKre/hannibal-studio/issues/283)) | After the rewritten Rhône half |
| Map | Cartographer, graphics developer (map designer): builds what a brief's `needs` ask | `map` skill, [draft](design/roles/map.md) | After its pilot step |
| Scene | Motion designer (scene designer): the storyboard in versions, the scene, the draft film | `scene` skill, [draft](design/roles/scene.md); see [scenes](features/scenes/README.md) | After its pilot step |
| Studio app | Front-end developer, interaction designer | `app` skill | Step 2 |
| Export | Render engineer | Commands and tests | Step 1.7 |
| Export, check | A first-time viewer | `film-review` skill, and a real person | After the first draft film |

Taste (the look, the tone, the final wording) stays with the owner. How the roles hand over: [what starts each role](workflow.md#what-starts-each-role).

## Workflow

- **Issues** are of five kinds, each with a template: `story`, `bug`, `contradiction`, `chore`, `discussion`. Larger themes are `epic`s that link their stories. **Work starts on the owner's word** ([decisions](decisions.md), 27 Dec): when he says "do it" in a chat, the agent finds the issue or creates it, writes his words into it, and begins. Every issue carries its lane label and the milestone of its film. The label `ready` is retired: only the Build routine ever needed it, and that was never switched on.
- **Open ideas are `discussion` issues.** An idea the owner has but has not defined yet (a new rule, a new role, a change to how facts are checked) gets an issue labelled `discussion` and its lane, mirrored in the `proposal.md` of its feature, like [that of the scenes](features/scenes/proposal.md), or in a page under `docs/design/` marked **open** while it has no feature. Work goes on meanwhile under the current rules: agents add findings to the page, but never decide the idea, build on it, or treat it as a rule. The owner decides; the pull request that writes the outcome into [decisions.md](decisions.md) closes the issue. A gate is approved for what exists, so an open idea never holds up a gate: approve it and link the discussion.
- **Milestones** are videos ("1 Half minute", "2 Alps video", "3 Cannae"). The steps of [plan.md](plan.md) are stories, and hand-overs between lanes are **gates** (label `gate`, `needs-owner`). Work stops at its gate; other work goes on. A milestone closes when the owner approves the video.
- **Pull requests** fill the template in `.github/pull_request_template.md` and **link their issue** (`Closes #N`, or `Part of #N` when the issue goes on). Reports and texts of a scheduled routine are the exception: their label `routine` says where they come from. CI refuses any other that names none (`src/check/names-issue.ts`). Threads and routines branch and open pull requests; they never push to `main` and never merge (the shell guard in `src/check/guard.ts` refuses both). Since 26 Dec 2026 GitHub protects `main` too, for everyone: changes only through a pull request whose `check` has passed, no force push, no deletion, no approval required, so that small ones can still merge themselves ([#378](https://github.com/ChrisKre/hannibal-studio/issues/378)).
- **The check** (`.github/workflows/check.yml`) runs `npm run check` and every test, in groups side by side. The slow test files, nearly all in Chrome, are named there; any other test file falls into the group `rest`. A group that has passed on the same files does not run again. The named groups are tested without `content/`, `docs/`, `library/` and the other folders listed there, so a change to those alone runs only `rest`. A new push stops the run of the push before it. A full run took 3 minutes on 29 December 2026. Only a push starts it. A label or a changed description starts only `pull-request.yml`: the size, the issue, and whether the pull request merges itself.
- **The size rule** (`src/check/size.ts`) labels every pull request in CI, run from the base branch so a pull request cannot change the rule that judges it. **Big** (`owner-review`, waits for the owner): `AGENTS.md`, `CLAUDE.md`, the binding docs (decisions with their log, evidence, storytelling, vision), `.claude/`, `.githooks/`, `.github/`, `src/check/`, `package.json`, `content/scripts/`, `content/scenes/`, `content/checks/`, `content/episodes/` (except an outline-only change: an episode at `outline`, not firm, whose `events`, `gaps` and `seen` alone change, [#124](https://github.com/ChrisKre/hannibal-studio/issues/124); the size step reads both versions of the file), `content/production.json`, the map look and moods (`style.ts`, `moods.ts`), a withdrawn fact, a fact's `ruling` added, changed or removed, more than 400 changed lines outside `content/` and `library/`, or more than 30 facts. **Everything else is small** and merges itself when the check passes, unless it carries `contradiction`, `owner-review`, `needs-owner` or `hold`. CI never removes `owner-review`; the owner removes it to let a pull request merge itself, or adds `hold` to stop one. GitHub ignores "Closes #N" when CI makes the merge, so the merge step closes the open issues the pull request names with `close`, `fix` or `resolve` itself; nobody closes them by hand.
- **The repo is the source of truth.** An issue that decides or teaches something closes only through a merged pull request that writes the outcome into a file:

| Kind | Lives in | Written by |
|---|---|---|
| Decisions | One line in [decisions.md](decisions.md), in place of the line it replaces; the full section, with the issue link, at the top of the [log](decisions/2026-12.md) | The PR that closes the `decision` issue |
| Status of steps | [plan.md](plan.md), `npm run status` | See [Shared files](#shared-files) |
| Lessons and surprises | Facts' hooks; `docs/findings/VIDEO.md` | The PR that learned them |
| Resolved contradictions | Facts (rival or open question), with the issue link | The resolving PR |
| Bugs | A test that failed before the fix | The fixing PR |
| Open design topics and `discussion` issues | `docs/features/NAME/proposal.md`; without a feature, a page in `docs/design/` marked open | Any PR that learns something about them |
| What is next | GitHub issues and milestones | The owner |

## Several projects

Each series has a Claude project of its own on this repository ([shared studio](features/shared-studio/README.md)). Projects share the repository and nothing else: not the chat, the memory, the instructions or the uploaded files.

- **What every series must know stands in the repository**, never only in a chat or a project's memory.
- **A series' books lie in its own project's folder.** There `HANNIBAL_LIBRARY` is `/mnt/project-files/library`, as for Hannibal, but with that series' books only. With `--series NAME` the same commands register and read them; their names stand in `series/NAME/library/private.json`, the reading order and the approved gates in `series/NAME/content/queue.json`.
- **Before changing shared code** (engine, editor, effects), look at the open pull requests, whichever project they come from. Label your own `shared`.
- **To ask another project for something**, open an issue labelled `shared` that says which series needs what, and for which video.
- **A new shared effect announces itself** in its pull request: what it shows, its settings, and a picture.
- **A message from one project's main chat to another's** is an extra, for "a new effect is ready" or "the engine changes this week". It is information there: work starts on the owner's word, as always.

## Shared files

Each shared file has one writer, so parallel work does not collide.

| File | Written by | Everyone else |
|---|---|---|
| [handover.md](handover.md) | The weekly Product owner run, in a pull request of its own that waits for the owner. While it is off ([routines](routines.md)): the PR that ends a plan step, or one the owner asks for | Writes the **Handover** section of their pull request |
| [plan.md](plan.md) "Built" and "Current step" | The same as the handover | Leaves it alone |
| [plan.md](plan.md) steps, "Waiting for the owner" | The owner, or a PR they asked for | Proposes in the pull request |
| `content/sources/` | The PR that adds a library document (`npm run sources`) | Merges `main` before opening a PR |
| `content/verdicts/` | `npm run verdict` only | — |

Two files have many writers. The [log of decisions](decisions/2026-12.md) gets its new sections at the top, so two open pull requests always touch the same lines. `.gitattributes` merges it with git's `union` driver, which keeps both sides. That works only for merges made with git, not for GitHub's "Update branch" button, so merge `main` locally. Read the new sections once after such a merge: a row that both sides edited comes out twice, and one copy must go. The short page, [decisions.md](decisions.md), merges like any other file: two pull requests that change the same line conflict on purpose, because only one of them can hold.
