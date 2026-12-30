# Animation workshop

Hannibal as formulas, in three films ([what it showed](../../../docs/lab/animation.md)). Throw-away code: no command of the studio uses it.

| File | What it does |
|---|---|
| `sculpt.py` | The round Hannibal of the first film. The face is sculpted anew for each frame from numbers such as `jaw`, `brow_l`, `lid_l` |
| `sneeze.py` | **Film 1.** The table `K` is the acting: what each part of the face does at which second. Crest, cheek guards and helmet follow by springs |
| `stage.py`, `light.py` | Blender: materials, crest, lamps, sky, the real Alps behind him |
| `figure.py` | The tall Hannibal of the second film, part by part |
| `cloth.py` | The cloak: a net of threads in the wind |
| `cel.py` | Flat colours, shadow tones and ink for any mesh, by rays on the processor |
| `land.py` | The Alps from the measured heights, and the clouds |
| `anime.py` | **Film 2.** Four shots, one function each |
| `drawn.py`, `hannibal_face.py` | **Film 3.** The drawn close shot: pen, cloth, blade and light; and the face itself |
| `video_model.py`, `prompts/` | The same two scenes for Google's video model. It keeps a ledger and stops at the owner's $5. Not run yet: the account has no credit |

```
pip install bpy==5.3.1 numpy scipy scikit-image pillow tifffile imagecodecs embreex numba skia-python
# tiles N45 E006 and E007 from https://copernicus-dem-30m.s3.amazonaws.com, saved as 006.tif and 007.tif in LAB_DEM (default /tmp/dem)
python sneeze.py 0 268 1 OUT 1280 16      # first frame, last, step, folder, width, samples
python anime.py 0 264 1 OUT 1280          # LAB_CACHE keeps cloth, clouds and land
python drawn.py 0 216 1 OUT
ffmpeg -framerate 24 -i OUT/%04d.png -c:v libx264 -crf 18 -pix_fmt yuv420p film.mp4
```

Start several with another first frame and the same step to share the work among processors. The finished films lie in the lab project's files, `lab/2026-12-30/animation/`.
