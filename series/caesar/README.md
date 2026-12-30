# Caesar: start page

The war in Gaul and the civil war, 58 to 44 BC, in two seasons of 12 and 10 episodes: the [outline](knowledge/outline.md). Where a rule stands, a link leads to it.

## Story

1. **First: Caesar is witness of his own war.** Places, marches and units are told plainly; motives, blame, praise and the numbers of enemies and dead always with his name. The [five rules](../../docs/decisions/2026-12.md#30-december-2026-1109-five-rules-for-caesar-as-witness-of-his-own-war) win where they meet the blueprint.
2. **Then the blueprint:** the ten rules of the [narrator above the field](../../docs/storytelling.md#the-narrator), the same as Hannibal's.

The big question, the threads and the shapes in the outline are still proposals. Nothing may go into a script from the outline: it holds pointers, not facts.

## Look

The [block style](../../docs/style.md#the-block-style), shared with Hannibal. Every picture, storyboards too, is drawn [with the film's own code](../../docs/features/storyboard-and-elements/README.md#how-a-cards-picture-is-drawn); the numbers are in `data/block-style.json`.

**Troops: small men.** This is the look of the whole series ([rule](../../docs/decisions/2026-12-30-one-code-for-every-picture.md)).

## Units and map

- Sizes, and how many men a block or a small man stands for: [campaign map](../../docs/features/campaign-map/README.md#size). Close up: [encounters](../../docs/features/encounters/README.md).
- The six stages, two wide and four close, and what is not on them: [the maps](knowledge/map.md).
- Which lakes are water: [decisions](../../docs/decisions.md#ground-and-rivers). The battlefield near Bibracte is always called presumed.

## Episode pages and series plan

The [episode guide](https://claude.ai/artifact/BXRDJu4yThH4QgKJgv7yXu) (private to the owner) shows every episode, the storyboard and the [series plan](content/series/plan.json), and takes comments. How it works: [episode pages](../../docs/features/episode-pages/README.md).

- The plan is a first draft by hand. Only what it says of episode 1 rests on facts; every later entry names the passage it still needs.
- **The studio's [routines](../../docs/routines.md#which-series-a-run-covers) cover this series,** but for reading its books: these lie in the Caesar project. Comments become issues at night, or at once when the owner says "sent" there.

## Files

`content/`, `data/`, `library/` and `knowledge/` in this folder. Add `--series caesar` to every command. Beat sheet, script, review and episode are JSON ([formats](../../docs/features/series-story/formats.md)). The books lie in this series' own project ([how](../../docs/lanes.md#several-projects)).

## Not for this series

Hannibal's [series brief](../../docs/series-brief.md) and his series plan, his facts and his maps, and the storytelling and looks of the [map explainers](../explainer/README.md).
