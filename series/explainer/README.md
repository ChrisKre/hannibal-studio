# Map explainers: start page

A series of data-driven map videos in German, beside the war series. `explainer` is a working name. The reasons for its rules stand in [decisions](../../docs/decisions.md).

## Story

- **Blueprint:** an investigation with one question that returns, after [ten rules](knowledge/storytelling.md), 10 to 13 words a sentence.
- **Length:** 20 to 40 minutes. An idea is tested against this before it gets a beat sheet: does its real material carry 20 minutes without filler?
- **Truth:** the studio's [evidence rules](../../docs/evidence.md) hold here too. A number is worked out twice, the second time by someone who has not seen the first.

## Look

None is fixed. The idea comes first, then its map, from the [six styles](../../docs/design/map-styles.md) or a new one. The film on place names has [road signs at night](../../docs/design/episode-1-look.md).

## Units and map

No troops. What a sign, a dot or an area stands for is decided per film, in its storyboard.

## Files

`content/`, `library/` and `knowledge/` in this folder. Add `--series explainer` to every command. Beat sheet and storyboard are pages (`.md`) in the film's own folder. Script and review are JSON ([formats](../../docs/features/series-story/formats.md#scripts-contentscriptsidjson)). There is no episode file. The moving pictures are drawn by the prototype in `scratch/data-clips/`, not by the studio's scenes ([data animations](../../docs/features/data-animations/proposal.md)).

| Folder | What it is |
|---|---|
| [knowledge](knowledge/README.md) | Ideas, datasets, and what is still open about collecting them |
| [place-names](place-names/outline.md) | The first film, on German place names: [outline](place-names/outline.md), [beat sheet](place-names/beatsheet.md) and [script](content/scripts/place-names-a.json), and [storyboard](place-names/storyboard.md), all approved by the owner on 30 December 2026. What it still needs from outside: [resources](place-names/resources.md). Scenes 2 and 8 are approved in motion, and all twelve scenes exist as a rough cut. The owner missed the drama, from the opening on, and chose [opening A](place-names/openings.md) for the whole film. **[Script version 2](content/scripts/place-names-b.json) is built around it, approved by the owner on 30 December 2026**; the scenes are rebuilt from it ([pictures and sound](place-names/pictures-and-sound.md)). The beat sheet and the storyboard still describe version 1 (rough cut: [what it taught](../../docs/features/data-animations/proposal.md#the-whole-film-as-a-rough-cut)). Every sentence of both versions is supported ([review 1](content/reviews/place-names-a.json), [review 2](content/reviews/place-names-b.json)). Its look: [road signs at night](../../docs/design/episode-1-look.md) |
| [content](content/facts), [library](library/free) | The film's 87 facts, the [script](content/scripts/place-names-a.json) with its [review](content/reviews/place-names-a.json), and the texts they rest on. Pages under copyright are only named in `library/private.json`; the private library holds their words |

## Not for this series

The [narrator](../../docs/storytelling.md#the-narrator) and the [series brief](../../docs/series-brief.md) of the war series, the block style, its troops and its campaign map.
