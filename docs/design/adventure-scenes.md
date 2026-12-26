# How an adventure scene is made

**Status: proposal, 26 December 2026. Nothing here is built in the studio.** The owner asked for this description after he set the look ([decisions](../decisions.md)). It grows out of the outline in [adventure moments](adventure-moments.md) and one worked example, the [second test minute](adventure-style.md). Discussion: [#446](https://github.com/ChrisKre/hannibal-studio/issues/446).

## In short

The map tells the battle. Two to four times an episode the camera goes down into the scene, and for 10 to 30 seconds the film looks like an adventure game: a person has a problem, an iron tablet shows what they try, and it works or fails. Then the camera goes back up. The viewer does not click; the film plays the clicks.

An agent makes the scene in code from facts. **The owner says yes twice, both times inside a yes he already gives:** to the choice of moments with the Story, and to words and pictures with the Storyboard. He sees the result with the Film.

![The elephants: passage, voice, tablet and picture for five shots](adventure-scenes/elephants.jpg)

## What makes a good moment

All three must be true. If one is missing, the passage stays on the map.

1. **Somebody wants something and something is in the way.** Troops moving from here to there belong on the map.
2. **The source gives the attempts.** What was tried, considered or refused is in a fact. We never add a wrong choice to fill the list.
3. **It is better seen from the ground.** An object, an animal, a face or a piece of ground decides it.

| Kind | Use it when | What the viewer sees | Example |
|---|---|---|---|
| **Puzzle** | A thing solves a problem | Tablet with verbs and objects; a failed attempt, then the one that works | Elephants, earth, raft |
| **Council** | A person weighs ways out | Close-up and a list of choices; the highlight moves with the voice | Attack, stay, or send Hanno |
| **Pack list** | What they have decides what comes next | The objects fill one by one, with a number only where a source gives one | Grain, weapons, boots before the Alps |
| **Reaction** | One turn needs a face | Close-up for a few seconds, no tablet | Hannibal sees the smoke |

## The seven steps

| Step | Who | What happens | Result, and where it is kept |
|---|---|---|---|
| **1 Find** | Dramaturg | Looks through the beat sheet for passages that pass the three tests, and names the kind and the facts | Two to four moments marked in the beat sheet. **Owner: yes 1, Story** |
| **2 Words** | Screenwriter | Writes the voice. Then the tablet lines: verb, object, result, each with its fact | The script. The fact-checker reads voice and tablet lines alike |
| **3 Shots** | Scene designer | Three to six shots: what is seen, where the camera stands, which click, which sound. Lists what is reused, what is new and what is invented | The storyboard, with a still per shot. **Owner: yes 2, Storyboard** |
| **4 Build** | Scene designer | Builds backdrop, figures and objects in code from the shared parts | The scene |
| **5 Time** | Scene designer | Puts every click on the recorded voice, then sounds and music | The scene, with times that follow the voice |
| **6 Check** | Agent | Goes through the list below and repairs what fails | A list of what was checked and what was not |
| **7 Film** | Studio | Draws the moment as part of the film | **Owner: yes 3, Film** |

If a fact changes, steps 2 to 6 run again for the lines that rest on it. Nothing is redrawn by hand.

## Rules

**Truth**
- Every choice, attempt, object and result names a fact. No fact, no line.
- Figures never speak invented words. A line over a head describes what is seen ("Er geht nicht weiter."); it is not speech. Whether marked invented lines are allowed is open (question 41 in [#441](https://github.com/ChrisKre/hannibal-studio/issues/441)).
- If two sources disagree, the voice names both, or names the one it follows.
- The count on an object is the source's number. The number of figures in the picture never is one.
- Faces, clothes, light and the exact spot are invented. The storyboard lists them.

**Telling**
- Voice and tablet never say the same. The voice tells why, the tablet shows the attempt.
- One tablet line at a time, and time to read it: at least 1.5 seconds *(proposal, not tested with viewers)*.
- When people die, the tablet disappears. Dying is not a puzzle.
- The narrator's voice is the one of every episode ([series brief](../series-brief.md#voice)). "Serious and dark" is about the pictures, not the script (owner, 26 Dec).

**Look**
- Pictures, faces and light are serious, dark and fierce, like a dark anime (owner, 25 Dec).
- The same dark 3D ground, low sun and ink edges as the map. The side's colour is the same as on its blocks.
- On the map, troops are blocks. On the ground, people and animals are figures. The change happens only while the camera travels, never within one shot.
- The tablet is our own design: black iron, six verbs. No name, font, picture or music from an existing game.

## The way in and out

1. The map holds on the place, so the viewer knows the place.
2. The camera goes down into the portrait square of the main character, or onto the round piece of a named person. The picture changes there.
3. The moment plays.
4. It ends on the thing that changed (smoke, a raft, an open path). The map comes back at the same place, and the change can be seen there.

In the test minute the way in is one move of two seconds. The way out is a short fade; showing the change on the map is not tried.

## Worked example: the elephants

Beat `elefanten-auf-floessen` of [the first episode](../../content/beatsheets/ueber-die-alpen.json); the picture above shows all five shots.

1. **Find.** 37 elephants must cross and do not step into water. Earth on the rafts solves it. All three tests pass: a puzzle.
2. **Words.** The attempt that fails is "Benutze Elefant mit Fluss", the one that works "Benutze Erde mit Floß". The voice gives the reason: the rafts now look like the path on land.
3. **Shots.** Five: the refusal, the earth, the females lead, the ropes are cut, the animals in the water. The last two have no tablet.
4. **Build.** New: the raft in two parts, the falling earth, the ropes. Reused: elephant, rider, Hannibal, river bank, sky, tablet.
5. **Time.** The clicks fall at 53.6, 55.4, 60.2 and 64.9 seconds, set by the voice. The elephant's call follows the refusal.
6. **Check.** Written up for this guide, the example fails in three places, which shows what the step is for:
   - The voice says the riders drown and the animals reach the bank. That is Polybius ([fact](../../content/facts/elephants-overboard-polybius.json)). Livy only says the riders were thrown ([fact](../../content/facts/elephants-overboard-livy.json)). The voice has to name Polybius, as the beat sheet asks.
   - "Sie gehorchen ihren Reitern, aber nur bis ans Wasser" is in Polybius 3.46, but no fact of ours claims it yet. The fact comes first.
   - The same holds for "von allen Seiten" in the council before it (Polybius 3.42).

## The same character in every episode

*Proposal, not built. The owner asked on 26 December how characters stay consistent across the series.*

**One person, one model.** A character is made once, as code, and every scene of every episode uses that model. No scene draws a person again, and no picture generator is involved, so a face cannot drift from one picture to the next.

1. **A character sheet per person** (proposed place: `content/characters/hannibal.json`), tied to the person's entry in `content/entities/`: face, build, helmet, cloak, colours, the sign on the map, the narrator's word for them. Each trait names its fact or says "invented".
2. **One source for every size.** The portrait square on the map, the figure on the ground and the close-up all come from that sheet.
3. **A scene chooses only from the sheet:** pose, expression, where the eyes look, light, one of the looks. It cannot change the face or a colour.
4. **Looks by date.** People change over the war, and the sheet says from when. Hannibal is a child at the oath and loses the sight of one eye in the marshes ([fact](../../content/facts/hannibal-loses-an-eye.json)); every scene after that date shows it. The scene's date picks the look, not the agent.
5. **The owner releases a character once**, on one page with all looks, sizes and expressions. If the model changes, the release lapses, as it does for elements today, and he sees old and new side by side.
6. **The check refuses** a named person without a released sheet, and a look that does not fit the date.

A published film stays as it is. A later change to a character shows only in films drawn after it.

**Who gets a sheet:** main characters a full one (Hannibal first, then the Scipios); people of one episode a small one with the round piece and simple clothes; soldiers one common figure per people.

**Not true yet:** in the test minute the portrait square and the close-up share one drawn face, but the figure at the river is a separate model that was matched by eye. Joining them is the first job.

## Editing characters and scenes by hand

*Proposal. The owner asked on 26 December for "some kind of an editor", at least to refine people such as Hannibal.*

**Same split as everywhere: the agent makes the first version, the owner refines it.** There are two places, because a character lasts for the whole series and a scene does not.

| | Character editor | Scene editor, "moment" view |
|---|---|---|
| **What** | A person, once for all episodes | One adventure scene of one episode |
| **You change** | Face, eyes, hair and beard, helmet, metal, crest, build, scars; looks by date | Which character stands where, pose, expression, where they look, light, camera, props, tablet lines, times of clicks |
| **You cannot change** | The side's colour (one empire, one colour) | The character. Expression and pose come from what the character can do |
| **You see** | Close-up, figure and portrait square at once | The scene as in the film, with the time slider |
| **Checks** | Every trait is a source's or marked invented | Every tablet line names a fact; no click over a missing sentence |
| **Saved as** | The character sheet | The scene file, with your changes locked against the agent |

**What exists:** a try-out of the character editor as a private page, [Hannibal character editor](https://claude.ai/artifact/JBcpggSny5cSGsrACVhfYM), on phone and computer. The close-up, the figure and the portrait square are drawn from one record of about 30 settings. Versions can be saved with a note and one can be chosen; an agent reads them. It is throw-away code (project files, `adventure-style/code/character-editor/`), not part of the studio.

![The character editor with Hannibal](adventure-scenes/character-editor.jpg)

**What the try-out cannot do yet:** the head only from the front; the 3D figure follows helmet, hair, beard, colours and build, but not the shape of the face, scars, the blind eye or the expression; no horse; no women or children; clothes are one kind. New shapes (another helmet, a tunic, a side view) are drawn by an agent as code and then appear as a choice.

**The scene view does not need a second editor.** The [scene editor](scene-editor.md) already has the time slider, undo, locks and sessions. An adventure scene would open in it like any other, with other handles: people on the ground, a camera at eye height, the tablet. It needs the new renderer first.

**Order:** settle Hannibal in the try-out; write the chosen version as the first character sheet; build the character editor into the studio when the renderer stands; then the moment view.

## The check before the owner sees it

- [ ] Every tablet line and every sentence has a fact, and the fact-checker has read them.
- [ ] Disagreeing sources are named.
- [ ] Invented things are listed.
- [ ] A still of every click: the line can be read, also at phone size.
- [ ] Voice and tablet say different things; no tablet where people die.
- [ ] Nobody floats, stands in the river or passes through a thing.
- [ ] Every named person matches the character sheet, in the look for that date.
- [ ] Side colours, light and time of day match the map before and after.
- [ ] Voice louder than music and sounds; clicks do not cover a word.
- [ ] Way in and way out seen as moving picture, not only as stills.

## Moments the first episode could have

Proposals from the approved beat sheet, for the owner to choose from. The first three are recommended.

| Beat | Kind | Moment | Facts |
|---|---|---|---|
| `der-fluss`, `hanno` | Council | Force the crossing, stay, or send Hanno upstream | `hanno-sent-on-the-third-night` |
| `elefanten-auf-floessen` | Puzzle | Earth on the rafts | `elephant-raft-of-earth`, `elephants-overboard-polybius`, `elephants-overboard-livy` |
| `die-erste-falle` | Puzzle | The posts are manned by day and empty at night: light the fires, climb, take them | `posts-empty-at-night`, `heights-taken-at-night` |
| `die-insel` | Pack list | What the elder brother gives the army | `polybius-elder-brother` |
| `der-abgerutschte-weg` | Puzzle | The path has slid away; the detour fails in the snow; the path is built up. Fire and vinegar only as Livy's story | `landslip-blocks-the-path`, `new-snow-on-old`, `path-rebuilt`, `livy-fire-and-vinegar` |

## What has to be built first

In this order, and only after the owner's yes. No story is filed yet.

1. **The 3D renderer** for editor and film. Everything waits for it; the [trial](block-renderer-trial.md) still lacks the numbers from the owner's PC.
2. **Shared parts** in the element catalogue: tablet, choice list, objects, close-up, the way in and out. The owner releases each look once.
3. **A place in the files.** *Proposal:* a beat in the beat sheet gets `moment` with its kind; the storyboard card gets the tablet lines, each with its fact; the scene stores each click relative to a sentence, so it moves with the voice.
4. **Two checks** in `npm run check`: a tablet line without a fact is an error, and so is a tablet line that repeats the voice.

## Measured and not measured

- Drawing the test minute: 81.5 seconds at 1920 × 1080 took about 10 minutes on 4 cores without a graphics card.
- Not measured: 4K, the owner's PC, how long an agent needs for a finished and checked moment, and whether viewers read the tablet in time.
- **Weak point:** only one close-up face exists, Hannibal's, from the front. Every further commander has to be drawn, by code or by a person (question 43).
