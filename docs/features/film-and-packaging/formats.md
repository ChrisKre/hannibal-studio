# Film and packaging: the exact formats

What this feature is and what holds: [README](README.md). Here are the commands and fields, exactly.

## The finished film: `npm run master` (#327)

`npm run master -- EPISODE [--upload] [--no-picture] [--card] [--workers N] [--size WxH]` makes everything an upload needs. Code: `src/film/master.ts`; the clock, chapters and subtitles pure in `src/film/timeline.ts`.

| | Review cut (as it is) | `--upload` |
|---|---|---|
| Folder | `renders/master/EPISODE-draft/` | `renders/master/EPISODE/` |
| Picture | 1280 × 720 unless said, DRAFT on every frame | 3840 × 2160, no mark |
| When something is missing | Lists it and goes on | Lists it, draws nothing, ends with 1 |

In the folder: the film (H.264, AAC), `untertitel.de.srt`, `beschreibung.txt`, `mix.md` (the sound, measured) and `check.md` (title and thumbnail picked, what is missing, the chapters). `--no-picture` makes all but the film, in about two minutes. It uploads nothing; that stays the owner's step.

- **One clock.** The [cards](#cards-npm-run-film----cards-episode-card-333) are put into the script's clock, and picture, sound, subtitles and chapters all follow it. The title card comes after the cold open, a chapter card before each part the script tells, the end screen after the last beat.
- **Where a part starts** says its first section in [`content/music/SCRIPT.json`](../voice-and-sound/formats.md#music-per-part-contentmusicscriptjson-325). A part without one gets no card and no chapter, and `check.md` names it.
- **Sound under a card.** The title card brings the next part's music; under a chapter card the last part's plays on, because many tracks begin too softly for four seconds. Voice and single sounds wait, ambience runs through. The mix is measured with the cards in it.
- **Subtitles** take the script's words and the seconds at which each sentence is heard: at most two lines of 42 characters. A long sentence is split, each piece as long as its share of the letters, so inside a sentence the times are reckoned, not heard.
- **Chapters** are the parts' titles, the first at 00:00. `check.md` says when [YouTube's rules](https://support.google.com/youtube/answer/9884579) are broken (at least three, each 10 s or longer).
- **The description** holds the episode's question, the line to the sources page, the chapters, and the credit of every sound that is heard, of the voice, and of the data under every map that is seen.
- **`--upload` asks for:** no draft scene; the episode `locked` by the owner and all that [status](../series-story/formats.md#episodes-contentepisodesidjson) needs; every element and sound released; a licence for every sound; no placeholder; the final voice; nothing left to fix in the [mix](../voice-and-sound/formats.md#the-mix-and-its-measures-npm-run-sound----mix-script-326), also once encoded; a sources page that is public and no draft.

## Films: `npm run film` (#15, #332)

`npm run film -- SCRIPT [--from S] [--to S] [--size 3840x2160] [--fps 30] [--workers N] [--chunk FRAMES] [--out FILE] [--card]` renders the film of a script into `renders/films/` (outside git), silent, at 4K and 30 frames a second unless said, in the [block style](../renderer/README.md). Code: `src/film/` (cut and chunks pure in `cut.ts`, the runner in `film.ts`), the page `src/web/film.ts`.

- **The cut.** The scenes that tell the script (`"script"`) are cut by their `on_screen` spans; the one scene without spans fills the rest. Overlapping spans, a gap no scene fills, or two scenes without spans are refused. Frame `i` shows second `i / fps` of the script's clock.
- **Chunks.** Runs of frames of one scene, cut at every change of scene and every `--chunk` frames (300 unless said) counted from the film's first frame. They follow from the scenes and the frame rate only, never from `--workers`.
- **Workers.** Each worker is one headless Chrome (GPU off, the rendering flags of AGENTS.md) that asks for a chunk, draws its frames from the scene file and the second alone, and sends each frame out as a Blob of raw pixels; its encoder (ffmpeg, libx264, one thread, fixed settings, bt709, a key frame at the chunk's start) writes the chunk. Workers take the chunks of one scene in a row, so a page paints a stage as seldom as it can.
- **Join.** The chunks are joined in film order without encoding again (ffmpeg's concat, `-c copy`). No frame is dropped or doubled at a border, and the frames on both sides are the ones a single run encodes, so a border cannot show.
- **The same bytes.** One worker and eight give the same file on the same setup (`tests/film.test.ts` renders with one and three).
- **DRAFT.** While a scene of the cut is a `draft`, every frame carries a red DRAFT mark at the top right. What else keeps a film from YouTube is checked by [`master`](#the-finished-film-npm-run-master-327), not here.
- **`--card` draws with the machine's graphics card** ([decisions](../../decisions.md#voice-sound-and-film)). It is the way to render a long film in 4K. Without it the same command gives the same `sha256` every time; with it a pixel may differ now and then by one step of 255, and then the `sha256` differs too. `drawn_by` in the report says what drew.
- **The report.** `FILM.report.json` beside the film: the shots, frames, chunks, workers, wall time, seconds of rendering per minute of film, the machine (cores, memory, Chrome, ffmpeg) and the film's sha256.

## Cards: `npm run film -- cards EPISODE [CARD…]` (#333)

Every episode opens and ends the same way, made from its episode file and the series' settings alone (`src/scene/cards.ts`, drawn by `src/web/cards.ts`). A card is a page of one medieval book, the scorched chronicle: the scenes' renderer draws the map in blocks, and `src/kits/book/` lays the page over it (`relief.ts` letters, spears, thorns and shields; `shader.ts` skin, ink, candle and fire; `pages.ts` where everything stands). It claims nothing: the words are the episode's own number, title and part titles, the spears and shields are ornament. Cards are laid out for 16:9.

| Card | Length | What it shows |
|---|---|---|
| `title` | 8 s | The map fills the picture; a burnt page closes in round it, spears fly in and frame it, then the shield, the series' name, "Folge N" and the title. From second 6 on a fire eats the page from the place where the story begins, and the camera goes down to it |
| `chapter-PART` | 4 s | "Kapitel N" and the part's title over a spear; beside them the land in ink, into which the colours run. For every part but the cold open and the title |
| `end` | 20 s | "Nächste Folge" and the next episode's title (by `number` in `content/episodes/`); the boxes YouTube's end-screen elements take stay free, two videos in the frame of spears, subscribe in the ring at the lower left (`END_FREE`: our layout, placed by hand in YouTube Studio) |

- **What the map shows:** how things stood in the story, by its [events](../facts-and-library/formats.md#what-an-event-changes) and their facts (`standsOf` in `src/scene/cards.ts`). The title and the chapters show the moment right before the first of the episode's `events` within its `span`, so that a title gives nothing away; the end screen the moment after the last one. An event the episode only looks back or ahead to lies outside the span and does not count. Nobody writes a year on an episode: a wrong map is corrected at the event.
- **What a series says**: its motif, side and map, in `cards` of its [`data/series.json`](../shared-studio/README.md#settings-of-a-series). A series without it has no cards, and the command says so.
- **What an episode may say**, each optional: `"opens": { "look": [x, y], "width_km": 430 }`, the land its title opens and its chapters show, in metres on the cards' stage; on a part `"opens"` for a chapter's own land, and `"page": "black"` for gold on black. The black page is for a part that tells of a night, a death or the fall of a city, and for nothing else.

Each card goes to `renders/films/cards-EPISODE/CARD.mp4` with its report. [`master`](#the-finished-film-npm-run-master-327) places them between the shots.

## Pages inside a scene (`leaves`, #773)

For a sentence or two the picture of a scene turns into a page of the book and back into the map. A scene file lists them in `leaves`; `src/kits/book/index.ts` says what is allowed, `leaves.ts` has the layouts, `src/web/leaves.ts` draws them. In the editor they stand in the timeline, in the evidence lens and in the list of things; they are written by the agent's tools (`add` to `leaves`), not by a click yet.

```json
"leaves": [{ "id": "heer", "page": "numbers", "from": "am-ebro", "to": "am-ebro.end", "words": "Hannibals Heer", "note": "Mann", "source": "Polybius",
  "lines": [{ "words": "am Ebro", "number": 102000, "facts": ["…"] }, { "words": "an der Rhône", "number": 46000, "facts": ["…"] }] }]
```

| `page` | For | Needs | May have | Comes and goes by |
|---|---|---|---|---|
| `question` | The question the story now asks | `words` | | `leaf` |
| `year` | A jump in time; the years beside it stand on a spear | `number`, the year BC | `words`: "Ein Jahr vorher" | `leaf` |
| `person` | Who comes in; drawn in ink, then in colour | `who`: one leader of the series; `words`, the name | `note` | `leaf` |
| `opponents` | Two who meet | `who`: two leaders | | `blade` |
| `scene` | The running picture in a frame of spears | `words` under it | | `ink` |
| `source` | Who says so | `words`, `source`, a fact | | `leaf` |
| `tellings` | Two tellings that disagree | `words`; two `lines` with `words`, `source`, facts, and in `note` how sure it is | | `leaf` |
| `plan` | What somebody means to do, fears or believes: only drawn, never in colour | `words` at its goal, `way` (two places or more), a fact, and in `assume` what of the way no source gives | `note` | `ink` |
| `numbers` | Two to four numbers as rows of spears | `words`; `lines` with `words`, `number`, facts; `note`: what is counted | `source` | `leaf` |
| `thing` | The picture explained | `words`; one to three `lines` with `words`, `on` (a place) and `note` | `note` | `ink` |
| `outcome` | How it ended, with the broken disc of a side | `words` | `note` | `fire` |
| `turn` | No page: the way from the picture just before `from` to the picture now, for a jump of the camera; 0.4 to 3 s | | | `fire` |

- **Every page** also takes `of` (the side whose shield and spears it carries), `skin` (`"black"` for a night, a death or the fall of a city), and `in` and `out`, its ways if not its kind's own. **The ways mean something:** `fire` another place, `leaf` a turned page and another time, `ink` something only drawn, `blade` a battle.
- **Time.** A way takes 1.1 s, so a page needs at least 3.2 s; what lies on it is written while it comes.
- **Who has no portrait** is shown by the shield of their side. One spear stands for 1, 2 or 5 with noughts, so that no row needs more than 22; the page says for how many.
- **Checked** (`npm run check`): facts or `assume` behind every page but `question` and `turn`; facts behind each telling and number, and the number in one of them; leaders the series knows; one page at a time; the camera stands still under a `plan` and a `thing`. A sign or a text under a page is a warning.
- **Pictures that are not 16:9** show the page in the middle, dark round it. Ways between two scenes of a film are not built.
- **Not the same as `pages`:** those turn [a piece of the land](../effects/README.md#a-page) into parchment while the scene goes on, and are the rule for a plan, a fear or a memory. The `plan` here is for a map with nobody on it, only a way.

## Packaging: titles, thumbnails and the sources page

Built in [#335](https://github.com/ChrisKre/hannibal-studio/issues/335) ([decisions](../../decisions.md)). An episode file may hold `packaging`: what a viewer sees before and beside the film.

```json
"packaging": {
  "titles": [{ "id": "a", "text": "37 Elefanten, ein Fluss voller Feinde", "facts": ["elephants-thirty-seven"], "why": "…" }],
  "thumbnails": [{ "id": "a", "scene": "rhone-am-fluss", "at": 458, "light": "golden", "focus": [0.5, 0.5], "zoom": 2, "words": "37 Elefanten", "line": "über die Rhône", "facts": ["elephants-thirty-seven"], "why": "…" }],
  "picked": { "title": "a", "thumbnail": "b" },
  "sources_url": "https://…"
}
```

- **Three of each** for the owner to pick from (a warning otherwise). The agent writes the options; `picked` records the owner's pick when he says it.
- **A title and a thumbnail's words are claims.** Each names its `facts`, or sets `without_fact` to `question` or `label`, like a beat. A disputed fact is a warning: a title cannot say that the sources disagree. A title over 100 characters is an error (YouTube's limit), over 60 a warning (what search shows). A thumbnail with more than four words is a warning.
- **A thumbnail** is the scene's still at `at` seconds in the film's look (`light` optional), cropped around `focus` (fractions of the picture) by `zoom` (1 to 4), with `words` in gold Cinzel and an optional smaller `line`. 1280×720, drawn in headless Chrome like every still.
- **`npm run package -- EPISODE OUT`** writes the options sheet `index.html` with `thumbnails/ID.png` (big and at phone size), the sources page `quellen/index.html` and `beschreibung-quellen.txt`, the line the [description](#the-finished-film-npm-run-master-327) carries (`sourcesLine` in `src/app/packaging.ts`). `--no-thumbnails` skips Chrome. It refuses while the packaging fails the check.
- **The sources page** is public and German: each beat's sentences as spoken, then the facts they rest on, each with its citations. A **free text** is cited with author, passage and translator, linked to its edition, and the fact's supporting words are quoted. **The owner's books** are cited by author, title, year and page, never quoted: the fact's claim stands as the channel's paraphrase, and where the library is visible a claim that copies ten or more words of its page is left out and named. Beats without facts are marked (`guess` as Vermutung, question, transition, label), a disputed fact and a beat that says the sources disagree are marked. The page carries an **ENTWURF** banner while the fact-checker's review is missing or lapsed, a sentence is not fully supported, a fact is unverified, or the owner's books could not be compared with their pages. The page lives on GitHub Pages, from a small public repository of its own (decided 15 Dec, [decisions](../../decisions.md)); `sources_url` is set when the episode's page is published there.
