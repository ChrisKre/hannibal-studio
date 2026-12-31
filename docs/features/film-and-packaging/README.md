# Film and packaging

**The studio turns the scenes of a script into one film file, with title card, chapter cards and end screen. It also makes what surrounds the video: titles, thumbnails and a public page of sources.**

| | |
|---|---|
| **State** | Built, up to the one command for the finished film. No episode has gone through it in pictures yet ([evidence](evidence/README.md)) |
| **Still open** | [proposal.md](proposal.md): the first finished film, layers for DaVinci, pictures in the new look |
| **Decided in** | [decisions](../../decisions.md#voice-sound-and-film) |

## What you see

1. **The film.** The scenes of a script, cut together in the [block style](../../style.md), in 4K with 30 pictures a second. While a scene is a draft, every picture says DRAFT.
2. **The cards.** Pages of one scorched medieval book: a title card that burns open over the place where the story begins, a chapter card per part whose map is first drawn in ink, and an end screen that names the next episode and leaves room for YouTube's own boxes.
3. **Pages inside a scene.** For a question, a jump in time, a person, two opponents, a source, two tellings, a plan, numbers, an explanation or an outcome the map turns into a page of the same book and back: by fire, a turned leaf, ink or a blade ([what each needs](formats.md#pages-inside-a-scene-leaves-773)).
4. **Titles and thumbnails.** Three of each per episode, to choose from.
5. **The words beside the film.** German subtitles as a file, and a description with the chapters, the link to the sources and the credits.
6. **The sources page.** Public and in German: every spoken sentence with the passages it rests on. Guesses and disputes are marked.

## What you do

| When | You | Where |
|---|---|---|
| Once per episode | Pick a title and a thumbnail | The sheet the agent publishes for you. For episode 4 you picked title C and thumbnail C |
| When the film is drafted | Watch it and say yes or what to change | **Yes 3, the Film** ([workflow](../../workflow.md#the-owners-four-yeses-per-episode)) |
| Before it goes online | Sign the questionable facts, approve the release | **Yes 4, the Release** |
| After that | Upload the file, place YouTube's end-screen boxes | YouTube Studio |

## Rules

- **Development is never held up.** A review cut can be made at any time and lists what is still missing. Only the upload file is refused while something is.
- **The same files give the same film** on the same setup, however many workers draw it. With the graphics card (`--card`) a pixel may differ now and then by one step of 255 ([measured](evidence/README.md#does-the-graphics-card-give-the-same-film)).
- **A title and the words on a thumbnail are claims.** Each names its facts, or is a question or a label. Titles stay under 100 characters.
- **Words of your books never appear on the sources page.** They are cited by page, and a fact whose wording copies ten words in a row is left out there and reported.
- **The sources page carries ENTWURF** while its script is not fully checked.
- **A card claims nothing.** Its words are the episode's own number, title and parts.

## How it is made

| Step | Command | Code | Format |
|---|---|---|---|
| **The finished film, all in one** | `npm run master -- EPISODE` | `src/film/master.ts`, `timeline.ts` | [The finished film](formats.md#the-finished-film-npm-run-master-327) |
| Render only the scenes | `npm run film -- SCRIPT` | `src/film/`, `src/web/film.ts` | [Films](formats.md#films-npm-run-film-15-332) |
| Render the cards | `npm run film -- cards EPISODE` | `src/scene/cards.ts`, `src/web/cards.ts` | [Cards](formats.md#cards-npm-run-film----cards-episode-card-333) |
| Titles, thumbnails, sources page | `npm run package -- EPISODE OUT` | `src/app/packaging.ts` | [Packaging](formats.md#packaging-titles-thumbnails-and-the-sources-page) |
| Lay the sound under the film | `npm run sound -- mix SCRIPT --onto FILM.mp4` | `src/sound/mix.ts` | [Voice and sound](../voice-and-sound/formats.md#the-mix-and-its-measures-npm-run-sound----mix-script-326) |

## Other features

- **Needs:** [scenes](../scenes/formats.md#scenes-contentscenesidjson) and how [blocks are drawn](../renderer/README.md) (the pictures), [voice and sound](../voice-and-sound/README.md) (what is heard), [episodes](../series-story/formats.md#episodes-contentepisodesidjson) (title, parts, picks), [facts](../facts-and-library/formats.md#facts-contentfactsidjson) and [reviews](../series-story/formats.md#reviews-contentreviewsscriptjson) (the sources page).
- **Used by:** nothing in the studio. What leaves here goes to YouTube and to the [public repository of sources pages](https://github.com/ChrisKre/Hannibal-Quellen).
