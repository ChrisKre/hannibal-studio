# How an adventure scene is made

**Status: 26 December 2026. Decided: thoughts and choices are shown [without a game menu](#thoughts-and-choices-without-a-menu). The rest is a proposal. Nothing here is built in the studio.** The owner asked for this description after he set the look ([decisions](../decisions.md)). It grows out of one worked example, a test minute of 26 December. Discussion: [#446](https://github.com/ChrisKre/hannibal-studio/issues/446).

## In short

**The map tells the story; an adventure scene is the exception** (owner, 27 Dec: "we won't need many of the scenes"). Where the map can show it, the map shows it. Only now and then the camera goes down into the scene, and for 10 to 30 seconds the film is a drawn, dark scene with people in it: a person has a problem, we see what they weigh or try, and it works or fails. Then the scene ends, and the map goes on. There is no menu.

**An adventure scene never shows or explains the map** (owner, 27 Dec: "Adventure Scenes should never make Scenes about the map. All map explainers are done with the map"). Plans, routes and troops belong to the map scene that follows.

An agent makes the scene in code from facts. **The owner says yes twice, both times inside a yes he already gives:** to the choice of moments with the Story, and to words and pictures with the Storyboard. He sees the result with the Film.

![The elephants: passage, voice, tablet and picture for five shots](adventure-scenes/elephants.jpg)

## What makes a good moment

All three must be true. If one is missing, the passage stays on the map. An episode may have no adventure scene at all.

1. **Somebody wants something and something is in the way.** Troops moving from here to there belong on the map.
2. **The source gives the attempts.** What was tried, considered or refused is in a fact. We never add a wrong choice to fill the list.
3. **It is better seen from the ground.** An object, an animal, a face or a piece of ground decides it.

| Kind | Use it when | What the viewer sees | Example |
|---|---|---|---|
| **Puzzle** | A thing solves a problem | A failed attempt, then the one that works. The tablet with verbs is on hold (see below) | Elephants, earth, raft |
| **Council** | A person weighs ways out | [Each way as a scene behind the face](#thoughts-and-choices-without-a-menu), then the chosen one full screen | Attack, stay, or send Hanno |
| **Pack list** | What they have decides what comes next | The objects fill one by one, with a number only where a source gives one | Grain, weapons, boots before the Alps |
| **Reaction** | One turn needs a face | Close-up for a few seconds, no tablet | Hannibal sees the smoke |

## Thoughts and choices without a menu

**Decided by the owner on 26 December** (card, thread "Explore a Monkey Island style"). He was not convinced by the list of choices in the style of a video game. Of four ways shown side by side he picked two together: *behind him, then the map*. Since 27 December the map is no part of the adventure scene: the scene ends with the chosen way, and an ordinary map scene follows.

![The council at the Rhône: each way out behind the face, the chosen one full screen](adventure-scenes/council.jpg)

1. **The face stays in the picture**, large, at one side. The person looks at the thought, so the viewer does too.
2. **Each way out grows out of the dark behind the face** as a drawn scene, on the sentence that names it. When the voice says why it fails, the scene turns red and goes.
3. **The chosen way keeps its colours.** The face leaves the picture and the scene fills it.
4. **There the adventure scene ends.** How the plan runs is told by the next scene, a normal map scene with its own card in the storyboard.

**Rules**
- The narrator asks and answers. The person never speaks or thinks in words of ours.
- A way out is shown only if a source names it. At the Rhône Polybius does: neither force the crossing nor stay ([fact](../../content/facts/hanno-sent-on-the-third-night.json), 3.42). A way we add ourselves is a guess and is marked in the picture.
- No map, route, arrow or block appears in the scene, also not as a thought behind the face.

**The iron tablet** is no longer used for choices. Whether it stays for puzzles such as the elephants, or goes there too, is open; the worked example below still shows it.

**Try-out:** 27.5 seconds with voice, sound and music, in the project files (`adventure-style/thoughts/rhone-moment.mp4`, throw-away code beside it). Its last part still runs on a map; that part is out of date and does not go into the film.

## The seven steps

| Step | Who | What happens | Result, and where it is kept |
|---|---|---|---|
| **1 Find** | Dramaturg | Looks through the beat sheet for passages that pass the three tests, and names the kind and the facts | The few moments, or none, marked in the beat sheet. **Owner: yes 1, Story** |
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
- On the map, troops are blocks. On the ground, people and animals are figures. The two never share a shot.
- The tablet, where it is still used, is our own design: black iron, six verbs. No name, font, picture or music from an existing game.

## The way in and out

1. The map scene before it ends on the place, so the viewer knows where we are.
2. The camera goes down into the portrait square of the main character, or onto the round piece of a named person. The picture changes there, and the adventure scene begins.
3. The moment plays and ends on the thing that changed (smoke, a raft, an open path) or on the chosen way.
4. The next map scene opens at the same place. Everything that has to be explained is explained there.

In the test minute the way in is one move of two seconds, and the way out a short fade.

## Worked example: the elephants

Beat `elefanten-auf-floessen` of [the first episode](../../content/beatsheets/ueber-die-alpen.json); the picture above shows all five shots.

1. **Find.** 37 elephants must cross and do not step into water. Earth on the rafts solves it. All three tests pass: a puzzle.
2. **Words.** The attempt that fails is "Benutze Elefant mit Fluss", the one that works "Benutze Erde mit Floß". The voice gives the reason: the rafts now look like the path on land.
3. **Shots.** Five: the refusal, the earth, the females lead, the ropes are cut, the animals in the water. The last two have no tablet.
4. **Build.** New: the raft in two parts, the falling earth, the ropes. Reused: elephant, rider, Hannibal, river bank, sky, tablet.
5. **Time.** The clicks fall at 53.6, 55.4, 60.2 and 64.9 seconds, set by the voice. The elephant's call follows the refusal.
6. **Check.** Written up for this guide, the example fails in three places, which shows what the step is for:
   - The voice says the riders drown and the animals reach the bank. That is Polybius ([fact](../../content/facts/elephants-overboard-polybius.json)). Livy only says the riders were thrown ([fact](../../content/facts/elephants-overboard-livy.json)). The voice has to name Polybius, as the beat sheet asks.
   - "Sie gehorchen ihren Reitern, aber nur bis ans Wasser" had no fact. It has one now ([Polybius 3.46](../../content/facts/elephants-obey-to-the-water.json)).
   - The same holds for "von allen Seiten" in the council before it (Polybius 3.42).

## How a character is made

*Tried on 26 December; the owner called it "not bad as a start". The look of each person still needs his yes, and nothing is built in the studio.* It replaces the earlier proposal to draw every face in code: he turned down all four code-drawn styles.

![Hannibal without helmet, with helmet, looking aside, blinking; Hanno; Scipio](adventure-scenes/characters.jpg)

**A picture tool draws, code brings to life.** The reference is a character sheet the owner chose. The tool is Google's `gemini-nano-banana-3`; a 4K picture cost about $0.11 on 26 December.

1. **One base picture per person and look**, large, from the front, on a plain ground. The owner says yes to it once. This is what keeps a face the same across the series.
2. **Every further state is an edit of the base, never a new drawing:** "change only the eyes", "change only the mouth". In the test the figure did not move by a single pixel at 1,024 pixels width, so code can fade from one state to the next.
3. **Code does the rest:** cuts the figure out, lights it for the scene, and moves breath, hair, cloth, lids and gaze. A close-up needs at least: calm, eyes closed, eyes aside, mouth open, furious.
4. **Other people** take the first person's picture as the reference for the drawing style only, and are described as clearly someone else. Without that, the tool gave Hanno Hannibal's face.
5. **Colours come from** [`data/block-style.json`](../../data/block-style.json): one empire, one colour.
6. **Everything the sources do not say is invented**, and the storyboard lists it: faces, hair, armour, helmets. Hannibal's helmet is the dark, closed one, the owner's pick of three on 26 December.

**Still to build** *(proposal)*: a sheet per person (`content/characters/hannibal.json`) with the base pictures, their hashes, the words they were made with, the date from which a look holds (Hannibal loses the sight of one eye in the marshes, [fact](../../content/facts/hannibal-loses-an-eye.json)) and the owner's release, which lapses when a picture changes. The check then refuses a named person without a released sheet.

**Limits:** the same words give another picture the next time, so the pictures themselves are kept, not only the words. Turning the head, walking and fighting need new pictures or a cut; only small movement comes from code. Google [does not claim ownership](https://ai.google.dev/gemini-api/terms) of the pictures, but may make similar ones for others.

## Editing characters and scenes by hand

*Proposal, written before the characters were drawn by a picture tool; the try-out editor below shows a face he turned down. For now he refines a person in words, and an agent makes the edit. The owner asked on 26 December for "some kind of an editor", at least to refine people such as Hannibal.*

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

## Moments of the first episode

**The owner picked three on 26 December** (card "All three"); **on 27 December he kept only the council at the Rhône**; the elephants and the posts are told on the map. The three were: the council at the Rhône, earth on the elephant rafts, the empty posts at night. The other two rows were candidates and stay on the map. Tried so far, all in the project files under `adventure-style/`: the council (`thoughts/rhone-moment.mp4`) and the elephants (`elephants/elephants.mp4`), each with voice and sound; the posts as four pictures (`empty-posts/`). None of it is storyboard or script: their sentences have not been through the fact-checker, and the elephant clip does not yet name Livy, whose riders are only thrown.

![The elephants: refusal, earth road, females first, ropes cut, in the river](adventure-scenes/elephants-drawn.jpg)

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

## Rights

*Not legal advice; researched on 25 December 2026.* The idea came from the owner's wish for scenes like in *The Secret of Monkey Island*.

- A style is free, its works are not: scenes, figures, music, logo and names of the game belong to Lucasfilm, that is Disney, which [stopped a fan-made game in 2013](https://www.cheatcc.com/articles/monkey-island-fan-game-announced-then-immediately-canceled/).
- The channel does not rest on parody or pastiche: the [European exception](https://www.gtlaw.com/en/insights/2026/9/german-federal-court-of-justice-applies-cjeus-pastiche-doctrine-and-confirms-lawful-music-sampling) is narrow and decided case by case. [An interface can be protected too](https://www.fieldfisher.com/en/insights/graphical-user-interfaces-can-be-protected-by-copyright-rules-european-court).
- The game's name stays out of titles, thumbnails, tags and the channel's description. Not checked: which marks are registered in the EU.

## Measured and not measured

- Drawing the test minute: 81.5 seconds at 1920 × 1080 took about 10 minutes on 4 cores without a graphics card.
- Not measured: 4K, the owner's PC, how long an agent needs for a finished and checked moment, and whether viewers read the tablet in time.
- Drawing the 27.5 seconds of the council took about 50 seconds with four browsers at 1920 × 1080, without a graphics card.
- **Weak point:** all faces exist only from the front.
