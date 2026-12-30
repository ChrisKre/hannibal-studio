# Series story

**How the war becomes a series of 30 episodes, and how one episode is told: first the plan, then the beat sheet, then the script.**

```mermaid
flowchart LR
  A[Series plan: what runs through all episodes] --> B[Beat sheet: how this episode is told]
  B --> D[Script: the German sentences]
  D --> E[Fact-checker judges every sentence]
  E --> C{You hear it. Your yes: Story}
  C --> F[Storyboard and scenes]
```

| | |
|---|---|
| **State** | Built. Each of the 30 episodes has an outline, a plan, a beat sheet and a script; only the beat sheet of episode 4 has your recorded yes. How it was tried: [evidence](evidence/README.md) |
| **Still open** | [proposal.md](proposal.md): the series question, thin episodes, a check of the telling |
| **Decided in** | [decisions](../../decisions.md#from-a-book-to-a-film) and [the channel](../../decisions.md#the-channel) |

## What there is

1. **The outline.** 30 episodes from Hannibal's oath to his death, each with a question, its events and its threads. You read it on the [Episode pages](../episode-pages/README.md).
2. **The series plan.** What runs through several episodes: arcs, who is introduced where, recaps, callbacks, cliffhangers. The showrunner writes it.
3. **The beat sheet.** How one episode is told: its shape, its clock, what the viewer knows before the characters, and per part a chain of "but" and "therefore". In German, without spoken sentences. The dramaturg writes it.
4. **The script.** The spoken German sentences, each on its facts. The screenwriter writes it.

## What you do

| When | You | Where |
|---|---|---|
| Per episode | Hear the script and say yes to it and its beat sheet | **Yes 1, the Story** ([workflow](../../workflow.md#the-owners-four-yeses-per-episode)) |
| Whenever you like | Comment on an arc, a part or an idea | Episode pages, Series plan |
| Whenever you like | Change the order, a title or a question of an episode | Say it in a thread |
| Before the release | Read the script once more: `locked` is yours | **Yes 4, the Release** |

## Rules

How to write is in [storytelling](../../storytelling.md) (binding) and the [series brief](../../series-brief.md). The rules of the way:

- **No script without a beat sheet.** The screenwriter does not plan again.
- **A script says no more than its facts.** What rests on nothing is a guess, a question, a transition or a label, and sounds like one.
- **Another agent checks every sentence**, without knowing who wrote it or why. A changed sentence is checked again.
- **Where sources disagree, the story says so**, as two tellings, never as a lecture about "the sources".
- **Each episode is its own story.** No template, and never the same shape twice in a row.
- **Something gripping happens in the first 30 seconds**, and the episode ends on a cliffhanger, without a preview.
- **New facts change no story silently.** They become a proposal. The episode in production and the next three wait for you.

## The building blocks

An episode picks the blocks it needs and orders them itself. Each rests on facts like any other sentence. The lengths are typical ones, not limits.

| Block | Does | Length |
|---|---|---|
| Cold open | The danger or decision of this episode, at once | 0.5 to 1.5 min |
| Title card | Series, number, title and the question on screen | 10 to 15 s |
| Recap | Only what this episode needs from earlier ones | 0.75 to 2 min |
| Introduction | A person or people that matters from now on: name, role, side, one picture | 10 to 30 s |
| Setup | Plants something the viewer should remember | inside a part |
| Callback | Points back to a setup of an earlier episode. Needs a fact at both ends | 5 to 20 s |
| Flashback | A jump back in time, clear in words and picture | 0.5 to 1.5 min |
| Meanwhile | A cut to the other side or another front | 10 to 30 s |
| Cliffhanger | The next danger, left open. Names only what facts name | 15 to 45 s |

Cold open, title, recap and cliffhanger together take about 2 to 4 of the 20 minutes. A viewer has to keep at most three new names per episode.

## How it is made

| Step | Command | Role | Format |
|---|---|---|---|
| Plan the series | `npm run check` | [Showrunner](../../design/roles/showrunner.md), Saturdays | [Series plan](formats.md#series-plan-contentseriesplanjson) |
| Plan an episode | `npm run check` | [Dramaturg](../../../.claude/skills/dramaturg/SKILL.md), Saturdays | [Beat sheets](formats.md#beat-sheets-contentbeatsheetsepisodejson) |
| Write the script | `npm run check` | [Screenwriter](../../../.claude/skills/screenwriter/SKILL.md), by hand | [Scripts](formats.md#scripts-contentscriptsidjson) |
| Check it | `npm run script-packet`, `npm run review` | The `fact-checker` agent | [Reviews](formats.md#reviews-contentreviewsscriptjson) |
| Follow new facts | `npm run proposals`, `npm run seen` | The Propose run | [Episodes](formats.md#episodes-contentepisodesidjson) |

## Other features

- **Needs:** [facts and library](../facts-and-library/README.md) (what may be said).
- **Used by:** [voice and sound](../voice-and-sound/README.md) (what is spoken), [storyboards](../storyboard-and-elements/formats.md#briefs-contentbriefsidjson) and [scenes](../scenes/formats.md#scenes-contentscenesidjson) (what is shown), [film and packaging](../film-and-packaging/README.md) (titles, parts, the sources page), the [Episode pages](../episode-pages/README.md).
