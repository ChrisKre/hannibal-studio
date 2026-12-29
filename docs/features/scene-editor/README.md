# Scene editor

**The page where you watch a scene the agent made, correct it, and hand your corrections in.**

![The editor today: the picture in the middle, tools at the left, the selected unit's settings at the right, sentences and deeds below](evidence/today.jpg)

| | |
|---|---|
| **State** | All three steps are built: you find things and leave notes for the agent; you move, turn and widen units in a fight, draw their paths and choose what they do; you end a path on the enemy and get an attack, and pick among versions of a fight. On the campaign map you do the same with whole armies. Everywhere you change words, delete, lock and unlock. An agent has corrected one real scene with mouse and keyboard, from opening to handing in ([what stopped it](evidence/README.md#one-real-scene-corrected-by-an-agent)). **You have not yet.** |
| **Still open** | [proposal.md](proposal.md): what comes next, in which order, and the questions left |
| **Decided in** | [decisions](../../decisions.md#the-scene-editor) |

## What it is for

The agent makes the whole scene. You correct it, and you may add single things. Whole scenes are not built by hand here, and facts and scripts are not edited here.

## What you can do today

Start it with `npm run studio` and pick a scene. The start page puts scenes that make one film together, in the order the film shows them.

| You | How |
|---|---|
| Watch what the viewer will see | Space. Play jumps over the parts where the film shows another scene; "Verdecktes mitspielen" plays them too. It opens where the film first shows the scene |
| See one sentence again | S, or "Diesen Satz noch einmal" |
| Look around freely | Drag the map or turn the wheel. An orange frame says that this is not the film. C or Play goes back |
| See what a thing is, what it does now and what backs it | Click it. **In a fight you click the whole unit.** Under the pointer stands what a click would take |
| Find a thing by its name | "Liste", with a search and "nur, was jetzt im Bild ist". A click goes to the first second the thing can be seen |
| Tell the agent what is wrong | N, then click the spot, write a sentence and press Enter (Shift+Enter begins a new line). "Notizen" sends all notes together and shows the answers; you say "Passt" or "Passt nicht" |
| See what the agent changed | "Offen": each changed thing before and after, at the same second, and "Ablehnen". Several proposals of the agent are compared the same way |
| Move something that is not in a fight | Drag it. A group moves as a whole; with Alt only at this second. A sign that hangs on an army goes where the army goes |
| Move, turn or widen a unit in a fight | Click it, then drag it. The round handle behind it turns it, the two blue ones make its front wider or narrower |
| Send units on a way | Pull the yellow arrow; while you pull you read how far it is and when they arrive. Shift + click takes more units along. Then drag the numbered places; the small dots between them make a bend; a double click takes a place out. Water is refused |
| Say how they take a bend | "Kurven" at the right, for the whole way or from one of its places on: als Reihe schwenken, hintereinander, Front behalten, jede für sich |
| Choose what a unit does in a fight, and when | Drag its bar on the timeline, or the bar's ends. At the right: weichen, vorstoßen, zurückziehen, fliehen, delete, another kind of troops, or "Nur diese Einheit für sich" when several do it together |
| Let units attack | Pull the yellow arrow, or the last place of their way, onto an enemy. He turns red, and you read who is struck, from which side and when they touch. Several units take the enemies who stand in one line. Let go, and say in one sentence why it happened |
| Change an attack | In the fight, at the right: from which side, when they touch, how it ends. Who loses is yours to say: choose him, go to the second and press "Fliehen" or "Zurückziehen" |
| See the same fight in another version | "Fassung" at the right: "Andere" takes the next one; "Drei vergleichen" shows three side by side while the film plays, and "Diese nehmen" keeps one |
| Move an army on the campaign map | Click the commander or one of his men: they are one thing. Where the army halts, drag it; the march there and the march away go along |
| Change its march, or send it on a new one | While it marches, drag the numbered places; the small dots between them make a bend; a double click takes a place out. Where it halts, pull the yellow arrow. While you pull you read how far it is and whether that is too fast for the eye. The sea is refused, rivers are not. Before anything is saved, the page tries the rule that [says where an army has room](../campaign-map/formats.md#where-an-army-stands): without room nothing changes; else you read where the men stand instead |
| Say when an army leaves and arrives, whether it goes as a column, loose or closed, and how large its commander stands | At the right; the march also on the timeline: drag its bar or the bar's ends |
| Make it earlier or later | Drag its mark on the timeline, or −0,5 / +0,5 / jetzt at the right. While you drag, the new time stands beside the pointer |
| Add a sign to the campaign map, or a label, a line below or a day to any scene | "Dazu" at the left (A): choose what, click where, say the words and tick the fact behind them. The picture shows it as it will be; "Hinzufügen" saves it. A sign stands for the sentence you are at, writing for the whole part; both can be dragged on the timeline. A number is taken out of its fact, never typed. For a planned way or a letter each click is one more point; for a lead ("Vorsprung") you click the one behind, then the one ahead. Two signs in one sentence are named before you add |
| Change the words of a label, a caption, a day sign or a sign on the campaign map | Double click it on the picture, or "Worte ändern …" at the right. Enter takes them, Esc goes back |
| Delete something | Entf, or "Löschen" at the right. It says first what goes with it, or what still needs it. Ctrl+Z brings all of it back |
| Keep the agent off a thing, or give it back | "Sperren" and "Freigeben" at the right. "Gesperrt" says how it is now |
| Swap an element for another | "Ersetzen" at the right |
| Set the camera, or where a group stands, at this second | "◆ Kamera hier", "◆ Schlüssel hier". The camera arrives at the picture you set at this second; its move begins as many seconds before as you say beside the button (0 is a cut, as on the campaign map) |
| Choose which fixed view the campaign map shows | "▦ Feste Bilder" shows [the views of this map](../campaign-map/README.md#the-camera-stands-still) side by side, as they look at this second. "Ab … zeigen" cuts to one where the part of the script begins. For another picture, look around first: it stands beside them, and "Durch die freie Ansicht ersetzen" changes a view everywhere it comes. With a fourth view the page says that two or three are agreed |
| Show a fight nearer than 4 km | Go closer, then "◆ Kamera hier". Only with real men, and it asks you once for this shot. If the next camera key leads out slowly, it becomes a cut |
| See the troops as blocks, as a living mass or as men, and keep it for the film from this second on (close scenes) | The picker "Truppen wie im Film", "◆ Ab hier im Film so" |
| Take a step back | Ctrl+Z, and Ctrl+Shift+Z forwards again. It asks before it takes back something the agent did |
| Save a picture | "Standbild speichern" |
| Hand it in | "Fertig, abgeben" asks for one sentence of why, if you like, and makes a pull request |
| Throw everything away | "Sitzung verwerfen" puts every file back |

**All keys** stand on the help page: press "?".

**The timeline** shows the spoken sentences on top and below them what each unit does: halten, landen, marschieren, angreifen, kämpfen, drängen, weichen, fliehen. The strip above it is the whole scene; hatched parts are not in the film.

![A way for three units, with a bend, and the menu that says how they take it](evidence/path.jpg)

**The same handles in every look.** Whether the troops are drawn as blocks, as a living mass or as men, you pull the same unit and the same path; the yellow shape under your hand is always blocks. A pull changes the fight, never the look.

**An attack.** The side you come from decides which side you strike: his front, his flank or his rear. The march runs into the fight without a halt.

![Three units sent against the enemy, who turns red](evidence/fight.jpg)

**A version changes looks, never the story.** Who meets whom, when they touch, who gives way and how many fall stay the same ([what differs](../encounters/formats.md#who-meets-whom)). Looking at versions changes nothing until you take one.

![Three versions of one fight at the same second](evidence/versions.jpg)

**An army on the campaign map** ([how it looks there](../campaign-map/README.md)).

![Hannibal's march to the Rhône, one of its places being pulled](evidence/army.jpg)

- **How many men it has** is a fact with its source. The panel shows it; you cannot pull it.
- **A new march, or a bend in one that had none, asks once what backs it.** Moving a place asks whether the facts still hold.
- **The drawn way is what you see.** The editor does not know whether it follows a road the sources back.

**When a unit has handles.** It has them as long as it stands where you or the agent put it, or on its way there. Once the fight decides where it stands, the panel says so and takes you to the last second you can move it. The front's width and the kind of troops hold for the whole fight. A change to a fight is worked out in the background; until then the picture shows the old state (about 3 to 20 seconds for the big fight on the Rhône, [measured](evidence/README.md) in the cloud), and the next change waits for it.

![The version before the agent's change, in a blue frame, at the same second](evidence/before-after.jpg)

**Words, and what backs them.** When you change what a text says, it shows the new words and what its facts say, and asks whether they carry them; if not, you say in one sentence what it rests on. Commas and capitals ask nothing. The number and the source on a sign belong to its fact, so you cannot type over them.

![Double click on the sign about Scipio: its words at the right](evidence/words.jpg)

**When a change makes something not fit,** it says so at once.

![Three units pulled back: they now touch the enemy two seconds later than the scene says, and one button puts that right](evidence/does-not-fit.jpg)

**What it cannot do yet:** begin a fight between troops that are not yet units of one battle, or on the campaign map; let a unit form line, regroup or hide (the scene file has no words for them), add a thing outside a fight, delete a single unit of a fight. All fights of a scene count as one thing when you refuse a change.

## Rules

- **The picture is the film's picture.** Editor, stills and film are drawn by the same code from the same scene file.
- **What you change is locked,** and the agent leaves it alone.
- **Nothing says something new by accident.** When you change a thing by hand that nothing backs, it asks for a reason; when a fact backs it, it asks whether that still holds. Who gives way or breaks in a fight always needs a reason or a fact.
- **A shot of a fight nearer than 4 km needs your yes.** It is written into the camera key with the date (`nearer`); an agent's change that adds one is refused.
- **Every change is checked at once.** A new error is said right away, with names and times; when a unit now touches its enemy at another second than the scene says, one button puts the touch where it happens. With an error, for example a ship on land, you cannot hand in.
- **Nothing reaches `main` without a pull request.**
- **Your corrections are kept as rules** for the next version of the scene.
- **Times hang on the sentences.** When the voice is longer or shorter, everything moves along.

## How it is made

| What | Code | Exactly |
|---|---|---|
| The page and its timeline | `src/web/editor.ts`, `timeline.ts`, `editor-style.ts`, `free-view.ts` | |
| Keys, tools and the help page, from one table | `src/web/editor-keys.ts` | |
| Notes for the agent | `src/web/editor-notes.ts`, `src/studio/notes.ts` | [Notes](formats.md#notes-for-the-agent-contentnotes) |
| Before and after, and the agent's proposals | `src/web/editor-changes.ts` | [Session](formats.md#what-changed-in-a-session-259) |
| What each unit of a fight does, and when | `src/scene/deeds.ts` | [Units](formats.md#units-of-a-fight-and-their-deeds) |
| Taking hold of a unit: where it stands, its way, which line of the file a deed follows from | `src/scene/unit-hand.ts` | [Units](formats.md#units-of-a-fight-and-their-deeds) |
| Its handles in the picture, and its panel | `src/web/editor-units.ts`, `editor-deeds.ts`; the steps they make: `src/studio/unit-ops.ts` | [Units](formats.md#units-of-a-fight-and-their-deeds) |
| What a way onto an enemy means: whom it strikes, from where, when | `src/scene/foe-hand.ts` | [Units](formats.md#units-of-a-fight-and-their-deeds) |
| Three versions side by side | `src/web/editor-versions.ts` | [Encounters](../encounters/formats.md#who-meets-whom) |
| Taking hold of an army on the campaign map: its halts, its ways, whether it is too fast | `src/scene/army-hand.ts`, `pace.ts` | [Armies](formats.md#armies-on-the-campaign-map) |
| Its handles and its panel | `src/web/editor-army.ts`; the steps they make: `src/studio/army-ops.ts` | [Armies](formats.md#armies-on-the-campaign-map) |
| The fixed views of the campaign map: which camera keys are one view, taking one, changing one | `src/web/editor-views.ts`, `src/scene/views.ts`; the steps they make: `src/studio/view-ops.ts` | |
| Adding a sign or writing | `src/web/editor-add.ts`; which kinds there are, what each needs and the step it makes: `src/studio/add-ops.ts` | [Adding](formats.md#adding-a-sign-or-writing) |
| Changing words, deleting, locking | `src/web/editor-things.ts`; the steps they make: `src/studio/thing-ops.ts` | [Things](formats.md#words-deleting-and-locks) |
| What the handles of units and armies share | `src/web/editor-grips.ts` | |
| Working a fight out beside the page | `src/web/films.ts`, `battle-worker.ts` | |
| When the film shows a scene | `src/scene/shown.ts` | |
| Which shots of a fight are too near | `src/scene/near-shot.ts` | [Style](../../style.md) |
| German names of things | `src/studio/names.ts` | |
| The server behind it | `src/studio/serve.ts` | |
| Every change as a named step; undo, redo, discard | `src/studio/ops.ts`, `journal.ts` | [Operations](formats.md#operations-and-the-journal-srcstudio) |
| The same steps for the agent | `npm run studio -- …`, `src/studio/mcp.ts` | [Operations](formats.md#operations-and-the-journal-srcstudio), [commands](../../commands.md) |
| Several answers of the agent to compare | `src/studio/takes.ts` | [Takes](formats.md#takes-contenttakesidjson) |
| What a session changed, and refusing it | `npm run studio -- changes`, `reject` | [Session](formats.md#what-changed-in-a-session-259) |
| Handing in, and learning from it | `src/studio/keep.ts`, `corrections.ts` | [Corrections](formats.md#the-owners-corrections-teach-the-agent-contentcorrectionsbriefjson-260) |
| What a thing is, and what backs it | `src/studio/inspect.ts`, `evidence.ts` | |
| German words for checks and refusals | `src/studio/german.ts` | |

## Other features

- **Needs:** the [scenes](../scenes/README.md), the [renderer](../renderer/README.md), the [catalogue of elements](../storyboard-and-elements/README.md), [voice and sound](../voice-and-sound/README.md).
- **Used by:** the next version of a [storyboard](../storyboard-and-elements/README.md), which reads your corrections.
- **Goes with:** [encounters](../encounters/README.md), which says how troops move and clash. How that is set by hand belongs here.
