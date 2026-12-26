# Design topic: close-ups composed by hand

**Status: open.** Nothing here is decided. Tracked by the discussion issue [#167](https://github.com/ChrisKre/hannibal-studio/issues/167). The owner raised it on 7 December 2026, when he accepted the Rhône and crossing stages ([#32](https://github.com/ChrisKre/hannibal-studio/issues/32)).

**Since 26 December 2026** the film's ground is 3D ([block style](../style.md#the-block-style), decided, not built), and the trial drew rafts and swimming horses on the measured ground at a close distance ([block-renderer-trial](block-renderer-trial.md)). Whether hand-made sets are still needed should be asked again with the real renderer.

## The idea

Some scenes are so close that the map's coordinates stop helping: a few rafts on the river, elephants on a pontoon, horsemen swimming beside boats, a camp's gate. At that scale the measured ground (20 m a cell on the closest stage, and a river line good only to about a cell) has nothing true to say, and no source places anything to the metre. Such a scene could be **composed by hand**, on a small drawn set, instead of being placed on the stage in real coordinates.

## Is it possible?

Yes, and the format already points that way. Today a scene names a `stage` and puts everything at stage metres `[east, north]` or along a route. The old build had a second vocabulary for small things placed singly or by rule ([scenes](../scenes.md#what-can-stand-there): `ground` river/track/field, `plants`, `buildings`, `units` with `front_m` and `depth_m`, and `move`, `turn`, `form`, `become`). A hand-made close-up is that vocabulary on a set of its own.

A sketch of how it could fit, not built:

```json
{
  "format": 1, "script": "rhone-uebergang",
  "set": {
    "kind": "drawn", "width_m": 600, "height_m": 340,
    "anchor": { "stage": "rhone-crossing", "mark": "crossing", "why": "the studio's reckoned stretch, not a place a source names" },
    "ground": [{ "kind": "river", "path": [[0, 140], [600, 180]], "width_m": 200, "basis": "illustration" }]
  },
  "camera": [{ "at": "flosse", "look": [300, 170], "width_m": 400 }],
  "groups": [{ "id": "rafts", "kind": "boats", "count": 6, "basis": "source", "facts": ["…"] }]
}
```

- **`set` instead of `stage`.** A small rectangle in its own metres, with no heights from data. Its ground is drawn from the same painted look (water, bank, meadow), so a cut from the stage to the set does not change style.
- **`anchor`** says where on a real stage the set stands, so a scene can zoom in on the stage and cut or blend into the set, the way the campaign map already hands over to the Rhône stage (a cut or blend between two pictures). The anchor carries the stage's own grade (`reckoned`, `chosen`) and does not make the place any more certain.
- **Everything on a set is a picture, not a measurement.** The set as a whole is `illustration`; the river's width, the banks and the layout of the boats are choices. What the viewer reads as a claim (elephants on rafts, men swimming, the far bank held by enemies) still names facts, exactly as on a stage. This keeps the owner's rule: every unsupported choice is written down.

## Open questions

| Question | Options | Settled by |
|---|---|---|
| Is a set a kind of stage (Map lane) or part of the scene file (Scene lane)? | A `data/map/` set built by Map · drawn inside the scene | Owner |
| How is the cut from map to set shown? | Hard cut · blend · a framed inset ("Nahaufnahme") that says it is a picture | Owner, from stills |
| How is the set marked as an illustration on screen? | A frame or paper edge · a small caption · nothing, because the look already says it | Owner; touches [#145](https://github.com/ChrisKre/hannibal-studio/issues/145) |
| Which small signs are needed first? | Rafts, boats, elephants, horses swimming, a bank, reeds | The first close-up a script needs (the Rhône crossing, ep 4) |
| Can a set be reused? | One set per kind of place (a river crossing, a pass, a camp) with parameters | After two close-ups exist |

## Findings

- 7 Dec 2026: the crossing stage (`rhone-crossing`, 20 m a cell) is good from pictures about 25 km wide ([map](../map.md#the-campaign-stage)). The rafts and elephants of the crossing (Polybius 3.46) are a few hundred metres across, far below that.
