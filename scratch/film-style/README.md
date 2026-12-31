# Film style: five looks for the place names film

Prototypes of the innovation workshop of 30 December 2026: [what they showed](../../docs/design/film-style.md). Not part of the studio. They are Python because Blender, which draws the light and the materials, can only be driven in Python.

The scripts work in the folder `/tmp/w`, written into them. Copy this folder there first.

1. In `scratch/data-clips`: `npm install`, `node places.ts`, `node names-prep.ts` (the 89,330 places).
2. In `/tmp/w`: a Python 3.13 environment `v` with `bpy` 5.3.1, `numpy`, `scipy`, `shapely`, `pillow`; the folders `f`, `o` and `seq`.
3. Fonts as `.ttf` in `f/`: `barlow` (Barlow Semi Condensed 600), `elite` (Special Elite), `courier` and `courierb` (Courier Prime), `archivo` (Archivo Black), all from the `@fontsource` packages.
4. `tex.py`, `tex2.py`, `tex3.py` print the papers and the signs.

| File | Draws | Run |
|---|---|---|
| `pw.py`, `paper.py` | The paper world: `a` gate, `b` meeting, `c` map, `d` guess, `e` name cut out | `python pw.py a 0.75 0.9` (scene, size, second); `python pw.py seq a 0 66` for a clip, ten pictures a second |
| `calm.py`, `calm2.py`, `take.py` | The second round: calm paper (`g1`, `g2`, `m1`), paper with dots (`d1` to `d4`), and the one shot from the gate to the country | `python calm2.py g2 0.75`; `python take.py seq 0 200` |
| `night.py`, `take2.py`, `nightgate.py` | The third round, at night: the map in four moods, the one shot (paper first, then lights), the gate with its sign | `python night.py`; `python take2.py base 0 300 1`, then `python take2.py lights 0 300 1`; `python nightgate.py` |
| `film95.py` | The first 95 seconds of the film at night, one function per shot | `python film95.py still 2,10.6` to try; the numbers 0 to 1092 in `order.txt`, then `python film95.py draw 0 1` and `python film95.py finish 0 1` |
| `schild.py` | The world of road signs | `python schild.py a 0.75` |
| `brief.py` | The world of letters | `python brief.py a 0.75` |
| `plakat.py`, `plakatclip.py` | The poster | `python plakat.py abc`; `python plakatclip.py 0 248` |
| `punkte.py`, `punktclip.py` | The world of dots | `python punkte.py abc` first; `python punktclip.py 0 500` |
| `lib.py` | What they share: sheets, people, light, camera, the places | |
| `sound.sh` | Cuts the voice and music for the clips from the present film (`a.mp4`, its first 4 minutes) | |
