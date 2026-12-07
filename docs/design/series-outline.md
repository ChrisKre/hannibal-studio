# Design topic: the series outline (#107)

**Status: open, a draft for the owner.** Nothing here is decided. The owner changes, merges, renames and reorders episodes; the choices are his ([decisions](../decisions.md), 7 December 2026, on #100). The episode files in `content/episodes/` (status `outline`) are this draft in the format of #112; this page is written from them.

## How it was made

The owner asked that the screenwriter work from **events, not loose facts**. So the outline rests on a campaign skeleton first:

1. **Sources.** Polybius (Shuckburgh and the Greek: 3.9–3.118 and passages of books 7–11, 14 and 15) and Livy (Spillan and the Latin: book 21 whole and passages of books 22–30; Spillan 39.50–52) were added to the free library. Paton (LacusCurtius) still cannot be reached from the cloud.
2. **Facts.** 59 new facts, one or two for each turn of the war, each with the shortest exact words. All are `compared`. The fact-verifier judged them in four rounds; 58 are supported, one (`generals-meet`) is partly supported because its hook says "before the battle". Most first-round `partly` verdicts were hooks that said more than the passage ("the worst day in Rome's history"); the hooks were narrowed. Those facts now carry `doubted`, so they count as questionable before a release.
3. **Events.** 47 new events from the oath (about 237) to Hannibal's death (about 183), each with who, where (stated where a passage names the place, else guessed) and a **guessed** year. All 47 places and times were judged by the verifier and are supported. The 31 Alps events from #106 sit inside this chain.
4. **Episodes.** 30 episodes (31 in v1; the Rhône and the Alps merged on 7 December) as spans of that timeline, each with one viewer question, its events, the threads it moves, the setups it plants and the callbacks it pays off, and the gaps where the library has no facts yet.

Story layers add no claims: a question, a title, a thread or a callback only points at events. Where a working title or a note goes beyond the facts, the episode says so.

## What is not settled

- **Years are guessed.** Every year on the new events is the usual modern one, marked `guessed`. Polybius and Livy date by consuls and seasons; turning those into years is a reckoning that needs a source (a modern chronology in the library, such as Goldsworthy's). Order is safer than dates: `after` links follow the sources' order.
- **One reading of each event.** The skeleton takes one or two sources per event. Rival accounts (beyond Cannae's numbers) are not gathered yet. Research fills each episode before its script.
- **Three witnesses were not read for every fact.** Numbers were checked against the Greek or Latin; the rest rests on the English with the original beside it in the packet. That is how Livy's Cannae number was caught: Spillan has "forty thousand foot", the Latin 45,500.
- **No screenwriter agent exists.** The Script lane thread drafted this from `npm run timeline` and the event files. A `screenwriter` skill or agent is a possible next story.

## The series question (proposal)

**Wie konnte Rom fast jede Schlacht verlieren und trotzdem den Krieg gewinnen?** (from the design page on #100). Every thread below feeds it: Rome does not break, allies are lost and won back, the war is won in Spain and Africa while Hannibal stands in Italy.

## Threads

| Thread | Follows | Set up in | Paid off in |
|---|---|---|---|
| `the-oath` Der Schwur | Hannibal's oath against Rome, from the altar to the poison | 1 | 30 |
| `elephants` Die Elefanten | from the Rhône rafts to the last elephant, Zama and the peace that takes them all | 4 | 6, 7, 28, 29 |
| `scipio-learns` Scipio lernt | the son who saves his father, loses father and uncle, takes Spain and faces Hannibal | 4, 5 | 18, 28 |
| `rome-does-not-break` Rom bricht nicht | defeat after defeat, and Rome fights on | 8 | 16, 20 |
| `allies-change-sides` Wer wechselt die Seite | Capua, Tarentum, Syracuse, Macedon, the Numidian kings | 2, 11, 14 | 17, 20 |
| `the-brothers` Die Brüder | Hasdrubal and Mago, the family war | 11, 21 | 22, 27 |
| `carthage-at-home` Karthago daheim | the city that confirms him, cheers his victories and calls him home | 1, 11 | 27 |
| `spain` Die zweite Front | Spain, where the war is won while Hannibal stands in Italy | 4 | 15, 23 |
| `who-tells-it` Wer erzählt das | Polybius and Livy disagree, translations drop numbers, Hannibal writes his own record | 1, 4 | 10, 24 |

An open setup: Saguntum (episode 2, `allies-change-sides`) is never returned to. What became of it later is not in the library yet.

## Episodes

About 20 minutes each. Spans are years before Christ, guessed.

### 1. Der Schwur (238–221)

*Warum schwört ein Neunjähriger, nie Roms Freund zu sein, und woher wissen wir das?*

- Events: Hannibal, nine years old, swears the oath at the altar (`oath-at-the-altar-237`); The army in Iberia elects Hannibal (`army-elects-hannibal-221`)
- Threads: `the-oath`, `who-tells-it`, `carthage-at-home`
- Sets up `the-oath`: `oath-at-the-altar-237`
- Sets up `who-tells-it`: `oath-at-the-altar-237`
- Sets up `carthage-at-home`: `army-elects-hannibal-221`
- Gap: The First Punic War, Hamilcar in Spain, Hasdrubal's treaty and death: no facts yet (Polybius 1-2, 3.9-3.15 are partly in the library now)

### 2. Sagunt (219)

*Warum beginnt ein Krieg zwischen Rom und Karthago mit einer Belagerung in Spanien?*

- Events: Hannibal besieges Saguntum (`saguntum-siege`); Saguntum falls in the eighth month (`saguntum-falls`)
- Threads: `rome-does-not-break`, `allies-change-sides`
- Sets up `allies-change-sides`: `saguntum-siege`
- Gap: Why Rome counted Saguntum as its friend, and the Ebro treaty: no facts yet (Polybius 3.21-3.30)

### 3. Krieg in der Toga (218)

*Warum marschiert Hannibal über Land nach Italien, statt Rom in Spanien zu erwarten?*

- Events: Rome declares war in the Carthaginian senate (`war-declared-at-carthage`); Hannibal crosses the Ebro and the Pyrenees (`over-the-ebro`)
- Threads: `carthage-at-home`, `rome-does-not-break`
- Gap: Hannibal's plan and why he went by land: only modern readings; nothing in the library says it

### 4. Über Rhône und Alpen (218)

*Wie bringt Hannibal 37 Elefanten über einen bewachten Fluss und über die Alpen nach Italien, bevor Rom oder der Winter ihn aufhalten?*

- Events: Hannibal crosses the Rhône (`rhone-crossing`); The elephants cross on earth-covered rafts (`rhone-elephants-cross`); Scipio arrives three days too late (`rhone-scipio-too-late`); Publius Scipio sends his brother Gnaeus to Spain (`gnaeus-goes-to-spain`); From the Rhône to the foot of the Alps (`march-to-the-alps`); Hannibal crosses the Alps (`alps-crossing`); Down into the plain of the Po (`alps-into-the-plain`); What was left of the army (`alps-what-was-left`)
- Threads: `elephants`, `spain`, `scipio-learns`, `who-tells-it`
- Sets up `elephants`: `rhone-elephants-cross`, `alps-gorge-ambush`
- Sets up `spain`: `gnaeus-goes-to-spain`
- Sets up `scipio-learns`: `rhone-scipio-too-late`
- Sets up `who-tells-it`: `alps-what-was-left`
- Note: The Alps video (#28): one 20-minute episode, episodes 4 and 5 of outline v1 merged (owner, 7 Dec; [decisions](../decisions.md)). Its outline is in the episode file (`parts`): six Rhône parts (about 8 minutes) and seven Alps parts (about 12), reviewed in two halves. Missing facts: #129 to #133 and #135. Title and question are proposals for the owner.

### 5. Der erste Kampf in Italien (218-11–218-12)

*Wer rettet dem römischen Feldherrn im ersten Gefecht das Leben?*

- Events: First fight in Italy: the cavalry battle by the Po (`ticinus-cavalry-fight`)
- Threads: `scipio-learns`
- Sets up `scipio-learns`: `ticinus-cavalry-fight`

### 6. Trebia (218-12–217-03)

*Wie schlägt man ein Heer, das hungrig durch einen Winterfluss watet?*

- Events: Battle of the Trebia (`trebia-battle`); All the elephants but one die in the winter (`elephants-die-in-winter`)
- Threads: `elephants`, `rome-does-not-break`
- Pays off `elephants`: `elephants-die-in-winter`, recalling 4, 5
- Gap: Sempronius's march from Sicily and the Roman command: no facts yet (Polybius 3.68-3.71 are in the library)

### 7. Nebel am Trasimenischen See (217-03–217-06)

*Wie lockt man ein ganzes Heer in einen Hinterhalt?*

- Events: Through the marshes: Hannibal loses an eye (`through-the-marshes`); Ambush at Lake Trasimene (`trasimene-battle`)
- Threads: `elephants`, `rome-does-not-break`
- Pays off `elephants`: `through-the-marshes`, recalling 7

### 8. Der Zauderer (217)

*Kann man Hannibal besiegen, indem man nicht gegen ihn kämpft?*

- Events: Fabius made dictator: Rome stops fighting battles (`fabius-the-delayer`); The oxen with burning faggots (`oxen-escape`)
- Threads: `rome-does-not-break`
- Sets up `rome-does-not-break`: `fabius-the-delayer`
- Gap: Minucius and the split command (Polybius 3.100-3.105): no facts yet

### 9. Der Weg nach Cannae (216)

*Warum stellt sich Rom bei Cannae doch zur Schlacht?*

- Events: Hannibal seizes the grain store at Cannae (`cannae-seized`)
- Threads: `rome-does-not-break`
- Gap: The Roman army's size, the two consuls and their quarrel (Polybius 3.106-3.112): no facts yet. A thin episode: maybe merge with the next

### 10. Cannae (216-07–216-08)

*Wie umzingelt ein kleineres Heer ein größeres?*

- Events: Battle of Cannae (`cannae-battle`)
- Threads: `rome-does-not-break`, `who-tells-it`
- Pays off `who-tells-it`: `cannae-battle`, recalling 1
- Note: Polybius and Livy give different numbers of dead (70,000 against 45,500 foot); the episode says so.

### 11. Nach Cannae (216–215)

*Warum marschiert Hannibal nach seinem größten Sieg nicht auf Rom?*

- Events: After Cannae: no march on Rome (`after-cannae-no-march-on-rome`); Capua goes over to Hannibal (`capua-goes-over`); Mago pours out the gold rings at Carthage (`rings-in-the-senate-house`)
- Threads: `allies-change-sides`, `carthage-at-home`, `the-brothers`
- Sets up `allies-change-sides`: `capua-goes-over`
- Sets up `the-brothers`: `rings-in-the-senate-house`
- Sets up `carthage-at-home`: `rings-in-the-senate-house`
- Note: Maharbal's words are Livy's; Polybius has no such scene in the library.

### 12. Ein König im Osten (215)

*Warum verbündet sich Makedonien mit Hannibal, und was bringt es ihm?*

- Events: Hannibal's sworn treaty with Philip of Macedon (`alliance-with-philip`)
- Threads: `allies-change-sides`
- Gap: What came of the alliance (the First Macedonian War): no facts yet. A thin episode: maybe merge

### 13. Archimedes (214–212)

*Wie hält ein einziger Ingenieur eine römische Flotte auf?*

- Events: Archimedes holds off Marcellus at Syracuse (`archimedes-holds-syracuse`); Syracuse falls; Archimedes is killed (`syracuse-falls`)
- Threads: `allies-change-sides`
- Gap: Why Syracuse changed sides (Hieronymus, Polybius 7.2-7.8 are in the library): no facts yet

### 14. Tarent bei Nacht (213–212)

*Was nützt eine Stadt, wenn der Feind ihre Burg behält?*

- Events: Hannibal gets into Tarentum; the Romans keep the citadel (`tarentum-taken-by-night`)
- Threads: `allies-change-sides`
- Sets up `allies-change-sides`: `tarentum-taken-by-night`
- Gap: Hannibal's years in the south 215-212: no facts yet

### 15. Die Scipionen fallen (218–211)

*Warum kämpft Rom in Spanien, während Hannibal in Italien steht?*

- Events: Publius Scipio sends his brother Gnaeus to Spain (`gnaeus-goes-to-spain`); Both Scipio brothers fall in Spain (`scipios-fall-in-spain`)
- Threads: `spain`, `scipio-learns`
- Pays off `spain`: `scipios-fall-in-spain`, recalling 4
- Gap: The war in Spain 218-212 (the Ebro sea battle, Dertosa): no facts yet. Livy 25.32-25.36 are in the library

### 16. Hannibal vor den Toren (211)

*Warum zieht Hannibal erst Jahre nach Cannae vor Rom, und warum wieder ab?*

- Events: Hannibal marches on Rome (`hannibal-at-the-gates`)
- Threads: `rome-does-not-break`
- Pays off `rome-does-not-break`: `hannibal-at-the-gates`, recalling 12
- Note: The years are the usual modern ones, marked guessed on the events.

### 17. Capuas Strafe (211)

*Was geschieht mit einer Stadt, die die Seite gewechselt hat?*

- Events: Capua surrenders to Rome (`capua-falls`)
- Threads: `allies-change-sides`
- Pays off `allies-change-sides`: `capua-falls`, recalling 12

### 18. Der junge Scipio (211–210)

*Warum gibt Rom das Kommando in Spanien einem Vierundzwanzigjährigen?*

- Events: The young Scipio is chosen for Spain (`scipio-takes-command-in-spain`)
- Threads: `scipio-learns`, `spain`
- Pays off `scipio-learns`: `scipio-takes-command-in-spain`, recalling 6, 16

### 19. Neukarthago (209)

*Wie nimmt Scipio Karthagos Stadt in Spanien?*

- Events: Scipio storms New Carthage (`new-carthage-falls`)
- Threads: `scipio-learns`, `spain`
- Gap: Scipio's plan and the lagoon (Polybius 10.8-10.14 are in the library): no facts yet

### 20. Schild und Schwert (209–208)

*Wie holt sich Rom in Italien zurück, was Hannibal gewonnen hat?*

- Events: Fabius takes Tarentum back (`fabius-retakes-tarentum`); Marcellus is killed in an ambush (`marcellus-ambushed`)
- Threads: `rome-does-not-break`, `allies-change-sides`
- Pays off `allies-change-sides`: `fabius-retakes-tarentum`, recalling 15
- Pays off `rome-does-not-break`: `fabius-retakes-tarentum`, recalling 9
- Note: The title 'Schild und Schwert' is a later Roman saying about Fabius and Marcellus, not in the library yet: a working title until it has a source.

### 21. Kein König (208)

*Warum will Scipio nach seinem Sieg nicht König heißen?*

- Events: Near Baecula: Scipio wins, Hasdrubal gets away (`baecula-battle`)
- Threads: `scipio-learns`, `spain`, `the-brothers`
- Sets up `the-brothers`: `baecula-battle`

### 22. Der zweite Bruder (207)

*Erreicht Hasdrubal seinen Bruder in Italien?*

- Events: Hasdrubal crosses the Alps (`hasdrubal-over-the-alps`); Hasdrubal dies in battle in Italy (the Metaurus) (`metaurus-battle`); Hasdrubal's head is thrown before Hannibal's outposts (`hasdrubals-head`)
- Threads: `the-brothers`, `elephants`
- Pays off `the-brothers`: `hasdrubals-head`, recalling 22
- Gap: Claudius's march north and the battle at the Metaurus: Livy 27.43-27.49 are in the library, few facts yet

### 23. Ilipa (206)

*Wie verliert Karthago Spanien?*

- Events: Ilipa: the end of Carthage in Spain (`ilipa-battle`)
- Threads: `spain`, `scipio-learns`
- Pays off `spain`: `ilipa-battle`, recalling 16
- Gap: Masinissa's change of side and Gades: no facts yet

### 24. Hannibals eigener Bericht (205)

*Was schreibt Hannibal über sich selbst, und warum glaubt Polybius ihm?*

- Events: Hannibal's altar and inscription at Juno Lacinia (`altar-at-lacinium`); Mago brings a new army to Italy (`mago-in-liguria`)
- Threads: `who-tells-it`, `the-brothers`
- Pays off `who-tells-it`: `altar-at-lacinium`, recalling 5
- Note: Callback: Polybius takes the army's numbers on reaching Italy from Hannibal's own inscription at Lacinium (fact army-reaches-italy, told in the Alps episode).

### 25. Zwei Lager in einer Nacht (204–203)

*Wie schlägt man zwei Heere in einer Nacht?*

- Events: Scipio crosses to Africa (`scipio-crosses-to-africa`); Scipio burns the two camps by night (`camps-burned`)
- Threads: `scipio-learns`

### 26. Die Könige Numidiens (203)

*Warum entscheiden zwei numidische Könige den Krieg?*

- Events: Syphax is captured (`syphax-taken`)
- Threads: `allies-change-sides`
- Gap: Masinissa and Syphax before 203, Sophonisba: no facts yet. A thin episode: maybe merge

### 27. Heimruf (203)

*Warum verlässt Hannibal Italien?*

- Events: Mago dies at sea (`mago-dies`); Hannibal is called home (`hannibal-leaves-italy`)
- Threads: `carthage-at-home`, `the-brothers`
- Pays off `carthage-at-home`: `hannibal-leaves-italy`, recalling 12
- Pays off `the-brothers`: `mago-dies`, recalling 12

### 28. Zama (202)

*Wie schlägt Scipio Hannibal?*

- Events: Hannibal camps near Zama (`camp-near-zama`); Hannibal and Scipio meet (`hannibal-meets-scipio`); The last battle (`zama-battle`)
- Threads: `scipio-learns`, `elephants`, `who-tells-it`
- Pays off `scipio-learns`: `hannibal-meets-scipio`, `zama-battle`, recalling 6
- Pays off `elephants`: `zama-battle`, recalling 4, 7
- Note: Polybius puts Hannibal's camp near Zama and Scipio's at Naragara; the name of the battle is ours.

### 29. Der Preis (202–201)

*Was kostet Karthago die Niederlage?*

- Events: The peace: Carthage gives up its fleet and elephants (`peace-of-201`)
- Threads: `elephants`, `carthage-at-home`
- Pays off `elephants`: `peace-of-201`, recalling 4

### 30. Das Gift (183–181)

*Wie endet der Junge, der am Altar geschworen hat?*

- Events: Hannibal takes poison (`hannibal-dies`)
- Threads: `the-oath`
- Pays off `the-oath`: `hannibal-dies`, recalling 1
- Gap: Hannibal after 201 (his office at Carthage, his flight to Antiochus): no facts yet
- Note: Epilogue, after the war. Polybius 3.11 has the oath told to Antiochus, so this episode can close the frame.

## Keeping the outline current (decided 7 December 2026, #121)

Raised by the owner on 7 December 2026: an easy way to update the outline, and the guarantee that newly parsed facts reach the outline, the episodes and the scripts, with a checker in the process. Discussion [#121](https://github.com/ChrisKre/hannibal-studio/issues/121), **decided** by the owner as recommended below ([decisions](../decisions.md)); nothing is built until its stories are `ready`.

**The owner's direction so far:** the channel's focus is **battles and strategy** (no details yet); outline v1 stays as it is for now.

**The guarantee proposed:** no new fact is missed, and nothing is rewritten silently. Every change a new fact causes reaches the owner as a ready, checked proposal.

| Step | What happens | Story |
|---|---|---|
| 1 | The Read run links each new fact to an event, or proposes a new event | [#122](https://github.com/ChrisKre/hannibal-studio/issues/122), built |
| 2 | The index finds the episodes and scripts that tell that event (`npm run uses` does this for facts today) | built |
| 3 | A check marks those episodes and scripts as stale until a pull request handles them | [#123](https://github.com/ChrisKre/hannibal-studio/issues/123), built (`seen` on the episode, `npm run seen`) |
| 4 | A nightly run makes one proposal per stale episode, by status: `outline` gets its events and gaps updated, or a split or merge suggested; `draft` gets a new or changed beat, judged by the fact-checker; `locked` and `published` get a correction warning | [#124](https://github.com/ChrisKre/hannibal-studio/issues/124), built (`npm run proposals`, the Propose run, the outline-only size rule) |
| 5 | Everything is checked against a series brief in the owner's words | [#125](https://github.com/ChrisKre/hannibal-studio/issues/125) |

**How the owner updates it:** a comment on the outline page or on an episode page (turned into an issue by the Read run, as decided for #115), or a sentence in a thread. Either becomes a pull request.

**How it becomes final, proposed:** the owner approves the series question, the threads, and the order and questions of all episodes; the episode in production and the next two or three are firm (a change needs his decision); later episodes stay loose while research fills gaps.

**Answered by the owner** (7 December): changes to episodes at `outline` that touch only `events` and `gaps` merge themselves; the proposals come from a run of their own right after the nightly Read run; the episode in production and the next three are firm.

## Questions for the owner (outline v1)

1. **The series question**: keep "Wie konnte Rom fast jede Schlacht verlieren und trotzdem den Krieg gewinnen?", or another?
2. **Thin episodes**: 9 (Der Weg nach Cannae), 12 (Philipp) and 26 (Numidiens Könige) have one event each so far. Merge them into their neighbours (27 episodes), or keep them and research more?
3. **The Alps video**: answered 7 December: one 20-minute video from the Rhône to the Po, episodes 4 and 5 together ([decisions](../decisions.md)).
4. **Numbering**: the episodes start at 1; the half-minute test stays outside the series. Fine?
5. **Threads**: are these nine the strands to follow? Threads are words in the episode files for now; files for threads (with their own checks) come only if the episode pages need them.
6. **Prologue and epilogue**: episode 1 (the oath, before the war) and 30 (Hannibal's death, after it) frame the series with Polybius's oath story. Keep the frame?
