# Round 3 of the lab: witnesses, shadows and a war that runs backwards

**Answered.** The owner on 30 December 2026: "I like all the ideas. However the animations are not good yet." The Hannibal project makes the pictures itself: issues #877 (witnesses), #878 (shadow) and #879 (backwards), each with what the lab would draw differently. The clips show the thought and are no model for the look; the lab makes no further version. The ideas came out of the gaps in the series plan and the timeline. The list of all ideas is [ideas](ideas.md).

| Idea | Serves | Effort (guess) | Recommended |
|---|---|---|---|
| [Put out the witnesses](#put-out-the-witnesses) | Episode 24 `lacinium`, beats `lacinium-altar` to `lacinium-schwur` | S to M | Build it |
| [What is not certain casts no shadow](#what-is-not-certain-casts-no-shadow) | Episode 11 `nach-cannae`, beats `auftakt-maharbal` to `marsch-dagegen`; then 13, 27, 29 | S close up, open for the map | Explore further |
| [The war runs backwards](#the-war-runs-backwards) | Episode 15 `die-scipionen-fallen`, beat `rhone-heer` | S to M | Build it with that episode |

## Put out the witnesses

![401 events; without Livy; the cape; the gravestone](evidence/witness.jpg)

- **In one sentence:** every event of the war is a light on the map; take away Livy, then Polybius, and the land goes dark until only the cape remains where Hannibal had his numbers cast in bronze.
- **What was counted,** in our own files on 30 December: 401 events from 218 to 201 BC rest on an ancient writer (18 more only on modern books). Without Livy 164 are left, without Polybius 2, for which we also cite Appian or Strabo, then none.
- **It counts our collection, not antiquity.** We cite Appian in only a few facts and Cassius Dio in none, and an event that only Livy tells in our files may stand in Polybius too. Livy also used Polybius, so the two are not independent. A film must say "in our collection" or have the count checked.
- **What holds:** the tablet and its numbers (`lacinium-bronze-tablet`, `army-reaches-italy`), the altar (`lacinium-altar-livy`). The treaty with Philip is the only text of Hannibal's that survives, through Polybius (`hoyos-treaty-only-text-by-hannibal`).
- **Unproven:** of the 401 events 167 are placed on the map, 28 of them only roughly in their land; the others stand only in the row of years. Lights in Spain, Sicily and Africa are scattered by hand.
- **It touches a sentence of ours.** Episode 17, beat `urteil-larth`, says of the Etruscan Felsnas Larth that he stood "an Hannibals Seite" and "mit Hannibal gekämpft hat". That is the reading of Hoyos (`hoyos-felsnas-larth-the-etruscan`). [Another scholar's note](https://greekinitaly.wordpress.com/2016/04/29/did-what-with-hannibal/) says that nobody knows for certain what the two verbs mean, or on which side he fought. The clip says only that the name stands there. Research should look at it; nothing was changed.
- **New?** One short search found no film that takes its sources away one by one. That is a search, not proof.

## What is not certain casts no shadow

![Maharbal with and without his shadow; the march that never happened](evidence/shadow.jpg)

- **In one sentence:** in the low sun everything throws a long shadow; what is doubted, planned or never happened throws none, and when the narrator says "wahrscheinlich erfunden" the shadow draws in.
- **The gap it fills:** a dashed line is what somebody means to do ([campaign map](../features/campaign-map/README.md)), and the open idea `stimmt-das` of the series plan looks for a sign for doubted stories. This would be one that needs no plate and no word.
- **What the test showed:** close up it is plain at once. On the wide map it hardly shows: the army that never marched looks like any other until one is told. There it needs a second sign, or larger shadows.
- **Unproven:** whether a viewer understands it without being told; it may need one sentence in the first episode that uses it. Every picture would have to keep the rule, also at night, in fog and under a dull sky, where nothing has a shadow.
- **What holds:** the talk is Livy's and probably made up, 400 km and three weeks are in the script of episode 11 (`marsch-wahl`, `marsch-dafuer`). The road in the clip, by Beneventum and Capua, is invented, and so is the order of the men.
- **The figures are stand-ins** from the troop trial, not a proposal for their look.

## The war runs backwards

![211 back to 218, then the same years seen from Spain](evidence/rewind.jpg)

- **In one sentence:** episode 15 has to go back seven years; the map runs backwards, cities and lands change back, Hannibal goes backwards over the Alps, and at the Rhône the same years start again, this time seen from Spain.
- **Why a viewer would care:** he has lived through eleven episodes and sees them pass in ten seconds. Then he understands that Spain and Italy were one war at the same time, which we tell one after the other.
- **What holds:** lands and cities change by the events of the map over time; Hannibal's stations are the events that have him there.
- **Unproven:** the lines between the stations are drawn, not known. The brothers' ways, and the place in the south where they fell, are drawn by hand. Livy puts their death in 212, Goldsworthy rather in 211, as the clip does; Saguntum was freed between 214 and 212. Side by side in one year is therefore partly a choice.
- **New?** Running a map backwards is an old trick. New would be that the same data then tells the other side.

## Licence and cost

Nothing was bought and nothing sent out. Heights: Terrain Tiles, free with credits. Places: Pleiades, CC BY 3.0. Voice: Thorsten, CC0. The clips have no noises yet, and no one has listened to them: an agent cannot hear.

## How to make the clips again

Python needs `numpy scipy pillow opencv-python-headless`; the pages need `npm ci` and Playwright. WORK is an empty folder outside git.

```
cd WORK && mkdir ter sh && LAB=…/scratch/lab
python $LAB/west/get.py 7 -11.5 33 20 48 && python $LAB/west/get.py 9 11.3 40 17.4 43.2
python $LAB/west/base.py ter base.npz && node $LAB/west/prep.ts west.json          # prep prints the counts
node $LAB/say.ts VOICE.wav 46 "0.8|…"                                              # the words and their seconds: scratch/lab/west/say.txt
python $LAB/witness/clip.py base.npz west.json VOICE.wav witness.mp4
python $LAB/rewind/clip.py base.npz west.json …/data/portraits VOICE.wav rewind.mp4
python $LAB/shadow/land.py ter sh && node $LAB/shadow/site.ts sh && NODE_PATH=$(npm root -g) node $LAB/film.mjs sh shadow.mp4 34.4
```

The finished clips, with the voice, lie in the lab project's files, `lab/2026-12-30/round-3/`.
