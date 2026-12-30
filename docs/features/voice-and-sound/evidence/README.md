# Voice and sound: evidence

Made on 27 December 2026 from commit `f301841`, on the whole Rhône half of episode 4 (9 minutes 14 seconds, 44 beats, 118 sentences), in the cloud container. No placeholder is left: every track is a real voice, sound or piece of music.

**Result: seven of eight measures are within their target, one is not.** The limiter, which holds the loudest peaks down, works at most 6.72 dB deep where 6 are allowed, near 7:15 ([#516](https://github.com/ChrisKre/hannibal-studio/issues/516)).

| Measure | Target | Measured | |
|---|---|---|---|
| Loudness of the whole film | −14 ± 1 LUFS, as YouTube plays it | −14.05 | ✔ |
| Highest peak | under −2.5 dBTP | −2.6 | ✔ |
| How deep the limiter works | at most 6 dB | 6.72 | **✘** |
| Music under the voice, every sentence | at least 15 LU | lowest 15.61 | ✔ |
| Music and sounds under the voice | at least 10 LU | lowest 10.25 | ✔ |
| Silences nobody planned | none over 1 s | 0 | ✔ |
| Clipping | none | 0 | ✔ |
| Sounds that start inside a word | none | 0 | ✔ |

![Each sentence of the Rhône half as a dot: music, and music with sounds, lie under the voice by more than the least allowed](under-the-voice.svg)

*Each dot is a sentence. Above the red line the words are clear of music and sounds.*

**What this does not show:** whether it sounds good. That takes ears, and nobody has written down having listened to the single sounds.

## Make it again

```
npm run voice -- beats rhone-uebergang-d --speed 0.62      # 2 minutes, downloads the voice once
npm run sound -- mix rhone-uebergang-d        # 1.5 minutes
node docs/features/voice-and-sound/evidence/draw.ts renders/mix/rhone-uebergang-d/report.json
```

Make it again when the voice, `src/sound/`, `src/voice/`, or the script, scenes or music of the Rhône half change. The numbers above are copied by hand from the mix of the script before, `rhone-uebergang-b` (deleted 30 Dec 2026). Nothing warns yet when this page is out of date.

## Tests

`npm test` runs 41 tests of this feature on invented scripts and sounds, all passed: `tests/voice`, `sounds`, `cues`, `music`, `sound`, `mix` and `preview-sound` (`.test.ts`). `mix` renders the same mix twice and compares the bytes.
