# Episode pages

**One private page where you read every episode, see the storyboard, listen, and comment. Your comments become work for the agents.**

| | |
|---|---|
| **State** | Built and in use since 7 December: [the page](https://claude.ai/artifact/RQdXkEVQsXTDVJ5QL6VMpu) (private to the owner) |
| **Still open** | [proposal.md](proposal.md): the beat sheet as a tab, who picks up comments while the nightly run is off, space |
| **Decided in** | [decisions](../../decisions.md#from-a-book-to-a-film) |

## What you see

1. **The overview.** All 30 episodes with a link to listen, status, length, open questions and facts still to approve.
2. **A page per episode.** The script sentence by sentence, coloured by the fact-checker's verdict, each with its facts, or the outline while there is no script. On top the link to the page that reads it aloud.
3. **The storyboard.** A card per beat with its picture, what happens, what it rests on, and the sound under "Listen".
4. **The series plan, the visual elements, the sounds**, each on its own page. A separate page keeps the elements of the old look, as a record only.

## What you do

| You want to | Do this |
|---|---|
| Say something about a part, beat or fact | Write a comment there |
| Change a storyboard card | "Feedback" on the card: tick a box, choose must change or suggestion, or tap the spot in the picture |
| Hand over a round of storyboard feedback | "Send to the designer". Until then your comments wait on the page |
| Agree | Tick. A tick is a note, **not a yes**: your four yeses are pull requests ([workflow](../../workflow.md#the-owners-four-yeses-per-episode)) |
| Have it picked up now | Say "sent" in the project |

## Rules

- **The files in git are the truth.** The page is built from them and published again after a change. It holds nothing of its own except your comments, ticks and requests.
- **Every comment is picked up,** wherever it stands, and the page shows what became of it.
- **Each new version of a storyboard answers each comment:** done, or declined with the reason.
- **No words of your books are on the page,** and no passage texts, only claims and where they come from.
- **What is out goes.** Pictures of old storyboards and old looks are taken off the page: it may hold 256 MiB in all.

## A page for each series

**Each series has a page of its own,** built by the same code: add `--series NAME`. Caesar's is [here](https://claude.ai/artifact/BXRDJu4yThH4QgKJgv7yXu). Its address and whether a routine reads its comments at night stand in the [settings of the series](../shared-studio/README.md#settings-of-a-series). Without a routine, comments wait until you say "sent", and the page says so. The visual elements are shared, so every page links to the one list.

## How it is made

| Step | Command | Code | Format |
|---|---|---|---|
| Build the pages | `npm run pages -- OUT [--series NAME]` | `src/app/pages.ts`, `src/app/episode-page.html` | [What it shows](formats.md#episode-pages) |
| Turn a round into issues | `npm run storyboard -- round STORE.json` | `src/scene/feedback.ts` | [Storyboard feedback](formats.md#storyboard-feedback) |
| Pick up everything else | The Read routine, step 7 | | [Routines](../../routines.md#read-daily) |

**A new listening page, or a new script id:** change the episode's line in `content/listening.json` ([format](formats.md#listening-pages-contentlisteningjson)) in the same pull request, then build and publish the pages again.

## Other features

- **Needs:** [episodes](../series-story/formats.md#episodes-contentepisodesidjson), [the series plan](../series-story/formats.md#series-plan-contentseriesplanjson), [scripts](../series-story/formats.md#scripts-contentscriptsidjson) and their [reviews](../series-story/formats.md#reviews-contentreviewsscriptjson), [storyboards](../storyboard-and-elements/formats.md#briefs-contentbriefsidjson), [elements](../storyboard-and-elements/formats.md#elements), [voice and sound](../voice-and-sound/README.md).
- **Used by:** the storyboard's next version, which answers the comments, and the [owner's corrections](../scene-editor/formats.md#the-owners-corrections-teach-the-agent-contentcorrectionsbriefjson-260).
