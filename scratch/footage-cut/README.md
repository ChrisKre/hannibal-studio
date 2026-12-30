# Footage and sound

Tests of what real pictures, music and noises do for the place names film. **Not part of the studio:** no command uses them. They are written in Python, because Pillow and ffmpeg are all they need; the studio itself stays TypeScript.

```
cd scratch/footage-cut
python3 noises.py NOISES                                            # makes the six noises the studio's library lacks
python3 opening-sound.py VOICE.wav NOISES OUT.wav                   # the sound of the new opening
python3 opening-sound.py VOICE.wav NOISES OUT.wav --bed             # the same without the voice, to measure it
python3 returns-sound.py NOISES PICTURES OUT                        # the five returns to Rüterberg, with their sound
python3 music-samples.py SCENES OUT                                 # five pieces of music under the rough cut, to choose by ear
python3 cut.py RAW SCENE.mp4 OUT --sound                            # scene 11, old picture, with music and noises
python3 cut.py RAW SCENE.mp4 OUT                                    # and a second film, with footage
python3 film-voice.py VOICE.wav VOICE.json OUT                      # the pauses the pictures need, put into the spoken script
python3 film-sound.py VOICE.wav VOICE.json NOISES OUT.wav           # the sound of the whole film after the opening
python3 film-sound.py VOICE.wav VOICE.json NOISES OUT.wav --only 7  # one chapter again
```

The pictures of the opening are drawn in [data-clips](../data-clips/README.md): `node opening-prep.ts`, then `SET=opening node render.ts`. The five returns: `SET=returns node render.ts`.

| File | Holds |
|---|---|
| `mix.py` | Lays beds under a voice; they step back while someone speaks. `LEVEL` brings the quiet recordings to a common height |
| `film-sound.py`, `film-voice.py` | What sounds when in the film, hung on the spoken words; each piece of music is measured and brought to one height. Measured, not yet heard by anyone |
| `opening-sound.py` | What sounds when in the opening |
| `returns-sound.py`, `music-samples.py` | The sound of the returns; the music samples ([what they are for](../../series/explainer/place-names/pictures-and-sound.md)) |
| `noises.py` | A gate, a creak, a clock, a key, a lamp going out, a low breath: all made by the script, so nobody else's rights are in them |
| `shots.json`, `sound.json` | The shots and sounds of scene 11 |
| `sources.json` | Every photo and film: who made it, its licence, its page, its hash |

`RAW` holds the files of `sources.json` under their short names. They are not in git, and neither are the films. **The footage version has not been run yet:** the photo server refused the machine.
