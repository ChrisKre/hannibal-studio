# Content formats

What exists now, and what `npm run check` enforces. Each entry is one JSON file named after its id. Formats grow only when a video needs more. [evidence.md](evidence.md) says why the rules are what they are.

## Facts, events and the library

Documents, sources, facts, events, entities, the reading queue, checks and verdicts: [facts and library](features/facts-and-library/README.md), exactly in its [formats](features/facts-and-library/formats.md).

## The series, beat sheets, scripts and episodes

The series plan, beat sheets, scripts, reviews and episode files: [series story](features/series-story/README.md), exactly in its [formats](features/series-story/formats.md).

## Episode pages, storyboard feedback

The owner's private page, what it saves, and how his comments reach the agents: [Episode pages](features/episode-pages/README.md), exactly in its [formats](features/episode-pages/formats.md).

## Films, cards and packaging

The film, its intro and chapter cards, titles, thumbnails and the public sources page: [film and packaging](features/film-and-packaging/README.md), exactly in its [formats](features/film-and-packaging/formats.md).

## Scenes: `content/scenes/ID.json`

What a scene file says, second by second, and battles worked out block by block: [scenes](features/scenes/README.md), exactly in its [formats](features/scenes/formats.md).

## Changing a scene: operations, takes, corrections

How the studio changes, keeps and compares scenes: [scene editor](features/scene-editor/README.md), exactly in its [formats](features/scene-editor/formats.md).

## Voice, sound and music

Narration, the sound catalogue, sound cues, music per part and the mix: [voice and sound](features/voice-and-sound/README.md), their files in its [formats](features/voice-and-sound/formats.md).

## Storyboards, cast lists and elements

The visual brief of a script, the cast of each beat, and the catalogue of everything a scene may show: [storyboard and elements](features/storyboard-and-elements/README.md), exactly in its [formats](features/storyboard-and-elements/formats.md).

## Locked objects

Any object in `content/` with `"locked": true` belongs to the owner. The editing hook refuses to change or remove it, matching it by its `id`. Where the hook does not run, the size rule names the object and the pull request waits for the owner.
