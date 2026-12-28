# Voice and sound

**The studio speaks the script, lays sounds and music under it, mixes them and measures the result. The owner listens and picks.**

| | |
|---|---|
| **State** | Built, and used for the Rhône half of episode 4. One measure is outside its target ([evidence](evidence/README.md)) |
| **Still open** | [proposal.md](proposal.md): the final voice and pace, how loud the sounds are, nothing released by ear yet |
| **Decided in** | [decisions](../../decisions.md): 5, 6 and 15 December 2026 |

## What you hear

1. **The voice.** A German computer voice reads each beat of the script: Thorsten (hoch), the owner's pick of 16 December, for now. Its licence allows videos that earn money.
2. **Sounds.** Things on the map bring their own: boats row, horses swim, a fight clashes. The agent adds or silences single ones. It stays sparse on purpose.
3. **Music.** One mood per part of the episode, with two or three tracks to choose from. It changes only between parts or at a marked moment.
4. **The mix.** Code sets the levels: the music steps back under every sentence, and the whole film is as loud as YouTube plays it.

## What you do

| When | You | Where |
|---|---|---|
| Once for the channel | Pick the voice | Done, provisionally |
| Per episode | Pick a music take for each part. The first take plays until you do | Episode pages, Storyboard tab, "Listen" |
| Whenever something sounds wrong | Comment at that second | The same place |
| Once per sound | Release it, after listening | `npm run release -- sound:ID` in your own terminal |

None of this is one of the four [yeses](../../workflow.md#the-owners-four-yeses-per-episode). You hear the result with **Yes 3, the Film**.

## Rules

- **Every sound has a licence that allows videos that earn money**, with its source recorded. The check refuses it otherwise.
- **Music is free music for now** (CC0, public domain, CC BY), with the credit in the video's description.
- **A sound claims nothing.** One that suggests something no source says, such as a battle horn, is a gesture and says why it is there.
- **Every word must be understood**: music at least 15 LU under the voice, music and sounds together at least 10.
- **No sound starts inside a word.**
- **The same files give the same mix** on the same setup, byte for byte.

## How it is made

| Step | Command | Code | Files |
|---|---|---|---|
| Speak the script | `npm run voice -- beats SCRIPT` | `src/voice/` | [Narration](formats.md#narration-contentvoice-and-contentpronunciationjson) |
| Find and record sounds | `npm run sounds` | `src/sound/catalogue.ts` | [Sounds](formats.md#sounds-contentsoundsidjson) |
| Place sounds in a scene | `npm run sound -- cues SCENE` | `src/sound/cues.ts` | [Sound cues](formats.md#sound-cues-in-a-scene) |
| Choose the music | `npm run sound -- music SCRIPT` | `src/sound/music.ts` | [Music per part](formats.md#music-per-part-contentmusicscriptjson-325) |
| Mix and measure | `npm run sound -- mix SCRIPT` | `src/sound/mix.ts`, `measure.ts` | [The mix](formats.md#the-mix-and-its-measures-npm-run-sound----mix-script-326) |
| Listen while editing | `npm run studio`, `npm run preview` | `src/sound/plan.ts`, `render.ts` | [In the editor](formats.md#sound-while-editing-and-in-review-334-328) |

## Other features

- **Needs:** [scripts](../series-story/formats.md#scripts-contentscriptsidjson) (what is said), [scenes](../scenes/formats.md#scenes-contentscenesidjson) (what moves, and so sounds), [episodes](../series-story/formats.md#episodes-contentepisodesidjson) (parts, and the music picks).
- **Used by:** [scenes](../scenes/formats.md#scenes-contentscenesidjson) that take their beat lengths from the voice, the [film](../film-and-packaging/formats.md#films-npm-run-film-15-332), the [Episode pages](../episode-pages/formats.md#episode-pages).
