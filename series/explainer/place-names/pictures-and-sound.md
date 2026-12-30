# Pictures and sound for the whole film

The owner watched the [new opening](openings.md) on 30 December 2026 and decided: the whole film is rebuilt like it. Music and noises everywhere, full pictures instead of a text column beside a map, real photos where the film names a person or place; the maps stay, they carry the proof ([#757](https://github.com/ChrisKre/hannibal-studio/issues/757)). Why the rough cut felt like a presentation: [footage and sound](../knowledge/footage-and-sound.md).

**State:** the scenes are drawn on version 2 of the script (`content/scripts/place-names-b.json` in this series), which the owner approved on 30 December 2026: 21:49 minutes with the pauses. The film is in the project files, `episode-1/film/`. **Open:** the owner has not judged the music or the whole film; the photos are missing, so drawn pictures stand in their places.

## The film

Drawn in ten parts on the spoken words, so that one part can be made again alone ([how](../../../scratch/data-clips/README.md)). Its sound is written cue by cue on the same words ([how](../../../scratch/footage-cut/README.md)).

| Second | Part | Drawn in |
|---|---|---|
| 0 | The opening: the night in Rüterberg | `opening.ts` |
| 95 | The secret letter, then the map of -ow and -itz, then the track in the snow | `film-letter.ts`, `film-maps.ts` |
| 261 | What a name says: Böhlitz, the beaver, two villages in one valley | `film-names.ts` |
| 441 | The attack on the names | `film-names.ts`, `film-maps.ts` |
| 563 | How a village loses its name; who said no | `film-council.ts` |
| 873 | After the war: what comes back, and who renames now | `film-after.ts` |
| 1025 | The fence | `film-after.ts`, `returns.ts` |
| 1099 | The finale: the sheet of paper, the vote, the gate | `film-end.ts` |
| 1196 | The ending, with the only daybreak of the film | `film-end.ts` |

**Places kept for a real picture:** the refugees of 1945, Grotewohl in 1953, the soldiers' sign at the fence, Rasenberger with the flag (May 1990), the open border (November 1989), the town sign of the Dorfrepublik, the car with the Chemnitz sticker, the signs of today. In the code they are marked "Marked place".

**The papers in the film are no facsimiles.** The form, the sheet of the meeting and the letters are drawn; on them stand only words the narrator says or the script quotes.

## How a scene is built

- **The picture fills the frame.** Words stand on it only for a name, a year, a number, or a short quotation that is read out.
- **Something happens in every shot,** and a shot lasts 3 to 8 seconds. A map may stay longer while it changes.
- **A map comes when it proves something,** and it comes out of a picture: the lamps of a village become lights in the country.
- **People are dark shapes against light,** with coats, caps and hands. The pawns are out.
- **Drawn is said once,** at the start of the film; a real photo carries place, year and maker.
- **The film holds its breath** a few times, long: 6 seconds when the fence closes, 6 when the border opens, 4 at the last sign. Elsewhere 2 to 4 at a turn.

## Rüterberg comes back

Five drawn pictures of one place, between the parts of the film, each with its own sound (`episode-1/footage-test/rueterberg-returns/` in the project files; drawn by `scratch/data-clips/returns.ts`). They run without speech or under it.

| Picture | Seconds | What happens |
|---|---|---|
| `schild-jahre` | 12 | The plate "Wendisch Wehningen" falls off its post, "Rüterberg" comes, snow and rust pass over it, 1938 to 1989 |
| `zaun-1967` | 10 | At dusk the fence falls into place, field by field, and the last gap is a gate |
| `grenze-jahre` | 25 | One view, four years: posts in 1945, low wire and a family that leaves in 1952, the high fence in 1967, heavier posts in 1988. For version 2 of the script; its years rest on that script's facts |
| `kontrolle` | 9 | A torch, a card, a gate that opens just wide enough |
| `morgen` | 9 | First light: the gate opens and somebody walks out |

They show no real place as it looked: the village, the fence and the gate are drawn after no photo.

## Music

All by Kevin MacLeod, CC BY 4.0: free in a published film, with a credit in the description. The entries with source and hash are in `content/sounds/`, as proposals. Chosen by description and measured level. **Nobody has listened yet;** five samples of 20 seconds under the film's voice: `episode-1/footage-test/music-samples.mp4`.

| Part of the film | Piece | Why |
|---|---|---|
| Night, fence, danger | Interloper | Carries the opening already; its return says "back to Rüterberg" |
| The map asks, lights go on | River of Io | A steady pulse, a question under way |
| Counting and testing | Invariance | Ticks, without drama |
| Old names, the people in them | Teller of the Tales | Lute and guitar, older than the rest |
| Names are taken away, people lose a home | Lost Time | Low strings alone |
| Gate open, a name stays | Immersed | Piano, the first calm of the film |

A piece stays with its meaning, wherever it returns. It stops before each big turn, so the silence is heard. Dark Times and The Descent lie under the orders. The credit stands in the last picture of the film too.

## Noises

Each stands for one thing and always the same: the **gate** for being shut in, the **lamp going out** for a name that is gone, the **typewriter** for an order, the **clock** for not knowing what comes, **wind** for the sign on the road, the **river** for Rüterberg.

## Real photos and film

| Where | Picture | Licence | To mind |
|---|---|---|---|
| The Sorbs | "Wendinnen in Tracht", Burg, March 1931; "Wenden-Hochzeit", April 1931 (Federal Archive) | CC BY-SA 3.0 de | 800 pixels wide |
| The Sorbs today | Town sign of Bautzen in two languages, 2006 | Public domain | 992 pixels wide |
| Nowawes | Paper seal of the parish council, between 1850 and 1923 | Public domain | 270 pixels wide: small in the picture |
| Karl-Marx-Stadt | Car with "ICH BIN EIN CHEMNITZER", 10 April 1990 | CC BY-SA 3.0 de | |
| 9 November 1989 | Film of the open border, Selmsdorf and Lübeck-Schlutup | CC BY 3.0 | Not Rüterberg: say so. Not seen yet |
| Rüterberg | Hans Rasenberger with the flag, and the signs at the gate, May 1990 | CC BY-SA 3.0 de | The flag gives the ending away: crop it before the finale |
| Rüterberg | Remains of fence and tower, 2007 and 2008 | CC BY and CC BY-SA | Say the year |

Nothing of this is downloaded yet. Not found free: Emil Stürtz, a sign being changed in 1937, the town signs of Bötzow and Freienhufen, the Dobristroher Straße. These are drawn.
