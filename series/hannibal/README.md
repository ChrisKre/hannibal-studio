# Hannibal: start page

The Second Punic War in about 30 episodes of 20 to 25 minutes. It lives in the repository's own folders; this folder holds only this page. Where a rule stands, a link leads to it.

## Story

- **Blueprint:** the ten rules of the [narrator above the field](../../docs/storytelling.md#the-narrator), 14 to 18 words a sentence.
- **Direction:** [series brief](../../docs/series-brief.md). **Plan of the series:** `content/series/plan.json`, explained in [series story](../../docs/features/series-story/README.md).
- **Truth:** Polybius and Livy are named aloud only where they disagree ([decisions](../../docs/decisions.md#truth)).

## Look

The [block style](../../docs/style.md#the-block-style), and no other. Every picture, storyboards too, is drawn [with the film's own code](../../docs/features/storyboard-and-elements/README.md#how-a-cards-picture-is-drawn); the numbers are in `data/block-style.json`.

**Troops: small men.** This is the look of the whole series ([rule](../../docs/decisions/2026-12-30-one-code-for-every-picture.md)).

## Units and map

- Sizes, and how many men a block or a small man stands for: [campaign map](../../docs/features/campaign-map/README.md#size). Close up, in a fight or on a wall: [encounters](../../docs/features/encounters/README.md).
- Colours: Carthage dark green, Rome red, the Gauls blue, Saguntum violet.
- Which lakes are water: [decisions](../../docs/decisions.md#ground-and-rivers).

## Files

`content/`, `data/` and `library/` at the top of the repository. Commands need no `--series`. Beat sheet, script, review and episode are JSON ([formats](../../docs/features/series-story/formats.md)).

## Not for this series

The storytelling and the looks of the [map explainers](../explainer/README.md), and the rules for [Caesar as witness](../caesar/README.md#story).
