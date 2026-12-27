# Decisions

What was settled and why, newest first, so that nobody has to argue it again. To reopen one, bring a new reason to the owner. Questions that are still open are in [plan.md](plan.md#waiting-for-the-owner).

## 27 December 2026: the map tells the story, adventure scenes are the exception

Owner, 27 Dec, on the elephant clip and the faces of the two Scipios (thread "Explore a Monkey Island style"): "I think they are good for now. But I also believe we won't need many of the scenes. The main storytelling should happen on the map".

| Decision | Why |
|---|---|
| **The main storytelling happens on the map; an episode needs few adventure scenes.** This replaces "two to four an episode", which was our proposal. No number is set | His words |
| **The way the elephant scene is made is good for now** | His words. We read them as covering the faces of both Scipios too, because they were asked about in the same message |
| **Episode 4 keeps one adventure scene, the council at the Rhône.** The elephants on the rafts and the empty posts at night are told on the map (card, 27 Dec; replaces "All three" of the day before) | A choice inside a person's head is hard to show on a map; rafts and a night climb are movements |
| **An adventure scene never shows or explains the map.** It ends with the chosen way, and a normal map scene explains the plan ([how](design/adventure-scenes.md#the-way-in-and-out)). This replaces the second half of "behind him, then the map" of 26 December as one scene | His notes on the documentation, 27 Dec: "Adventure Scenes should never make Scenes about the map. All map explainers are done with the map" |
| **The page on the adventure style and its pictures are deleted**; what still holds is in [adventure-scenes](design/adventure-scenes.md) | Same notes: "delete adventure-style" |

## 27 December 2026, evening: the tempo of the test clip

Owner, 27 Dec, 16:55, after the tempo test clip of workshop A: "1 to 6 as recommended" ([#501](https://github.com/ChrisKre/hannibal-studio/issues/501), [#503](https://github.com/ChrisKre/hannibal-studio/issues/503)). How it works: [battle-and-units](design/battle-and-units.md).

| Decision | Why |
|---|---|
| **The tempo of the test clip is the tempo of the films.** Speed is counted in block lengths, so it looks as heavy at every zoom, and all speeds stand in one small file | He sees early how the film feels, and can change the tempo of every fight in one place |
| **Only fights that decide something get their full length (30 to 90 seconds); a skirmish gets 15 to 20.** A beat may last longer than its words | Four full fights cost an episode about five minutes with little speech |
| **A fight may be worked out block by block from its first second**, in fixed steps. The same scene still gives the same film. An exception, for fights only, to "a frame follows from the scene file and its second alone" | Only so can a line close its gaps and give way to a neighbour |
| **No standards beside the block style** ([#143](https://github.com/ChrisKre/hannibal-studio/issues/143)): a main character is a portrait, any other person a round piece | The two pieces do their work |
| **Three older questions are closed as answered by the block style:** what the editor is for ([#1](https://github.com/ChrisKre/hannibal-studio/issues/1), settled 25 Dec), close-ups composed by hand ([#167](https://github.com/ChrisKre/hannibal-studio/issues/167)), his own textures on counters and roofs ([#175](https://github.com/ChrisKre/hannibal-studio/issues/175)) | |
| **CI refuses a pull request that names no issue**, except the scheduled routines' ([#499](https://github.com/ChrisKre/hannibal-studio/issues/499)) | So that the list of issues stays true by itself |

## 27 December 2026: slow battles, blocks that count on the campaign map, lanes as labels

Owner, 27 Dec, his task for battles, the campaign map and troops in the terrain ([#503](https://github.com/ChrisKre/hannibal-studio/issues/503), which lists every point of it). His words, translated from his notes.

| Decision | Why |
|---|---|
| **Tempo: fights are slow and heavy, not literally real time.** A fight lasts about 30 to 90 seconds. True walking and fighting speed is used only very close up. **A test clip at final-episode tempo comes before any further animation is built** ([#501](https://github.com/ChrisKre/hannibal-studio/issues/501)) | Episodes last 20 to 25 minutes. Animations must not be built for a tempo the film will not have |
| **On the campaign map 1 block stands for 1,000 men.** Hannibal's foot goes from 90 blocks (Ebro) to 50 (over the Pyrenees), 38 (Rhône) and 20 (Italy). This replaces "a block is not a number of men" there ([#502](https://github.com/ChrisKre/hannibal-studio/issues/502)) | The viewer sees the army shrink |
| **In battle scenes a block has no fixed value.** Only the ratio between the two armies is right, and a fallen block is not a counted loss | A fight has to be readable, and the sources rarely give numbers for its parts |
| **Blocks may carry weapons and shields, but only when the camera is close.** Farther away they stay plain blocks with their mark. A formation such as a shield wall needs a source for that army | |
| **A city's normal size shows its historical importance and changes only when a fact supports it.** The story controls everything else: hidden, visible, named, highlighted, enlarged for a moment | |
| **What the Rhône film needs comes first: tempo, glitches, basic fights.** Shield walls and large battles are designed now and built for Cannae | |
| **Lanes are labels that show which area is affected. They are no longer switched on or off.** When the owner says "do it" in chat, the agent finds or creates the issue, and every pull request links one ([#499](https://github.com/ChrisKre/hannibal-studio/issues/499)). Replaces the lists of active lanes, and the rule that work waits for the label `ready` | The work has become very dynamic; the rules follow how he really works |
| **The Episode pages get a separate page for legacy elements** ([#500](https://github.com/ChrisKre/hannibal-studio/issues/500)). An exception to "pages about looks that are out are deleted" (26 Dec). It is a record for the owner: **no agent takes anything on it as a model** | He wants to look back at them, while the Visual elements page shows only what is in use |

How horse, elephants, small armies and disputed numbers are counted, and how 90 blocks stay readable, is settled in [#502](https://github.com/ChrisKre/hannibal-studio/issues/502). Until then no picture claims it.

## 26 December 2026: thoughts are shown behind the face, then on the map

| Decision | Why |
|---|---|
| **When a person weighs what to do, each way out appears as a scene behind their face, and the chosen one then plays on the block map. No list of choices in the style of a video game** (owner's pick on a card, 26 Dec, thread "Explore a Monkey Island style", [#446](https://github.com/ChrisKre/hannibal-studio/issues/446), [how it works](design/adventure-scenes.md#thoughts-and-choices-without-a-menu)) | He was not convinced by the game menu. The face stays in view, and the scene leads back to the map where the battle happens |
| **Hannibal wears the dark, closed helmet with the green crest** ("lets go with helmet c the closed one", 26 Dec, same thread; [picture](design/adventure-scenes.md#how-a-character-is-made)) | His pick of three. The form is invented: no fact of ours describes his helmet |
| ~~Episode 4 gets three adventure scenes: the council at the Rhône, earth on the elephant rafts, the empty posts at night in the Alps~~ (card "All three", 26 Dec, same thread; replaced on 27 December, above) | In each a person faces a problem and the sources say how it was solved |

Not decided: the look of the characters otherwise (drawn by a picture tool since 26 December, "not bad as a start"), and whether the tablet stays for puzzles.

## 26 December 2026: the block style gets more depth

Owner, 26 Dec, on three finishes of the same pictures (as today; ink plus depth; depth without ink): "Yes style 2: ink + depth! That's it! That's the style we're going to us moving forward."

| Decision | Why |
|---|---|
| **The block style is finished as "ink plus depth"**: thin outlines without hatching, soft light, grain on the ground, darker hollows, leafier trees, stones on walls, soft glowing fire ([style guide](style.md#ink-plus-depth)). Blocks, marks, colours, sizes, camera and the dark mood stay | He missed the depth of the earlier terrain; trees, walls and fire looked painted. Without any ink, blocks stand out less from the ground |
| **The adventure scenes stay and go on**, in their own drawn look | His words in the same message |
| **Camps seen close up:** an uneven palisade with tents as they came for Carthage and the Gauls, a square with ditch, bank and streets for Rome ([style guide](style.md#ink-plus-depth)) | His pick from three designs (card, 26 Dec). The two outlines tell the sides apart without a label. Dropped: a ring of blocks |

The steps of the switch: [ink-plus-depth](design/ink-plus-depth.md), approved with pull request 492. The owner said yes to the nine reference pictures the same evening (card: "Yes, this is the look"); the main ones stand in the [style guide](style.md#ink-plus-depth).

## 26 December 2026: one renderer; the old scenes come first

Owner, 26 Dec, after trying the repaired editor: "I guess it works. But we're still using the old scenes. We need to fix that before we continue. We need to get rid of everything obsolete." The agent read this as the yes to the card "build one renderer now" and told him so.

| Decision | Why |
|---|---|
| **One renderer draws the editor, the stills and the film** (WebGL2 with three.js, fixed version 0.170.0) | The block style needs ground, trees and shadows in one depth; two drawings would mean building it twice |
| **The scenes move into blocks before other editor work goes on.** Order (the agent's): the Rhône crossing, close and whole ([#434](https://github.com/ChrisKre/hannibal-studio/issues/434), [#435](https://github.com/ChrisKre/hannibal-studio/issues/435)); the river mouth and the campaign map ([#463](https://github.com/ChrisKre/hannibal-studio/issues/463)); stills and films ([#455](https://github.com/ChrisKre/hannibal-studio/issues/455)); then the painted and the fresco drawing are deleted ([#458](https://github.com/ChrisKre/hannibal-studio/issues/458)). All done on 26 December | Stills and films need the old drawing until the last scene has moved |
| **The graphics card draws the editor. Films keep the rule of 5 December, card off,** until a test film shows that the same second gives the same bytes on the card | The wide campaign map failed that test once on his PC |
| **No Rust for now** | Measured 25 December: the campaign build's time is reading files, which threads in TypeScript cure ([editor-performance](design/editor-performance.md)) |
## 26 December 2026: the rules follow what happens

Owner, 26 Dec, thread "Clean up the studio repo": "Yes, but routines stay off" on the card "Follow my recommendations on the report's open questions?". The questions, with what was weighed, are in [quality-and-consistency](design/quality-and-consistency.md#questions-for-the-owner) ([#381](https://github.com/ChrisKre/hannibal-studio/issues/381)).

| Decision | Why |
|---|---|
| (**Replaced on 27 Dec:** his word is enough, no label.) **Work starts from an issue labelled `ready`, or on the owner's word in the thread; the thread then sets the label.** Replaces "only from a story labelled `ready`" (6 Dec). An agent never sets the label on its own judgement | 37 of 103 finished stories never had the label, mostly because he had said go in a thread |
| **The weekly Product owner run rewrites the plan's "Built" and "Current step" and the handover, in a pull request of its own that waits for the owner.** While that run is off, a pull request that ends a step or that he asks for does it, as before | Tied to the end of a step, both froze for three weeks |
| **The editor: the agent makes the scene, the owner corrects it and may add single things (25 Dec). New editor features come from use in a film in production.** Replaces "shaped by the corrections to the step 1 preview, not designed ahead" | It was designed as a whole and built before the first finished film |
| **"No feature without a video that needs it now" stays.** A story without a current film gets the milestone of its film and no `ready`. The first case is test content ([#19](https://github.com/ChrisKre/hannibal-studio/issues/19), with [#20](https://github.com/ChrisKre/hannibal-studio/issues/20) and [#33](https://github.com/ChrisKre/hannibal-studio/issues/33)): `ready` is taken away until a film needs it | The label is what starts work, so it is where the rule can hold |
| **`review` comes with the owner's yes to the Film**, in that pull request. Until then `npm run status` says "ready for review". Replaces "reached automatically" (7 Dec) | Nothing ever moved it, and a script may still change while its film is made |
| **Step 1 is closed without its silent test, and milestone 1 with it. The test is run on the Rhône half**, once it can be drawn in the block style ([#17](https://github.com/ChrisKre/hannibal-studio/issues/17)). It stays a condition of step 2 | It is then a test of a film that will be published, in the look it will have |
| **The repository stays public, and `main` gets GitHub's protection**, which only the owner can switch on ([#378](https://github.com/ChrisKre/hannibal-studio/issues/378)) | Everyone can read the scripts before a film is out; protection is free only while it is public |
| (**Replaced on 27 Dec:** lanes are labels.) **Active lanes: Script and Research for episode 4; Map, Scene and Studio app for the block style's renderer and units; Export once a film can be drawn.** Harness works on the owner's word | The film needs the new look, and the words do not wait for it |
| **Read, Verify, Propose and Product owner stay off** until the owner says otherwise. The old branches stay for now too | His choice, against the recommendation to start the Product owner run now |
| **Kept as they are:** Rust only on a measurement (Workshop 1 found no case for the editor), a film needs released elements and signed facts. **"Same file, same picture" stays until the new renderer is measured** ([#438](https://github.com/ChrisKre/hannibal-studio/issues/438), [#439](https://github.com/ChrisKre/hannibal-studio/issues/439)) | No new reason against them |
| **Three discussions are closed:** the series as one story ([#226](https://github.com/ChrisKre/hannibal-studio/issues/226), decided 8 Dec, the Showrunner works by it), a graph database ([#104](https://github.com/ChrisKre/hannibal-studio/issues/104), decided 7 Dec: only at tens of thousands of facts), realms over time ([#199](https://github.com/ChrisKre/hannibal-studio/issues/199): how realms look is decided, the map for every year is story [#202](https://github.com/ChrisKre/hannibal-studio/issues/202)) | Nothing in them waited for an answer |

## 26 December 2026: one map, one set of pieces

Owner, 26 Dec, project chat: "I have the feeling we're drifting a lot depending on the thread. Let's clear that up. All should use the latest block style and also the corresponding map. Let's get the straight and delete what's not true any more". At that moment three looks lay side by side (fresco and painted in the code, blocks as the new one), and within the block style three campaign maps, three kinds of close ground and two sets of colours.

| Decision | Why |
|---|---|
| **There is one look, the block style, with one campaign map, one close ground, one siege and one set of pieces** ([style guide](style.md#the-block-style)). Which drawing counts where several existed is the agent's reading: always the latest one he accepted | Each thread had drawn its own |
| **The numbers live in `data/block-style.json`, and every picture is drawn with the kit in `scratch/blocks/`** (how to do it: the agent's choice) | Copied colours and sizes are how the pictures drifted apart |
| **Pages about looks that are out are deleted, not kept as records** (one exception since 27 Dec: the legacy elements). The painted look's page went with its code on 26 December ([#458](https://github.com/ChrisKre/hannibal-studio/issues/458)) | A record beside a rule gets read as a rule; git keeps the history |

## 26 December 2026: the Rhône script is refined now, its scenes wait for the blocks

| Decision | Why |
|---|---|
| **The script of episode 4's Rhône half is refined now; its scenes, voice and music are redone only once blocks can be drawn** (owner, 26 Dec, thread "Refine the Rhône script": "yes please until the blocks are redrawn", [#375](https://github.com/ChrisKre/hannibal-studio/issues/375)). It replaces the one pass over both, decided on 22 December. Until the scenes are redone, episode 4 keeps pointing at the old script | The script does not depend on the look; the scenes would be made twice |

## 26 December 2026: the campaign map in blocks

Owner, 26 Dec, thread "Improve counters and map elements": "All recommendations" on the card about the canvas "Campaign map in blocks". Pictures, sizes and weak points are in [campaign-map-blocks](design/campaign-map-blocks.md). What is built: [block-drawing](block-drawing.md#the-campaign-map) ([#463](https://github.com/ChrisKre/hannibal-studio/issues/463)).

| Decision | Why |
|---|---|
| **Smaller cities and troops on the wide map:** Rome and Carthage 3.4 % of the picture's width, a unit 2 %. A city grows for a moment when the story is about it | He found both too big; the land is the main thing, and there is room for roads and villages |
| **Realms: the empire's colour is strongest at the border and fades inwards, and the border is a row of small blocks.** Closed row = firm, gaps = a reading, wide gaps = disputed; an ally keeps its stripes. This replaces the gold edges and full plates of the Gilded look (8 Dec) | The land stays visible, and the border speaks the language of the troops |
| **The army is the arrow:** a column with Hannibal in front, a trodden trail behind, a dashed plan ahead. Stations with numbers as text for a look back; large arrows only for plans | Movement shows the army itself, not a sign for it |
| **The map shows roads, towns, villages, ports, ships and a mine, each with a job in the story;** villages and ships only when the camera is closer. What no fact backs is marked as invented; roads, ports and towns need facts first ([#466](https://github.com/ChrisKre/hannibal-studio/issues/466)) | He wants the viewer to feel that each part is important |
| **The story lights the map:** spotlight, fog of not knowing, and battle scars that stay come first | The eye is led by the picture, not by circles |

## 26 December 2026: the look is dark 3D ground with units of blocks

Owner, 26 Dec, thread "Explore a map with more depth", after three rounds of moving pictures: "for now this new style is set. I approve with all your proposals. We need to update that across the whole project." He expects adjustments at later stages. The rules, pictures and weak points are in [square-formations](design/square-formations.md).

| Decision | Why |
|---|---|
| **The film's look is the dark, serious 3D ground seen from high above, with ink edges, one low sun and real shadows.** It replaces the painted evening look (7 Dec) as the look we design in. The code still draws the painted look until the new renderer exists | He liked the 3D ground and the dark tone; flat pieces on it did not match |
| **Troops are units of solid blocks that carry the counter's mark.** They replace the wood counters, their two styles and the cracking counter in fights (7 and 8 Dec) | Depth and richer movement, while foot and horse stay readable |
| **Block means troops, a round piece means one person, a portrait square means a main character.** Hannibal is a portrait with eight small guards, four on wide maps. The guard is a guess and is marked as one | One rule the viewer learns once |
| **Kinds of troops differ by size, spacing, mark and movement.** Archers stay out until a video needs them and a source is found ([#421](https://github.com/ChrisKre/hannibal-studio/issues/421)) | No passage in the library names them |
| **Saguntum is violet, `#5d3f74`** (owner's pick on a card, 26 Dec, over orange and stone white, on the pictures in [sieges-and-cities](design/sieges-and-cities.md)) | It stays clear on stone walls, in fire and against Carthage's green |
| **The siege of Saguntum looks as drawn on 26 Dec:** a walled city on its real hill with units on the walls, a wall that breaks open, and six pieces: ram, siege tower, stone thrower, bolt thrower, wooden screen, burning javelin ([sieges-and-cities](design/sieges-and-cities.md)). Facts for walls and engines come before a real scene | "Yes I like the updates for Saguntum" (owner, 26 Dec) |
| **Unchanged:** one empire, one colour; no count of blocks is a number of men (**replaced for the campaign map on 27 Dec**); the view from high above; the adventure moments | |

## 26 December 2026: the Rhône half's script now, its scenes in blocks later

| Decision | Why |
|---|---|
| **The script of the Rhône half is refined now; its scenes wait until they can be drawn in the block style** (owner, 26 Dec, in the project chat, to the question whether the scenes should wait: "yes please until the blocks are redrawn"; [#375](https://github.com/ChrisKre/hannibal-studio/issues/375)). It replaces the one pass for both of 22 December | The script does not depend on the look. Scenes refined in the painted look would be made twice |

## 25 December 2026: a map from above with adventure moments, in a dark anime look

| Decision | Why |
|---|---|
| **The films go towards a map seen from above, with adventure moments** (owner's pick on a card, 25 Dec, thread "Explore a Monkey Island style", [#446](https://github.com/ChrisKre/hannibal-studio/issues/446)): battles stay on the map, with formations and heroes; puzzles, councils and faces come in at two to four moments an episode. Not picked: everything in pixels, everything from the side, no adventure moments | His idea of 25 December, held against what he had already chosen: a channel about battles and strategy, formations instead of counters, a camera high above |
| **The look is serious, dark and fierce, in an anime style with a 3D feel, not a cute cartoon** (owner, 25 Dec, later the same evening, thread "Explore a map with more depth", after he turned down the shared cartoon style). He prefers the earlier 3D terrain, wants troops that match it instead of flat ones, and more serious faces; he named "Attack on Titan" as an example of the mood. On 26 December he set the style: dark 3D ground, units of blocks, a portrait square for Hannibal; see the section above. The code draws the painted look until the new renderer exists | The flat troops did not match the 3D terrain, and the cartoon faces were not serious enough |

## 25 December 2026: the map is seen from high above

| Decision | Why |
|---|---|
| **No tilted camera. The view is top-down, the camera angle high** (owner, 25 Dec, thread "Explore a map with more depth", on the pictures of [#407](https://github.com/ChrisKre/hannibal-studio/issues/407)). Look C is dropped and its story [#412](https://github.com/ChrisKre/hannibal-studio/issues/412) closed; "later with tilt in 3D" is gone from the vision. Whether mountains and trees stand up a little in that view (look B) or not (look A) is still open | The owner's words: "I'd like to get rid of the tilted camera look. It should be top-down. Camera angle high." |

## 25 December 2026: what the scene editor is for

| Decision | Why |
|---|---|
| **The owner corrects the agent's scenes in the editor, and may add single things himself**: a troop, a sign, a label or an arrow the agent forgot, from a palette on the map (owner's pick on a card, 25 Dec, thread "Make the scene editor understandable", [#403](https://github.com/ChrisKre/hannibal-studio/issues/403)). The agent still makes the whole scene first (15 Dec). Building whole scenes by hand stays out: no empty scenes, drawn routes, copying or grouping | It answers the oldest open question about the editor ([#1](https://github.com/ChrisKre/hannibal-studio/issues/1)). Until now nothing could be added on the map, so a small gap cost a round with the agent |

## 22 December 2026: the script from the beat sheet is good enough to go on

Owner, 22 Dec, on `rhone-uebergang-b`: "ok, not perfect yet", to be refined at a later stage, because scenes and animations need refining as well.

| Decision | Why |
|---|---|
| **Work goes on from `rhone-uebergang-b`; its refinement comes later, together with the scenes.** ([#375](https://github.com/ChrisKre/hannibal-studio/issues/375)) Until then episode 4 keeps pointing at the old script | The scenes, storyboard, voice and music hang on the old script's beat ids; one pass over all of them is less work than two |
| **Showrunner and Dramaturg are switched on**, Saturdays; the other runs stay paused | He had tied their start to his verdict on this script |

## 17 December 2026: the routines follow the new steps

Owner, 17 Dec, thread "Apply feedback on script and agent harness": the routines are to make the whole series over time, using the new roles. He picked the second row on a card; the other rows are the proposal that card came with, and merging the pull request that adds this table decides them. The chain is in [routines](routines.md#the-chain).

| Decision | Why |
|---|---|
| **Propose no longer writes script beats** (replaces that part of the 7 Dec decision on [#121](https://github.com/ChrisKre/hannibal-studio/issues/121)). It names the approved stories that new facts touch | A sentence added at night would go round the beat sheet the owner approved |
| **The Showrunner and a new weekly Dramaturg run are to be switched on** (owner's pick on a card, 17 Dec). The Dramaturg writes one beat sheet a week, at most two episodes ahead of the one in production, and never while a Story pull request is open | At most one Story yes a week; sheets do not go stale. Switched on 22 Dec |
| **A Writer run is defined and waits** until he has judged the script written by hand from the first sheet | A role runs unattended only after its work was seen once |
| **Storyboard, scene and film stay by hand** | They need renders and his eye |

## 17 December 2026: a beat sheet before the script, and four yeses per episode

An outside review of the episode 4 script (owner, 17 Dec, thread "Apply feedback on script and agent harness") found that it reads as a sorted card index: every sentence has its passage, but the parts follow each other as a protocol. The owner followed the recommendation below, and asked that the whole workflow become easy to follow, because he had lost track of where he approves and of the files in `content/`.

| Decision | Why |
|---|---|
| **A beat sheet is written and approved before the script** (`content/beatsheets/EPISODE.json`, [format](content.md#beat-sheets-contentbeatsheetsepisodejson)): the episode's shape, its clock, what the viewer knows before the characters, and per part a chain of links joined by "but" and "therefore", each naming its facts, with the hook the part ends on. It holds no spoken sentence | What is true and how it is told were decided in the same step, by a writer looking at facts. Nobody decided the order in which the viewer learns things |
| **A dramaturg writes it** ([role draft](design/roles/dramaturg.md)), a craft of its own beside the showrunner (the series) and the screenwriter (the sentences). The screenwriter turns the approved sheet into German and does not replan it | The showrunner keeps thirty episodes together and writes no beats; the screenwriter cannot plan and write at once without the plan giving way |
| **The beat sheet is written in German; roles, facts, the outline and the docs stay English** (owner, 17 Dec) | He judges the turns and hooks as they will sound. A role is an instruction, and the agents write German from English instructions |
| **One shape per episode** (`archetype`), never the same twice in a row | The owner's rule of 8 Dec: every episode is its own story, no template |
| **The evidence rules stand, and the outside rewrite is not used.** Of its twelve lines, seven say more than the facts ("drei Tagesmärsche weiter südlich" is wrong: the crossing is about four days' march from the sea; "kein Zurück mehr", "ein Massaker", "lautlos" and Hannibal's thoughts have no passage; Goldsworthy's reading is told as fact). A disputed fact is still said to be disputed; what goes is the dull way of saying it: no sentence about "the sources" or "the video" | The channel's promise is that every sentence can be traced. Excitement comes from order, cause and rhythm |
| **The review's five "laws" become questions of a drama check** ([draft](design/roles/drama-check.md), [#283](https://github.com/ChrisKre/hannibal-studio/issues/283)), not laws: a report by a reader that did not write the script, never a gate | A cliffhanger after every block and two arcs in every episode would be a new formula |
| **Four yeses per episode: Story, Storyboard, Film, Release** ([workflow](workflow.md)). The episode's question, its series plan and its beat sheet are one yes, the Story. The script needs no yes of its own before the release check. A yes is always the merge of one pull request labelled `owner-review` whose title starts with "Yes:"; a comment is never a yes. `npm run status` lists what waits | The owner had lost track. Three approvals before a word was written, in three places, told him less than one |
| **`docs/workflow.md` is the one page for the way from a book to a film, and `content/README.md` the map of the files** | The steps were spread over five pages written at different times |
| **Pilot: the Rhône half of episode 4.** Beat sheet version 1 is in this pull request; after the owner's yes the script is rewritten from it, fact-checked, and compared with the outside rewrite | A role becomes a skill only after its work was done once by hand ([plan](plan.md)) |

## 16 December 2026: the intro sting

| Decision | Why |
|---|---|
| **Every episode opens with intro take C, for now** (owner, 16 Dec, project chat: "Let's go with C for all. We'll need to update both in the later stage. For now it's ok"; takes in [#333](https://github.com/ChrisKre/hannibal-studio/issues/333), PR 342): the golden light, a gold rule drawing first, HANNIBAL rising letter by letter over the campaign map. `INTRO_TAKE` in `src/scene/cards.ts`; the other takes stay drawable to compare. To be revisited later | The most dramatic of the three; good enough until the channel's look settles |

## 15 December 2026: where the sources pages live

| Decision | Why |
|---|---|
| **Each video's public sources page lives on GitHub Pages, from a small public repository of its own** (owner, 15 Dec, Studio app thread, on [#335](https://github.com/ChrisKre/hannibal-studio/issues/335)). The owner creates the repository once; each release adds `quellen/` for its episode and sets the episode's `sources_url` | The link goes into YouTube descriptions that are never edited again, so the address must outlive any tool. Pages is free and can move to the channel's own domain later. A claude.ai page is tied to one account; the description's 5,000 characters cannot hold a 20-minute episode's citations |

## 15 December 2026: the finished film, without DaVinci

Settled by the owner on the open topic [#322](https://github.com/ChrisKre/hannibal-studio/issues/322) ([finished-film](design/finished-film.md)), all five questions as recommended.

| Decision | Why |
|---|---|
| **The studio delivers the finished film; DaVinci is optional** (owner, 15 Dec, Harness thread). Voice, sound effects, music, mix, intro, end screen, subtitles and chapters are made by the studio from the files; the agent places them first, the owner listens and picks. This replaces "Final cutting stays outside" (5 Dec) and the DaVinci part of "A studio app is where videos are assembled" (6 Dec) | The owner is not a videographer. The final cut was the only step of the way that needed a video editor's craft, and his time goes to taste and truth |
| **Where music comes from is decided after a comparison with samples**: a paid stock library, music under open licences, and music generated for the studio, with their licence terms for videos that earn money ([#323](https://github.com/ChrisKre/hannibal-studio/issues/323)) | A track without a clear licence can bring a copyright claim or take the video's income |
| **Music comes from open licences, for now** (owner, 15 Dec: "Free music for now. Maybe switch later", picked on the [comparison with samples](https://claude.ai/artifact/Dxp38iQPBbjCc4onNCjLsS), against the recommendation of a paid stock library): tracks under CC0, public domain or CC BY (such as Kevin MacLeod's, CC BY 4.0), kept in git with their source and a credit line in the description; licences the catalogue refuses (BY-SA, BY-NC) stay out | Free, no subscription to keep, and the files can live in the repository so any session can render. Known costs: some tracks are familiar from other videos, and a third-party claim on a popular free track is disputed by hand |
| **Sound starts sparse**: voice, music and a few cues, made richer by the owner's picks | A documentary's sound is easier to get right first; richness is a matter of taste |
| **Subtitles are a German SRT file uploaded beside the video**, not burned into the picture | Viewers switch them on; YouTube translates them for other languages |
| **Export, and Scene for the intro and end, work again beside Studio app on the finished film** (owner, 15 Dec, "Yes let's go"). Ready, in five parallel groups: voice [#116](https://github.com/ChrisKre/hannibal-studio/issues/116); sound catalogue [#323](https://github.com/ChrisKre/hannibal-studio/issues/323); 4K render at episode length [#332](https://github.com/ChrisKre/hannibal-studio/issues/332) and intro and end [#333](https://github.com/ChrisKre/hannibal-studio/issues/333); hearing the film in the preview and editor [#334](https://github.com/ChrisKre/hannibal-studio/issues/334) and sound review on the Episode pages [#328](https://github.com/ChrisKre/hannibal-studio/issues/328); packaging and a public sources page [#335](https://github.com/ChrisKre/hannibal-studio/issues/335). Cues, music, mix, the release command and the first finished film ([#324](https://github.com/ChrisKre/hannibal-studio/issues/324)-[#327](https://github.com/ChrisKre/hannibal-studio/issues/327), [#336](https://github.com/ChrisKre/hannibal-studio/issues/336)) follow when their inputs exist | Capacity is not the limit; the owner's picks (the voice, the music source) are, so everything that does not wait on them starts now |
| **The ProRes layers for DaVinci stay an option of the release command**, no longer a step of the way ([#16](https://github.com/ChrisKre/hannibal-studio/issues/16), [#35](https://github.com/ChrisKre/hannibal-studio/issues/35)) | Nothing is lost if a cut by hand is ever wanted |

## 15 December 2026: only the editor works

| Decision | Why |
|---|---|
| **Every lane pauses except Studio app, which builds the studio** ([#246](https://github.com/ChrisKre/hannibal-studio/issues/246), [#296](https://github.com/ChrisKre/hannibal-studio/issues/296)); **the limit of three active lanes is lifted**, and the studio's stories are built in parallel threads (owner, 15 Dec, project chat: "pause all the lanes but editor… implement in parallel if possible. No limitations"). The studio's work may touch the Scene lane's scene format and compiler (#299, #300) while Scene is paused. The nightly Read, Propose and Verify routines keep running (read as work lanes only; the owner may stop them). Ready on his word: #247-#260, #297-#302, #307 | The owner wants the editor and the agent-first studio before more films |

## 15 December 2026: the studio, thought big

| Decision | Why |
|---|---|
| **The agent makes the whole scene first, the owner adjusts** (owner, 15 Dec, Studio app thread, on [studio-vision](design/studio-vision.md)). Scenes are written mainly as intentions (what happens), and the agent may also place elements, set keys and animate directly. The owner's adjustments are keyframe overrides and are locked | The owner's 8 hours a week go to judging and correcting, not to building |
| **Rival theories may appear in the film as alternatives** when they make the story more interesting, always said as theories ("some think…") | The channel's promise: a guess is openly marked; a dispute can be part of the story |
| **Cannae is the benchmark film for the battle kit, and campaign-map sequences get the same treatment**: marches, fleets, realms and campaign moves as recipes with slots for facts, like the battle manoeuvres ([campaign-map-storytelling](design/campaign-map-storytelling.md)) | Most minutes of the series are on the campaign map, not on battlefields |
| **Pins and takes are reviewed first on the Episode pages**, on the phone and the desktop, where the owner already comments; the editor on his PC follows | He reviews from the phone; the pages already save his comments |

## 8 December 2026: how armies fight on screen

| Decision | Why |
|---|---|
| **Contact fight: the counters rub, the loser cracks and fades** (owner, 8 Dec, Scene thread, with four reference pictures in project files `references/fighting/`, after the two mocks of storyboard v4). The two sides' counters close until their faces touch and rub slowly against each other; the losing counter.foot, counter.horse or counter.column cracks more and more and fades to nothing at the moment it dies. The fight is slow: the voice explains while it runs (20-minute episodes). Scene field `fights`; element `fight` | The owner's words: "the adverse troop elements rub against each other, the losing counter gets cracks over time and then fades to transparent at the moment of death. The fighting is slow" |
| **Fighting at a distance: arrows** in volleys from one body onto another (bow and arrow). Scene field `volleys`; element `volley`. Like every effect a claim: a volley names its facts or says in `assume` why it is shown | The owner: "Arrows for distance fighting (bow and arrow)" |

## 8 December 2026: one empire, one colour

| Decision | Why |
|---|---|
| **One empire, one colour across every element** (owner, 8 Dec, Scene thread, on storyboard v3: "One empire one color across all elements. Map Designer und Scene Designer need to be in synch!"). Carthage is dark green `#1f4a2c` / `#4e7d58` on counters, the marching column and the realm plates; Rome is `#8f2a22` / `#c66a5c` on counters and plates. The theme's `empires` table is the one place these colours are set; `npm run check` fails when a side or a realm plate differs from its empire. This replaces "Carthage's realm plates stay Tyrian purple" and the column's own shade below | The Rhône storyboard v3 showed Carthage purple on the map and green on its troops in one shot |
## 8 December 2026: the Studio app lane builds the scene editor

| Decision | Why |
|---|---|
| **The Studio app lane builds the scene editor, starting now; no new lane** (owner, 8 Dec, [#241](https://github.com/ChrisKre/hannibal-studio/issues/241)). Its stories are under the epic [#246](https://github.com/ChrisKre/hannibal-studio/issues/246): correction mode #247-#254, keyframes #255-#258, agent and editor #259-#260; the Map lane's campaign map of the east, zoom across stages and close stages are #261-#263. Each waits for the owner's `ready` | The lane already owns the page the owner works in (timeline, inspector, saving to the scene files); the owner wants to correct scenes while the pilot is being made. The rest of [scene-editor](design/scene-editor.md) stays open |

## 8 December 2026: hatched land in close and middle pictures

| Decision | Why |
|---|---|
| **The ground is hatched land** (owner, 8 Dec, Map thread, variant C of three mock-ups from his reference stills; [#236](https://github.com/ChrisKre/hannibal-studio/issues/236)): irregular patches of differing tint, each hatched in its own direction, meadow mottle and tufts, dirt tracks, a dark floor under finer woods. A layer of its own, `land`, marked invented. Changed 9 Dec on film cut 1 ([#270](https://github.com/ChrisKre/hannibal-studio/issues/270)): the same land at every width up to 100 km pictures, hatching and patches keeping their size on screen (style) | "The texture of the terrain looks super boring. We need to bring it to life." Wide views keep the plain painted ground, where hatching would flicker |

## 8 December 2026: a showrunner for the series, as a weekly routine

| Decision | Why |
|---|---|
| **A showrunner looks after the whole series** (owner, 8 Dec, Script thread, on [#226](https://github.com/ChrisKre/hannibal-studio/issues/226); [design](design/series-structure.md), [role draft](design/roles/showrunner.md)): it builds and refines a series plan over time from the facts and the Propose run's changes (threads, setups and payoffs, who is introduced where, each episode's recap and cliffhanger, ideas for callbacks and transitions). The screenwriter takes its input; the showrunner writes no beats. Propose keeps the outline's events; the showrunner writes the series layer | The screenwriter looks at one episode; nobody kept the arc across thirty |
| **It becomes a weekly routine after one run by hand** (owner, card): the hand run plans episodes 1 to 7, episode 4 in full; the routine is defined and scheduled only after the owner has seen that run | Series ideas need weeks of facts to work with, and one review a week instead of seven; the plan's rule that work is done by hand before it is automated |
| **No template: each episode is its own story**, with shared building blocks chosen per episode. The frame counts inside the 20 minutes; a title card every episode; flashbacks may look different per episode; no previews, episodes end on a cliffhanger (owner, 8 Dec) | The owner's answers on the series page |

## 8 December 2026: Carthage's counters in dark green, without a rim

| Decision | Why |
|---|---|
| **Carthaginian counters are dark green (`#1f4a2c`, the column `#28543a`) and the default counter has no wood rim (`wood-face`)** (owner, 8 Dec, Scene thread, card on the counter trial; [#220](https://github.com/ChrisKre/hannibal-studio/issues/220)). The grain shows through the paint; `wood-worn` and `wood-clean` stay as named styles. Carthage's realm plates on the campaign map stay Tyrian purple | His comments on the element canvases asked for a darker green and no brown padding; of four drawn options he chose both together |

## 8 December 2026: the campaign map in the Gilded look

| Decision | Why |
|---|---|
| **Realms on the campaign map are drawn Gilded** (owner, 8 Dec, Map thread, on the [design canvas](https://claude.ai/artifact/Bqs5N9oJqMNuS8pUB9gbay)): raised plates in the side's colour over antique evening light and a teal sea, a gold edge, stronger relief, the woods kept. Rome crimson, Carthage Tyrian purple | Of six experiments and four mixes he chose this one; the blended colours before looked muddy |
| **The edge shows how sure we are**, per stretch of border: solid gold where a fact fixes it, dashed for a reading, dotted where disputed. **Allies are hatched**, not plated. **Shapes follow coasts, rivers and ridges.** **Realm names in gold set into the plates.** **Growth and spotlight are animations** tied to events ([#211](https://github.com/ChrisKre/hannibal-studio/issues/211)-[#214](https://github.com/ChrisKre/hannibal-studio/issues/214)) | The promise "true or marked" becomes visible on the map; solid plates expose every edge, so the edges must be drawn with care and say what backs them |

## 8 December 2026: the storyboard starts from cast lists and element canvases

| Decision | Why |
|---|---|
| **The next Rhône storyboard starts with a cast list per beat and the element catalogue** (owner, 8 Dec, on [#178](https://github.com/ChrisKre/hannibal-studio/issues/178); proposal in [design](design/scene-elements.md)). First the catalogue of the elements the pilot needs ([#182](https://github.com/ChrisKre/hannibal-studio/issues/182)) and cast lists as text the owner approves ([#185](https://github.com/ChrisKre/hannibal-studio/issues/185)); canvases per element drawn by hand at first; then storyboard v3 with placement ([#190](https://github.com/ChrisKre/hannibal-studio/issues/190)). The full tooling (canvas page, release by hash, placement words, feedback to code: #183, #184, #186-#189) follows once the cast lists prove useful | Storyboard reviews mixed what is shown, how it looks and where it stands; each round fixed one and broke another. This tests the split on the real pilot within days and builds only what v3 needs. The page's open questions on #178 stay open |

## 8 December 2026: every piece of the owner's feedback is picked up

| Decision | Why |
|---|---|
| **The nightly Read run picks up all of the owner's feedback on the pages, across the whole workflow** (owner, 8 Dec, in the Scene thread): storyboard cards, cast lists, element canvases and any other comment under `episodes/` in the Episode pages store; whatever has no rule of its own becomes an issue by the general rule ([routines](routines.md#read-daily), step 7). For a quick back and forth the owner tells the thread in the project, which reads the store at once and writes back the issue it filed, so the night run does not file it twice | Feedback left on a page and never read is lost work; the night run is the safety net, the thread the fast path |

## 8 December 2026: storyboard feedback for the scene designer

| Decision | Why |
|---|---|
| **The owner gives storyboard feedback per card with boxes, must change or suggestion, an element, a time range and free text** (owner, 8 Dec, [#158](https://github.com/ChrisKre/hannibal-studio/issues/158)). Thirteen boxes in six groups, each naming who acts: keep (keep it, do more), true to the sources (more than the facts, wrong on the map), story and clarity (unclear, logic, picture and narration), look, motion and timing (pace, camera, reading time), technical (render error, sound). One list in `src/scene/feedback.ts` | A box tells the agent what kind of change it is, which lane acts and when it is done, even without text |
| **Feedback goes in rounds**: "Send to the designer" hands all comments at once, and the round becomes one issue per lane instead of one per comment. Script comments stay one issue each | The designer starts the next version from the whole batch; a long episode would otherwise open dozens of issues |
| **Each version answers each comment** (`answered`, or `declined` with why), marks changed and kept cards, and the owner gets a message with the link to the tab | He sees at once what his comments led to |
| **The storyboard stays a board on the episode page**, not a free canvas (7 Dec stands) | Confirmed with the proposal |

## 8 December 2026: how the river is drawn

| Decision | Why |
|---|---|
| **Close views draw the river's real banks, wide views a smoothed painted line** (owner, 8 Dec, on [#169](https://github.com/ChrisKre/hannibal-studio/issues/169); built in [#176](https://github.com/ChrisKre/hannibal-studio/issues/176); options in [design](design/rivers-and-textures.md)). Close: the river surface from the Copernicus water body mask, only water joined to the river, with round banks. Wide: the computed line simplified and rounded, one stroke per river, painted (damp bank, shallow edge, deep middle, no white edge line). The banks fade into the line as the camera pulls out | The owner disliked the jagged band with a white edge; the river being crossed should look like a river. The banks are today's river, so they go into [What no fact backs](map.md#what-no-fact-backs) when built |
| **Textures from the owner get a trial first** ([#175](https://github.com/ChrisKre/hannibal-studio/issues/175)): walls, roofs, wood, papyrus, tinted and lit by our own light, compared with the flat painting | He will supply them later; whether they become part of the look is decided on the trial stills |

## 7 December 2026: the film is made in the painted look

| Decision | Why |
|---|---|
| **The painted look is the look of the film** (owner, 7 Dec, having seen the half minute in both; closes [#69](https://github.com/ChrisKre/hannibal-studio/issues/69)). A scene's stills and the preview draw it unless told `--look fresco`. Fresco stays in the code for comparison and is no longer developed | The owner chose with both in front of him; the style guide was already written for the painted look |

## 7 December 2026: Map, Script and Research active for the pilot

| Decision | Why |
|---|---|
| **Active lanes are now Map, Script and Research** (owner, evening of 7 Dec). Studio app and Harness pause; the nightly routines keep running | The pilot's first phase: the painted look ([#69](https://github.com/ChrisKre/hannibal-studio/issues/69)) and the stage to the Rhône ([#32](https://github.com/ChrisKre/hannibal-studio/issues/32)), the pilot passage's script, and the facts it needs. Scene and Studio app take over a lane once the script draft is checked |
| **The painted look is built in two halves**: first ground, rivers, path, woods, snow, light and paper, then wood counters, standards, sheets and lettering. Fresco stays the default until the owner has compared both on the half minute | Each half can be looked at on its own; nothing the owner approved changes without `--look painted` |

## 7 December 2026: production roles, the storyboard in versions, and who picks up what

Settled by the owner on the open topic [#148](https://github.com/ChrisKre/hannibal-studio/issues/148) ([design](design/production-roles.md)): he followed all eight recommendations. Nothing is built or scheduled until a story is labelled `ready`.

| Decision | Why |
|---|---|
| **The screenwriter, map designer and scene designer are skills of the one assistant** (`script`, `map`, `scene`), as decided on 5 Dec. Their drafts stay in [design/roles/](design/roles/) and each moves to `.claude/skills/` after its step of the pilot has been done by hand with it and corrected | The plan's rule: a skill is written after its work was done once by hand |
| **Tone in layers**: the series brief ([#125](https://github.com/ChrisKre/hannibal-studio/issues/125)) sets the channel's voice; an episode, or a part, gets an optional `tone` line only where it differs. A part's tone wins over the episode's, the episode's over the brief's | One voice, exceptions written down where they apply |
| **No style document per episode.** The visual brief (storyboard, #113) opens with a header: stages and extents, theme and palette, light rungs, counters, standards, effects, open looks, and `needs` (one `lane:map` issue each). The scene designer writes it, the map designer builds from it | [style.md](style.md) stays the one rulebook; one file per episode cannot drift from it |
| **The storyboard comes in versions**: `version`, `fidelity` (`board`, `animatic`, `film`), `changes` (which of the owner's comments each version answers) and `approved`, set only in a pull request the owner approves | The owner sees each iteration and what changed, up to the final version |
| **The owner sees the storyboard as a tab on the episode page**: beat cards with stills and source tags, comments and ticks per card, turned into issues by the Read run as for scripts. A free canvas only if the board proves too stiff | One page per episode; comments already work there |
| **Each role's queue is read from the files** (script, brief and its `made_from`, scene, open issues), not from a new status; a `npm run due` command lists it later | Nothing extra to keep in step |
| **The pilot is the Rhône half of episode 4, every step by hand**: Script, Research and Map first; Scene and Studio app take over a lane once the script draft is checked. Routines are scheduled only after the chain has run end to end | At most three active lanes; the chain is learned before it is automated |
| **Export aims at 4K (3840 × 2160) at 30 frames a second**, a ProRes master for DaVinci (layers with alpha in ProRes 4444), measured on one minute of the pilot before it is fixed | The highest quality the owner asked for, at half the render time of 60 |
| **The storyboard has no checker agent of its own for now**: `npm run check` judges its source tags. An agent comes once [#145](https://github.com/ChrisKre/hannibal-studio/issues/145) settles what a picture may show | A checker needs rules to check against |

## 7 December 2026: the look of the videos

Settled by the owner on the style sheet (three rounds of mock-ups, 6 and 7 December) and on [#66](https://github.com/ChrisKre/hannibal-studio/issues/66). The numbers and stills are in the [style guide](style.md). Nothing of it is in the code yet: the studio draws the fresco look until the painted look is built beside it ([#69](https://github.com/ChrisKre/hannibal-studio/issues/69)).

| Decision | Why |
|---|---|
| **The videos are designed in the painted campaign-map look**, built from separate layers: ground, rivers, path, woods, snow, light, paper, troops, standards, words. It is built in the code beside fresco, and the owner compares both on the real film (#69) | The fresco look approved at gate G3 did not match what the finished videos should look like; every element must be animatable on its own |
| **The style has two levels: a house style shared by every campaign, and a campaign theme on top** (light, palette, material, lettering, ornament) | Later campaigns (Caesar, the Huns, British and German history) get their own look from a new theme, not new drawing code; "that makes the app flexible and adjustable to create new videos easily" |
| **Hannibal theme: palette A in evening light.** The wall-painting and Mediterranean palettes stay on file as alternatives. Mosaic ground and the pale old-map palette are dropped | The owner asked for "golden hour and antique" and picked A in every round |
| **Light is a ladder of day, evening, golden hour and night; evening is the default.** It follows the hour the script or episode names and moves continuously when time is fast-forwarded. Each hour names its fact or is marked as an assumption. The time plate shows in the preview and is hidden in the film ([#146](https://github.com/ChrisKre/hannibal-studio/issues/146)) | The owner liked day and evening and saw uses for golden hour; timelines should be derived from facts and sources, above all in battles of several days |
| **Counters are painted wood blocks in two styles (worn and clean), both kept; a scene or a group in it names which.** Each has a plain state and a hero state for close scenes. Glazed tile and bronze are dropped | "The troops must be simple but they are also the main characters in some parts"; bronze shone too bright; owner and agent should switch styles easily |
| **Standards come in three ranks, and a portrait sits inside the cloth of rank 1.** The banner on the wooden pole stays. The rank 3 pennant, the coin and the disc on the pole are not taken | The owner is happy with ranks 1 and 2 and their detail; minor figures need a simpler one, still to be found ([#143](https://github.com/ChrisKre/hannibal-studio/issues/143)) |
| **Lettering is Cinzel; scroll, cards and tags are one sheet between parchment and papyrus; no meander** | Picked on the sheet; full papyrus was too much |
| **A first pilot of one or two minutes from the Rhône half comes before eight minutes**, in this order: decisions and style guide, the painted look in the repo as a theme, the pilot | The longest film so far is 39 seconds; the owner wants to try a first video soon |

Still open, each with its discussion: the rank 3 standard, portraits and emblems ([#143](https://github.com/ChrisKre/hannibal-studio/issues/143)); walled towns ([#144](https://github.com/ChrisKre/hannibal-studio/issues/144)); what a picture may show beyond its fact, visible tags, woods, and which effects come first ([#145](https://github.com/ChrisKre/hannibal-studio/issues/145)).

## 7 December 2026: the Alps video becomes 20 minutes, from the Rhône to Italy

| Decision | Why |
|---|---|
| **The Alps video is one 20-minute episode from the Rhône to the plain of the Po** (owner, 7 Dec, in the Alps outline thread on [#28](https://github.com/ChrisKre/hannibal-studio/issues/28)): episodes 4 (*Über die Rhône*) and 5 (*Über die Alpen*) of outline v1 become one, about 8 minutes of Rhône and 12 of Alps, about 2,400 to 2,600 German words. The series then has 30 episodes. Replaces "the Alps video stays at 8 to 10 minutes" (6 Dec) | The Rhône crossing is a real battle with a stratagem (Hanno upstream, the Gauls caught from behind), which fits the channel's focus on battles and strategy; one line from Scipio arriving three days late to Scipio waiting in the Po valley; episode 4 alone was thin for 20 minutes, and the series aims at about 20 minutes an episode |
| **Review time per minute is still measured, on the Rhône half first**: the owner reviews the episode in two halves (facts, storyboard, scene), and the Rhône half gives the number before the Alps half is committed | The 6 Dec reason stands: the owner's 8 hours a week set the pace, and doubling the length roughly doubles his review |
| Built on the owner's go-ahead (7 Dec): the merged episode file `ueber-die-alpen` (number 4) with the Rhône half's outline and gaps; the later episodes are renumbered. Its title and question are proposals for the owner. Before the film: the stage from the Rhône to the Po (Map, [#32](https://github.com/ChrisKre/hannibal-studio/issues/32)) and a 20-minute render (Export); neither blocks outline or script | Design only, as the owner asked |

## 7 December 2026: the order of work, and Research, Harness and Studio app active

| Decision | Why |
|---|---|
| **Active lanes are now Research, Harness and Studio app** (owner, 7 Dec). Library, Map and Script pause; the nightly Read routine keeps running | The next three steps need exactly these lanes; Map (style guide #68) and Script (nightly proposals #124) come back at step 4 |
| **Order of work** (owner, 7 Dec): 1. the outline checker ([#123](https://github.com/ChrisKre/hannibal-studio/issues/123), with [#122](https://github.com/ChrisKre/hannibal-studio/issues/122)), and the book gates #84 to #87 in parallel on the owner's side; 2. the Alps outline ([#28](https://github.com/ChrisKre/hannibal-studio/issues/28)); 3. the episode page ([#114](https://github.com/ChrisKre/hannibal-studio/issues/114)), then page comments ([#115](https://github.com/ChrisKre/hannibal-studio/issues/115)); 4. nightly proposals ([#124](https://github.com/ChrisKre/hannibal-studio/issues/124)), the style guide ([#68](https://github.com/ChrisKre/hannibal-studio/issues/68)), the visual brief ([#113](https://github.com/ChrisKre/hannibal-studio/issues/113)), the narration voice ([#116](https://github.com/ChrisKre/hannibal-studio/issues/116)). The series brief ([#125](https://github.com/ChrisKre/hannibal-studio/issues/125)) starts when the owner gives its details | The checker first, so new facts (Hoyos after gate #86) reach the outline; the outline before the page, because the page shows it |

## 7 December 2026: the series outline, and keeping it current

Settled by the owner on [#107](https://github.com/ChrisKre/hannibal-studio/issues/107) and the open topic [#121](https://github.com/ChrisKre/hannibal-studio/issues/121) ([design](design/series-outline.md)). He followed every recommendation on #121. Nothing is built until a story is labelled `ready`: [#122](https://github.com/ChrisKre/hannibal-studio/issues/122) facts linked to events, [#123](https://github.com/ChrisKre/hannibal-studio/issues/123) stale episodes and scripts, [#124](https://github.com/ChrisKre/hannibal-studio/issues/124) nightly proposals, [#125](https://github.com/ChrisKre/hannibal-studio/issues/125) the series brief.

| Decision | Why |
|---|---|
| **Outline v1 (31 episodes) stands as the working draft** (merged in #120). It is not approved as final: the series question, threads, order and questions stay open on the design page | The owner is happy with it; details come later |
| **The channel's focus is battles and strategy.** Details follow in the series brief (#125) | The owner's direction for the series |
| **New facts never rewrite the story silently.** Every new fact is linked to an event; a check marks the episodes and scripts it has not reached; a nightly run turns each mark into a checked proposal (script beats judged by the fact-checker) | The owner wants the guarantee that new facts reach outline, episodes and scripts, with a checker in the process |
| **Changes to an episode at `outline` that touch only `events` and `gaps` merge themselves.** Questions, titles, order, scripts and every later status wait for the owner | Those changes come from verified facts and cost the owner no review time |
| **The proposals come from a run of their own, right after the nightly Read run** | Read stays one job; the proposals see the night's facts |
| **The episode in production and the next three are firm**: a change to them needs the owner's decision. Later episodes stay loose while research fills gaps | His review goes to what is made next |

## 7 December 2026: episode pages, the visual brief, and the way from script to video

Settled by the owner on the open topic [#110](https://github.com/ChrisKre/hannibal-studio/issues/110) ([design](design/episode-pages-and-pipeline.md)). The owner agreed to the proposal and followed every recommendation. Nothing is built until a story is labelled `ready`: [#112](https://github.com/ChrisKre/hannibal-studio/issues/112) episode files, [#113](https://github.com/ChrisKre/hannibal-studio/issues/113) visual brief, [#114](https://github.com/ChrisKre/hannibal-studio/issues/114) episode page and series overview, [#115](https://github.com/ChrisKre/hannibal-studio/issues/115) comments into issues, [#116](https://github.com/ChrisKre/hannibal-studio/issues/116) narration.

| Decision | Why |
|---|---|
| **Each episode has a status on its own file in git** (`content/episodes/ID.json`): `outline`, `draft`, `review`, `locked`, `published`. Not on the script, which may have several drafts | One status per episode; git keeps the truth, as decided for events |
| **`draft` is enough to build the video**: brief, scene, test voice and draft films start while the script is unfinished, with DRAFT and TEST marks on every frame. **`review`** is reached automatically when the fact-checker finds no unsupported sentence (*changed 26 Dec 2026: with the owner's yes to the Film*). **`locked`** (the owner approved the script, every questionable fact and the sample) and **`published`** are set only by the owner, through a pull request he approves | The video is not held up by polishing; the two steps that matter for the channel stay his |
| **One private page per episode, and one series overview**, rebuilt from the files after every change: status and what it still needs, the script beat by beat with facts, events and inline warnings, open questions, threads, callbacks and links. An Artifact page now, like the book gate page; it moves into the studio app once the editor exists. The first real page is the Alps video, with its outline ([#28](https://github.com/ChrisKre/hannibal-studio/issues/28)) | Works from the phone and already saves comments; the editor comes in step 2 |
| **The owner's comments and ticks on the page are saved in its store; the daily Read run turns new ones into issues**, in its gate-notes step. It never ticks, approves or changes a status | One run reads the owner's pages; no new schedule |
| **A visual brief (the storyboard) per script, beat by beat**, in its own file (`content/briefs/ID.json`): stage and extent, camera, what happens, layers, counters and standards, time of day and weather with how sure, effects from the catalogue, words on screen, a source tag per element. Written by the Scene lane, which asks Map for missing ground. **The owner approves it once per episode**, ticking beats he wants changed | A one-line `see` per beat is enough for half a minute, not for twenty; the brief is approved before a scene exists, and an agent builds the scene from it |
| **The way from script to video** has 13 steps (outline, script, fact-checker, brief, map work, scene, narration, draft film, silent test, release check, final render, final cut in DaVinci, release), listed with who does each in the [design](design/episode-pages-and-pipeline.md#part-3-from-script-to-published-video). The owner says yes six times: the episode's question, the storyboard, the scene in the preview, the voice once, the facts before release, and the release | His 8 hours a week go where only he can decide |
| **The Export lane owns the narration** (the studio's German text-to-speech, beat lengths from its audio); the Script lane keeps a pronunciation list for names | One lane for one step; no new lane |

## 7 December 2026: events above facts, files in git with a query index, and what comes first

Settled by the owner on the open topic [#100](https://github.com/ChrisKre/hannibal-studio/issues/100) ([design](design/fact-context.md)). The owner accepted every recommendation ("ok to all"). Nothing is built until a story is labelled `ready`.

| Decision | Why |
|---|---|
| **Context goes on a layer of events above facts.** Facts stay as they are (one claim, its passages, its words). An event is something that happened once; it names the facts of every source that tell it, and carries who, where, when and its order (before, after, part of). The format is still open on the design page; nothing is built until the owner settles it | A fact alone says neither which town nor when; the same event told by four sources must not become four unconnected facts |
| **Facts, events and the rest stay as files in git; a query index is rebuilt from them.** In memory or SQLite (`node:sqlite`), never edited or committed. Agents read through read-only query commands and write only through files and pull requests. A graph database only at tens of thousands of facts across campaigns ([#104](https://github.com/ChrisKre/hannibal-studio/issues/104)) | Git keeps history and review for every change; the links an episode needs are answered in seconds by an index; the index can be swapped later without touching the files |
| **The Alps come first as events**: about 25 events in order with places and days ([#106](https://github.com/ChrisKre/hannibal-studio/issues/106)), after the format and check ([#105](https://github.com/ChrisKre/hannibal-studio/issues/105)); the Alps outline (#28) builds on them | The video in production needs order, places and days most; topics can filter events later |
| **The Read routine keeps running** in today's format; its facts are linked to events later | Facts stay valid under the new layer; linking costs the same later, and the library does not wait |
| **The fact-verifier judges places and times too**: what a source states like a claim; a reckoned date as arithmetic from the facts it names; a guess is told as a guess | Context is evidence too, and often weaker than the fact |
| **An ancient place on today's map is a claim** with a source and how sure it is (`certain`, `likely`, `guessed`, `disputed`); coordinates are data from a gazetteer such as Pleiades, with provenance and licence, never cited to an ancient writer. The map draws only certain places firmly | Most identifications are modern readings, and an unnamed place depends on the route shown |
| **A first draft outline of the series** (about 30 episodes, Saguntum to Zama, with threads) is written before the Alps video, as a draft for the owner ([#107](https://github.com/ChrisKre/hannibal-studio/issues/107)) | Callbacks need setups planted in early episodes |

## 6 December 2026: a daily routine reads the library

Settled by the owner, who followed every recommendation ([#79](https://github.com/ChrisKre/hannibal-studio/issues/79), [design](design/daily-fact-routine.md), after one hand run). These **replace** "Routines grow the knowledge base for the videos on the plan, not at large" (5 Dec) for the owner's library.

| Decision | Why |
|---|---|
| **A daily Read routine turns the library into facts from a queue the owner orders**: `now` (the video in production), `next` (the next video or campaign), `background` (every page not yet read). It replaces Grow once switched on; Verify stays. It is switched on only after [#81](https://github.com/ChrisKre/hannibal-studio/issues/81), [#82](https://github.com/ChrisKre/hannibal-studio/issues/82) and a test that a scheduled run can read the library ([#88](https://github.com/ChrisKre/hannibal-studio/issues/88)) | The owner wants a knowledge base that grows over time and across campaigns, with his priorities first |
| **Background reading is allowed, but only while no `now` or `next` pages wait** | The video being made is never starved by reading for later |
| **Questionable facts**, which the owner signs before a video is released: those with a rival (`disputed_by`), those resting on one modern book alone, those the verifier ever found `partly` or `unsupported`, those read by text recognition, and interpretations. Every other fact a video uses is covered by the random sample of about 10 | His review goes where an error is likeliest |
| **About 30 facts a run**, the size rule's limit, so a day's pull request merges itself. Raised only if the verifier's reports stay readable | No change to the size rule; one pull request a day |
| **Facts from the owner's books may merge themselves** when the run's own full check in the library is pasted into the pull request, and Verify judges them again the next day where the library is | GitHub cannot read the books; two checks in the library stand in for it |
| **A modern historian's own view is written as his reading** ("Goldsworthy argues…"), naming the ancient passage where his endnote gives one; a page that only retells an ancient text already in the library adds no fact. Interim, until [#46](https://github.com/ChrisKre/hannibal-studio/issues/46) settles the canon | The hand run: 20 of about 35 statements on three pages were already facts from Polybius |
| **Each book is read only after its own gate**: about 10 pages compared with their images, as G6 was for *The Punic Wars* ([#84](https://github.com/ChrisKre/hannibal-studio/issues/84)–[#87](https://github.com/ChrisKre/hannibal-studio/issues/87)) | Text layers and recognition differ from book to book |

## 6 December 2026: verified facts in drafts, the owner's approval before release

Settled by the owner, while discussing a daily routine that turns the library into facts ([#79](https://github.com/ChrisKre/hannibal-studio/issues/79), [design page](design/daily-fact-routine.md), open). The routine itself is not decided.

| Decision | Why |
|---|---|
| **Verified facts the owner has not signed may be used in video drafts. Before a video is released, the owner approves every questionable fact it uses** (signs it `checked`), besides the random sample of about 10 | The knowledge base can grow faster than the owner can review it; his time goes to the facts a published video actually rests on and could get wrong. Which facts count as questionable was settled the same day (above) |
| **Interim: Polybius rules on the snow at the pass.** Goldsworthy's snow building up on the path (`goldsworthy-snow-on-path`) is kept as a rival reading of `snow-lying-on-summit`; the scripts keep Polybius (snow around the heights, [#39](https://github.com/ChrisKre/hannibal-studio/issues/39)). Only this case: which source rules in general stays open in [#46](https://github.com/ChrisKre/hannibal-studio/issues/46) | The owner, after the hand run found the difference. Polybius is the ancient witness; Goldsworthy retells him and goes further. Until a script can record a ruling, the three Alps scripts warn that they use a disputed fact without saying so |

## 6 December 2026: step 1.6 approved; Library, Map and Export active, then G6 and Research for Export

Settled by the owner (gate G4, [#14](https://github.com/ChrisKre/hannibal-studio/issues/14), closed 6 Dec). Gates G1 ([#5](https://github.com/ChrisKre/hannibal-studio/issues/5)), G2 ([#7](https://github.com/ChrisKre/hannibal-studio/issues/7)) and G3 ([#11](https://github.com/ChrisKre/hannibal-studio/issues/11)) were closed the same day; their decisions are recorded below (steps 1.2b, 1.3 and 1.5).

| Decision | Why |
|---|---|
| **Step 1.6 is approved**: the scene `content/scenes/alpen-30s-a.json` with the route as one theory, and the read-only preview (`npm run preview`) | The owner watched the preview and closed gate G4. Export (step 1.7) may start |
| **Gate G6 is approved: book ingest is trusted** (owner, 6 Dec, [#26](https://github.com/ChrisKre/hannibal-studio/issues/26)). The owner compared the ten pages of the G6 page (*The Punic Wars* against *The Fall of Carthage*) and found the body text read correctly | Research may write facts on the owner's books. What failed is text read from maps and plans inside pages (p201, the Cannae plan): kept out of passages by [#62](https://github.com/ChrisKre/hannibal-studio/issues/62); reading the plans themselves is [#77](https://github.com/ChrisKre/hannibal-studio/issues/77) |
| **Active lanes are now Library, Map and Research** (owner, 6 Dec, after G6). Export pauses | Facts from the owner's books (#29) can start; no thread was working on Export, and the film (1.7) follows once there are facts to show |
| **Active lanes are now Library, Map and Export** (owner, 6 Dec). Script pauses; Research waits | Script has nothing to do until the Alps facts are ready (G7); the film (1.7) is the last build step of step 1; facts from the owner's books need gate G6 first |
| **Still open, not settled by the gate:** `poebene` #2 (partly supported) and the length of the half minute (39.1 s) | Kept under open questions in [plan](plan.md#waiting-for-the-owner) until the owner decides them |

## 6 December 2026: the route's label

Settled by the owner, from options with a recommendation (step 1.6a, [#12](https://github.com/ChrisKre/hannibal-studio/issues/12)).

| Decision | Why |
|---|---|
| **The route's label on screen: "eine mögliche Route: Col Clapier"** | Says plainly that it is one of several; the pass's name names the theory, not a source |

## 6 December 2026: snow on the peaks, not on the pass

Settled by the owner, from options with a recommendation ([#39](https://github.com/ChrisKre/hannibal-studio/issues/39)).

| Decision | Why |
|---|---|
| **`passhoehe` #3 is reworded** to "Auf den Gipfeln ringsum liegt schon Schnee.", and **snow is painted only on the peaks around the pass**, never on the saddle | Polybius 3.54.1 has snow gathering περὶ τοὺς ἄκρους, "around the heights" (Shuckburgh: "on the heights"); Paton's "on the summit" narrows it. The fact `snow-lying-on-summit` was narrowed to the Greek and verified again; a fresh fact-checker found the new sentence supported |

## 6 December 2026: step 1.4 approved, script A reworded

Settled by the owner, from options with a recommendation (gate G2, [#7](https://github.com/ChrisKre/hannibal-studio/issues/7); step 1.4, [#8](https://github.com/ChrisKre/hannibal-studio/issues/8)).

| Decision | Why |
|---|---|
| **Step 1.4 is approved**: the `fact-checker` agent | It found no unsupported sentence in script A and caught all three planted errors (two as unsupported, the snow-storm as partly) |
| **Two partly supported sentences of script A are reworded** (5 Dec): `angriff` #1 "Dann greifen sie doch an."; `berg` "Vor allem Pferde und Lasttiere gehen verloren. Weniger durch den Feind, sagt Polybius – mehr durch den Berg." | Polybius gives no time for the attack, and his "not so much from the men as from the places" is a comparison, not an exclusion. A fresh fact-checker found both new sentences supported: 10 supported, 1 partly (the snow, decided separately), 0 unsupported |

## 6 December 2026: parallel lanes, GitHub workflow, video length, editor

Settled by the owner, from options with a recommendation.

| Decision | Why |
|---|---|
| **Work is split into lanes** (Research, Script, Map, Scene, Studio app, Export, Harness), one per thread, each owning its folders ([lanes](lanes.md)) | Threads and routines can run in parallel without editing the same files |
| **Work is asked for in GitHub issues** (story, bug, contradiction, chore; epics for themes), and milestones are the plan's steps | One place to ask, track and close work. A milestone closes only when the owner approves its step |
| **Threads and routines branch and open pull requests; only the owner merges**, except `routine` pull requests. This replaces "commit only when the owner asks" | Work does not wait for a go-ahead to commit, and nothing reaches `main` unseen |
| **The repo stays the source of truth.** An issue that decides or teaches something closes only through a pull request that writes the outcome into a file | An agent with only a clone must have everything it needs |
| **Shared files have one writer.** `handover.md` and plan's "Built" are rewritten by the pull request that ends a step; every other pull request carries a Handover section | Every parallel session rewriting `handover.md` would collide |
| **Milestones are videos, lanes work in parallel** ([lane roadmap](plan.md)). Each lane has its own stories; lanes meet at gates the owner approves; at most three lanes are active, first Script, Library and Map. "Stop after each step" becomes "stop at each gate in your lane" | The owner's books, the map and the app can all be worked on while the script waits for facts |
| **A Library lane brings the owner's books in** (Word, PDF, scans, photos), into the private library. **The library lives in the project's cloud folder, with a copy on the owner's PC** (decided 6 Dec 2026, [#49](https://github.com/ChrisKre/hannibal-studio/issues/49)): cloud sessions set `HANNIBAL_LIBRARY` to it and extract and research there; the PC copy is for offline work. Never in git. PDF and scan reading leaves the "left out" list | The Alps video needs more than the free texts |
| **The cloud folder is the library's master; the PC copy is a mirror** ([#49](https://github.com/ChrisKre/hannibal-studio/issues/49)). Books are added and extracted only in the cloud folder; the PC copy is synced one way and never edited. The library keeps a manifest of every file's `sha256`, and library commands refuse to run on a copy whose manifest differs | Two writable copies drift apart and give two different texts for one page; one writer and a hash check rule that out |
| **The studio may use packages for reading books** ([#49](https://github.com/ChrisKre/hannibal-studio/issues/49)): `pdfjs-dist` for text layers, `tesseract.js` for scans, more when a measurement shows the need. Each goes in through a pull request that names it, its licence and what it is measured on | Good extraction matters more than having no packages; TypeScript stays the only language |
| **Facts carry topic labels** ([#49](https://github.com/ChrisKre/hannibal-studio/issues/49)): `topics`, one to three from a fixed list in one file that the check enforces. Start list: `weather`, `terrain`, `army`, `elephants`, `cavalry`, `supply`, `peoples`, `command`, `politics`, `navy`; a label is added only when a video needs it. People, peoples and places become fields (`who`, `where`) naming ids, added when the map or the army card needs them. `kind` stays as it is. The researcher sets labels; the verifier does not judge them. Search by label: `npm run find` | Scripts and scenes ask "all weather on the Alps"; free tags drift, and a fixed list keeps search reliable |
| **The first book is Goldsworthy's *The Punic Wars*** ([#49](https://github.com/ChrisKre/hannibal-studio/issues/49)) | Good text layer, printed pages known, and *The Fall of Carthage* has the same pages to proofread against |
| **Books are cited by printed page** ([#49](https://github.com/ChrisKre/hannibal-studio/issues/49)) where the print edition is known; otherwise by chapter and section, never by a PDF's own page number. Text extractions without page breaks are search aids only | A viewer or reviewer must find the sentence in the book itself |
| **Images wait until the first book's text is trusted** ([#49](https://github.com/ChrisKre/hannibal-studio/issues/49)): no image reading before gate G6 on *The Punic Wars*. Maps are then read as leads and marked readings, never as facts; we always draw our own map and never show another's image | The Alps video needs facts from text first; the image process ([design](design/book-ingest-and-fact-labels.md)) builds on the book pipeline |
| **Scripts and scenes may be built before their facts are approved, and with invented test content**, to test components. Anything below verified is highlighted everywhere, test content is marked TEST and kept apart, and nothing below verified or invented reaches a published video ([evidence](evidence.md#test-content)) | The owner's request: test camera, effects and scenes anywhere on the map without waiting for research |
| **Small pull requests merge themselves; big ones wait for the owner.** A size rule in CI decides from the paths and numbers a pull request changes ([lanes](lanes.md#workflow)); agents are refused pushes to `main` and merges by the shell guard. Until the repository has GitHub Pro, nothing on GitHub's side enforces this | The owner reviews what matters, within 8 hours a week. No agent judges its own pull request |
| **The Alps video stays at 8 to 10 minutes** (replaced 7 Dec: 20 minutes, Rhône and Alps). **Later videos aim at 20 to 40 minutes**, once the owner's review time per minute is measured on the Alps video | The owner's 8 hours a week set the pace; longer videos are planned from a real number |
| **A studio app is where videos are assembled**: scene list, play button, timeline, inspector for labels, popups, captions and camera. Clips, subtitles and a timeline file go to DaVinci for the final cut | The owner's wish: an After Effects with GeoLayers, but simple. The final cut stays outside, as before |
| **Step 1.6 gets a read-only preview** (play button, time slider, beats). **The editor comes in step 2**, built from the owner's corrections to that preview | Replaces "an editor only when corrections show what it must do": the owner wants it, and step 1 shows what it needs |
| **Scenes made by an agent are an open design topic** ([agent-scene-authoring](design/agent-scene-authoring.md)), to be settled before the editor is built | What the editor is for depends on how much of a scene the agent makes |

## 5 December 2026: step 1.5 approved, the map

Settled by the owner, who followed every recommendation ([map](map.md)).

| Decision | Why |
|---|---|
| **Step 1.5 is approved**: the Alps stage as in `renders/map/alps/overview.png`, 90 × 50.6 km, from the Arc valley over Col Clapier to the plain of the Po | It holds the ascent, the pass and the plain in one 16:9 picture |
| **Lakes and reservoirs are painted as level ground, never as water**, natural ones included | The ground under a reservoir (Mont-Cenis) is unknown, and the water body mask cannot tell a reservoir from a natural lake. Showing a lake as water would need a source that it existed then |
| **Rivers: at least 20 km² of land above them; on the plain only 250 km² or more** | Legible on the whole stage; on the plain the surface model cannot route water, and courses have moved since 218 BC |
| **The pass is framed no closer than about 15 km across** | The data is 30 m; closer views turn soft |
| **No GeoTIFF package**: the studio's own reader on `node:zlib` | Same bytes as `geotiff` 3.0.5 on real tiles, quicker, and no further dependencies |

## 5 December 2026: step 1.2b approved, the tone of the narration

Settled by the owner, from options with a recommendation.

| Decision | Why |
|---|---|
| **Step 1.2b is approved** | 33/33 facts verified, 4 of 4 planted errors caught, both routines switched on |
| **Tone: dramatic, with a few explaining lines** where the sources disagree or a reason needs saying | Short, tense sentences hold the viewer; an explaining line is where the honesty goes ("so Polybius, bei Livius …") |

## 5 December 2026: facts verified by an agent, routines in the cloud

Settled by the owner, from options with a recommendation. These **replace** two earlier decisions: "Only a person sets `checked`" stays true, but a person no longer checks every fact; and "No scheduled agents for now" is reversed.

| Decision | Why |
|---|---|
| **A new status, `verified`**, between `compared` and `checked`. Only a separate **fact-verifier** agent gives it, from the claim, the hook and the full passages, without the researcher's quoted words or reasoning. It lapses like `compared` | Whoever wrote a fact tends to confirm it. A reader who sees only the sources does not, and the owner's time goes to the story |
| **The owner resolves only contradictions**, plus a **random sample of about 10 facts per video**, which they sign as `checked` | The sample measures how often the verifier is wrong. A verifier is independent of the writer, but not of the model |
| **Contradictions are GitHub issues** labelled `contradiction`, with both passages quoted. `npm run status` lists the open ones | Notifications, a thread to answer in, and closed when resolved |
| **What is not a contradiction is fixed by the agents**: an unsupported fact is narrowed, researched again or withdrawn; a rival with a source is written as a rival | Only what needs the owner's judgement reaches the owner |
| **Scheduled routines run as cloud agents** on the GitHub repository. Each run works on a branch and opens a pull request labelled `routine` | They run whether the owner's PC is on or not |
| **A routine's pull request merges itself** when the check and tests pass in GitHub Actions and it carries no `contradiction` label | Findings must not pile up. Every change stays in git history |
| **Routines grow the knowledge base for the videos on the plan**, not at large | "No feature without a video that needs it" holds for facts too |

## 5 December 2026: starting fresh

The project is rebuilt from its docs and a few surviving files. The owner accepted these recommendations from the step 0 report ([step-0-report.md](step-0-report.md)).

| Decision | Why |
|---|---|
| **Narration in German**, for German-speaking viewers 35+. Facts stay in English with their passages; scripts are German | The channel's audience prefers complex analysis in their own language |
| **The Alps video aims at 8 to 10 minutes** (replaced 7 Dec: 20 minutes, Rhône and Alps) | Long enough for the genre, short enough that every sentence can be compared and checked |
| **One language: TypeScript on Node.** Rust only if a measurement asks for it: routing every march over 30 s, building the terrain over 5 min, or the simulation returns | Drawing must stay in the browser. Measured terrain removes most of what Rust did |
| **`travel.rs` is ported with its numbers unchanged**, when a video needs routes (step 2) | The costs were tuned |
| **Measured elevation: Copernicus GLO-30** | Free, with a credit line, including for videos that earn money |
| **The assistant may download public-domain texts** (Paton's Polybius, Jones's Strabo, Foster's Livy), recording where each came from | No evidence ever arrived last time |
| **The half minute in step 1 shows one theory's route** (Col Clapier), dashed and labelled as one possible route. The ambush is placed only "on the ascent" | Readable without sound, and honest about the place |
| **`checked` is signed by the owner** in their own terminal and stored as a hash in `content/checks/`. Before publishing, commits there are signed with a key only the owner holds | No check in a shared shell can tell the owner from an assistant |
| **Films are rendered on this PC with the graphics card off** | Byte-identical films need the same rasteriser. Graphics drivers change |
| **Old docs are history** (`docs/history/`). The four binding docs, scenes and routes stay | Learn from them without copying their status |
| **The owner reviews 8 hours a week** | Work is batched to fit it |
| **The narration voice is made by the studio** (German text-to-speech), not recorded by the owner. Chosen in step 2; step 1 is judged without sound | The owner asked for it. The voice's licence must allow videos that earn money |
| **Private GitHub remote** | Backup and history; nothing under copyright is ever pushed |

## 5 December 2026: voice, troops, moods and facts

Settled by the owner after seeing mock-ups. The pictures no longer exist; the scripts that drew them were removed on 26 December 2026.

| Decision | Why |
|---|---|
| **The videos have a voice**, the owner's or a voice actor's | Captions alone cannot carry tension. Lengths come from the recording |
| **The voice comes later,** and is left out of step 3.5 | The owner wants to reach the second video first, with the steps in order |
| **Troops are tiles**, each worth a fixed number of men. Probably flatter than in the mock-up, to be refined together | Viewers can count them, and a tile that disappears shows a loss |
| **A crowd of small painted soldiers is a second style**, to be tried beside the tiles | Up close it feels like an army. Looks are settings, so both can exist |
| **Four moods are made here:** unknown, danger, storm, relief | They must know where the army is and what the story says. The mock-up told the story without words |
| **Facts have the form shown in the plan.** A number that the map uses stays in the army file, and the fact points to it. A number that the map does not use stays in its fact | Each number has one home, and rival numbers have a place too |
| **Sources can be PDFs and other documents,** not only translated books | That is how most research comes |

Proposed by an assistant, and the owner did not object:

| Decision | Why |
|---|---|
| **The finish stays in the video editor:** final colour, grain, glow, transitions, sound | It has to match across the whole video, footage included |
| **Documents under copyright stay outside git and outside anything published** | They may be used for research, but not passed on |
| **Moods come right after scripts** | They are set for a part of the story, and that needs beats |
| **Scenery is a blend of mock-ups A and B,** with more detail | The owner liked both, and wanted more detail. A fits the map, B has the better ground |

## 5 December 2026: from map studio to video studio

The owner asked for research, script writing and a knowledge base to become part of the project. The decisions below were proposed by an assistant, and taken over when the owner asked for this documentation.

| Decision | Why |
|---|---|
| **The knowledge base comes before any agents** | Agents without shared facts would each work from memory, and nothing in the content is checked yet |
| **One assistant with skills, not an agent for each craft** | Scene and camera are in the same file, and framing depends on what stands where. Each handover between agents loses information |
| **The fact checker is a separate agent** | Whoever wrote a script tends to confirm it. A reader who knows only the script and the sources does not |
| **What can be calculated is checked by code** | It is cheaper, gives the same answer every time, and runs after every change |
| **Facts, script and scene are three layers** | One fact serves many videos. Mixed with camera angles it could not be used again |
| **Facts are small JSON files, without a database** | The editor, history and checks work on such files already, and a few thousand are few |
| **A status `compared`, below `checked`** | Otherwise every single fact waits for the owner. This way the owner checks only what a video uses |
| **Scripts are made of beats, and scenes can take their times from them** | With fixed seconds, one longer sentence means moving everything after it by hand |
| **No scheduled agents for now** | Findings would pile up faster than one person can review them |
| **The simulation is parked** until about three videos are out | It is the largest part of the old plan, and no planned video needs it |
| **Final cutting stays outside** | Good video editors exist. The studio delivers shots, subtitles and a rough cut |

## Earlier

| Decision | Why |
|---|---|
| **Videos before simulation** | Armies already follow dated routes, so videos of the march need no simulation |
| **The first video has a flat camera** | A tilted one needs a 3D renderer, which is tried out on its own first |
| **No modern roads for ancient marches** | They say nothing about 218 BC. Ways are found over the land, between places that the sources name |
| **No geospatial MCP server** | General ones offer geometry that the project already has, and map services give modern roads. An assistant is helped most by tools that know this map, which is what `./studio` is. It can itself be offered as an MCP server later |
| **Only a person sets `checked`** | Otherwise the word would mean nothing |
# Decisions that hold

What the owner has settled and what is true today, by subject. **Binding.** Each date opens the [full log](decisions/2026-12.md), with the reason, what was not chosen and the owner's words; decisions that were replaced stand only there. To reopen one, bring a new reason to the owner. What is still open is in [plan.md](plan.md#waiting-for-the-owner).

**Writing down a new decision:** a section at the top of the log, and here one line, in place of the line it replaces.

## The channel

- The videos are in German, for viewers of 35 and over; facts, roles and docs are in English. [5 Dec][5c] [17 Dec][17a]
- The focus is on battles and strategy. [7 Dec][7c]
- An episode lasts 20 to 25 minutes. The Alps video is one 20-minute episode, from the Rhône to the plain of the Po. [7 Dec][7e] [27 Dec][27a]
- The series has 30 episodes as a working draft, not as a final list. [7 Dec][7c] [7 Dec][7e]
- Each episode is its own story with its own shape, never the same shape twice in a row. It has a title card and ends on a cliffhanger, without a preview. [8 Dec][8g] [17 Dec][17a]
- The narrator is dramatic and tense, with a few explaining lines where the sources disagree. [5 Dec][5e]
- Rival theories may appear when they make the story better, always said as theories. [15 Dec][15a]

## Truth

- An agent verifies facts, another one checks scripts, and neither has seen how they were written. Only the owner signs a fact as `checked`. [5 Dec][5d] [5 Dec][5a] [earlier][0]
- The owner is asked about contradictions between sources, about every questionable fact before release, and about a random sample of about 10 facts per video. [5 Dec][5d] [6 Dec][6f] [6 Dec][6g]
- Questionable is a fact with a rival, one that rests on a single modern book, one the verifier ever doubted, one read by text recognition, and an interpretation. [6 Dec][6g]
- A modern historian's view is told as his reading. [6 Dec][6g]
- Drafts may use facts that are not approved, and invented test content, marked everywhere. A published film may not. [6 Dec][6a] [6 Dec][6f]
- Events stand above facts and carry who, where and when. An ancient place on today's map is a claim of its own, with how sure it is. [7 Dec][7a]
- Facts are small files in git; the index for questions is rebuilt from them. [7 Dec][7a] [5 Dec][5a]
- Snow lies on the peaks around the pass, not on the pass: Polybius rules there. The route's label is "eine mögliche Route: Col Clapier". [6 Dec][6c] [6 Dec][6d] [6 Dec][6f]

## From a book to a film

- **The owner says yes four times per episode: Story, Storyboard, Film, Release.** A yes is always the merge of a pull request whose title starts with "Yes:". A comment is never a yes. The steps: [workflow](workflow.md). [17 Dec][17a]
- A beat sheet comes before the script. The dramaturg writes it, the screenwriter turns it into German. The showrunner looks after the whole series and writes no beats. [17 Dec][17a] [8 Dec][8g]
- New facts never change a story silently. Only an outline's events and gaps may change without the owner, and the episode in production and the next three are firm. [7 Dec][7c] [17 Dec][17b]
- An episode's status is `outline`, `draft`, `review`, `locked` or `published`. `review` comes with the owner's yes to the Film; the last two are his. [7 Dec][7b] [26 Dec][26f]
- A storyboard starts from a list of what each beat shows and comes in versions. The owner comments card by card, and each new version answers every comment. [8 Dec][8d] [7 Dec][7g] [8 Dec][8b]
- All the owner's comments on the pages are picked up, wherever he leaves them. [8 Dec][8c]
- **The agent makes the whole scene first; the owner corrects it and may add single things.** What he changed by hand is locked. [15 Dec][15a] [25 Dec][25a]
- The script of episode 4's Rhône half was refined first; its scenes, voice and music are redone from it. [26 Dec][26a] [22 Dec][22a]

## The look

- **There is one look, the block style:** a dark, serious 3D ground seen from high above, without a tilted camera, finished with thin ink lines and soft depth. Rules and numbers: [style guide](style.md), `data/block-style.json`. [26 Dec][26b] [26 Dec][26h] [25 Dec][25b]
- Every picture is drawn with the kit in `scratch/blocks/`. Pages about looks that are out are deleted; the one exception is the page of old elements, which nobody takes as a model. [26 Dec][26e] [27 Dec][27a]
- **One empire has one colour everywhere:** Carthage dark green, Rome red, Saguntum violet. [8 Dec][8j] [26 Dec][26b]
- A block means troops, a round piece means one person, a portrait square means a main character. Hannibal rides with eight small guards, four on wide maps; the guard is a guess and marked as one. There are no standards. [26 Dec][26b] [27 Dec][27b]
- The light follows the hour that the story names; without a source for the hour it is marked as a guess. [7 Dec][7f]
- The lettering is Cinzel. [7 Dec][7f]

## The campaign map

- **One block stands for 1,000 men,** and every block is 0.5 % of the picture's width. Horse are longer blocks, elephants one block with tusks, fewer than 1,000 men one small piece with the number in words, an unknown number a plain slab. [27 Dec][27a] [27 Dec][27c]
- An army carries one big sign, and the army itself is the arrow: a column with its leader in front, a trail behind, a dashed plan ahead. [27 Dec][27c] [26 Dec][26c]
- A realm's colour is strongest at the border and fades inwards. The border is a row of small blocks: closed is firm, gaps are a reading, wide gaps are disputed. Allies are striped. [26 Dec][26c]
- A city's size shows its historical importance and changes only when a fact says so. The story decides whether it is hidden, named or highlighted. [27 Dec][27a]
- The map shows roads, towns, ports, ships and a mine when the story needs them. What no fact backs is marked as invented. [26 Dec][26c]
- The story lights the map: a spotlight, fog, and battle scars that stay. [26 Dec][26c]

## Battles

- **Fights are slow and heavy.** The tempo is that of the test clip, in one small file. A fight that decides something gets 30 to 90 seconds, a skirmish 15 to 20, and a beat may last longer than its words. [27 Dec][27a] [27 Dec][27b]
- In a battle a block has no fixed number of men. Only the ratio between the two sides is right. [27 Dec][27a]
- A fallen block tips over and lies there, dark, until the scene ends. [27 Dec][27c]
- In battles every block carries the sign of its unit. [27 Dec][27c]
- Shields and weapons show only in the front rank and only close up. A formation needs a source for that army: tight lines at the Rhône and Cannae, shields overhead only at New Carthage in 209 BC. [27 Dec][27c]
- Archers and other kinds of troops stay out until a video needs them and a source is found. [26 Dec][26b]
- A siege looks like the picture of Saguntum: a walled city on its real hill, units on the walls, a wall that breaks open, six siege pieces. [26 Dec][26b]
- Camps close up: an uneven palisade for Carthage and the Gauls, a square with ditch and streets for Rome. [26 Dec][26h]
- What the Rhône film needs is built first. Large battles are designed now and built for Cannae, the film that tests the battle kit. [27 Dec][27a] [15 Dec][15a]

## Adventure scenes

- **The map tells the story; adventure scenes are few,** and an adventure scene never explains the map. A normal map scene does that afterwards. [27 Dec][27d] [25 Dec][25c]
- They are drawn, serious, dark and fierce, like a dark anime. [25 Dec][25c] [26 Dec][26h]
- When a person weighs what to do, each way out appears as a scene behind the face. There is no menu of choices. [26 Dec][26i]
- Hannibal wears the dark, closed helmet with the green crest. [26 Dec][26i]

## Ground and rivers

- Heights are measured data (Copernicus GLO-30); the same data gives the same map. No modern roads for ancient marches. [5 Dec][5c] [earlier][0]
- Lakes and reservoirs are drawn as level ground, never as water. [5 Dec][5f]
- Close pictures show the river's real banks, wide ones a smoothed line. [8 Dec][8a]
- The pass is shown no closer than about 15 km across. [5 Dec][5f]

## Voice, sound and film

- The studio delivers the finished film. DaVinci is an option. [15 Dec][15c]
- The studio makes the German voice. [5 Dec][5c]
- Music is free music for now, with the credit in the description. Sound starts sparse. [15 Dec][15c]
- Subtitles are a German file beside the video, not in the picture. [15 Dec][15c]
- Every episode opens with intro C, for now. [16 Dec][16a]
- Films aim at 4K with 30 pictures a second. [7 Dec][7g]
- **The same files give the same film** on the same setup. A picture follows from the scene file and its second; only a fight may be worked out from its first second. Films are rendered with the graphics card off. [26 Dec][26g] [27 Dec][27b] [5 Dec][5c]
- Each video's public sources page lives on GitHub Pages, in a repository of its own. [15 Dec][15d]

## The studio's code

- One language: TypeScript on Node. Rust or another language only after a measurement. [5 Dec][5c] [26 Dec][26g]
- One renderer (three.js 0.170.0) draws the editor, the stills and the film. [26 Dec][26g]
- No feature without a video that needs it now. New editor features come from use in a film. [26 Dec][26f]
- Packages are allowed for reading books, each with its licence and a measurement. [6 Dec][6a]
- No graph database before tens of thousands of facts, and no simulation before about three videos. [7 Dec][7a] [5 Dec][5a]

## The library

- The owner's books stay in the private library, never in git and never in anything published. Its cloud folder is the master, the PC a mirror. [6 Dec][6a] [5 Dec][5b]
- A book is read only after the owner has compared about ten of its pages. Books are cited by printed page. [6 Dec][6g] [6 Dec][6a]
- Reading for later happens only while nothing waits for the film in production. [6 Dec][6g]
- Maps in books are leads, never facts, and are never shown. [6 Dec][6a]

## Working together

- **Work starts on the owner's word.** The agent finds or creates the issue, and every pull request names one, except those of the scheduled routines. [27 Dec][27a] [27 Dec][27b]
- **Lanes are labels;** none is switched on or off. [27 Dec][27a]
- Small pull requests merge themselves when the check passes, big ones wait for the owner, and nobody pushes to `main`, which GitHub protects. [6 Dec][6a] [26 Dec][26f]
- The repository is public and is the source of truth. [26 Dec][26f] [6 Dec][6a]
- One assistant with skills; only independent checks are separate agents. A skill is written after its work was done once by hand. [5 Dec][5a] [7 Dec][7g]
- Read, Verify, Propose and Product owner are off until the owner says otherwise. Showrunner and Dramaturg run on Saturdays. [26 Dec][26f] [22 Dec][22a]
- Each feature gets one folder in `docs/features/`: what is true, the formats, what is open, and the evidence. [27 Dec][27d]
- The owner has about 8 hours a week. His time goes to taste and truth. [5 Dec][5c] [15 Dec][15c]

[27d]: decisions/2026-12.md#27-december-2026-1846-one-folder-per-feature
[27c]: decisions/2026-12.md#27-december-2026-1807-how-units-meet-look-and-count
[27b]: decisions/2026-12.md#27-december-2026-evening-the-tempo-of-the-test-clip
[27a]: decisions/2026-12.md#27-december-2026-slow-battles-blocks-that-count-on-the-campaign-map-lanes-as-labels
[26i]: decisions/2026-12.md#26-december-2026-thoughts-are-shown-behind-the-face-then-on-the-map
[26h]: decisions/2026-12.md#26-december-2026-the-block-style-gets-more-depth
[26g]: decisions/2026-12.md#26-december-2026-one-renderer-the-old-scenes-come-first
[26f]: decisions/2026-12.md#26-december-2026-the-rules-follow-what-happens
[26e]: decisions/2026-12.md#26-december-2026-one-map-one-set-of-pieces
[26c]: decisions/2026-12.md#26-december-2026-the-campaign-map-in-blocks
[26b]: decisions/2026-12.md#26-december-2026-the-look-is-dark-3d-ground-with-units-of-blocks
[26a]: decisions/2026-12.md#26-december-2026-the-rhône-halfs-script-now-its-scenes-in-blocks-later
[25c]: decisions/2026-12.md#25-december-2026-a-map-from-above-with-adventure-moments-in-a-dark-anime-look
[25b]: decisions/2026-12.md#25-december-2026-the-map-is-seen-from-high-above
[25a]: decisions/2026-12.md#25-december-2026-what-the-scene-editor-is-for
[22a]: decisions/2026-12.md#22-december-2026-the-script-from-the-beat-sheet-is-good-enough-to-go-on
[17b]: decisions/2026-12.md#17-december-2026-the-routines-follow-the-new-steps
[17a]: decisions/2026-12.md#17-december-2026-a-beat-sheet-before-the-script-and-four-yeses-per-episode
[16a]: decisions/2026-12.md#16-december-2026-the-intro-sting
[15d]: decisions/2026-12.md#15-december-2026-where-the-sources-pages-live
[15c]: decisions/2026-12.md#15-december-2026-the-finished-film-without-davinci
[15a]: decisions/2026-12.md#15-december-2026-the-studio-thought-big
[8j]: decisions/2026-12.md#8-december-2026-one-empire-one-colour
[8g]: decisions/2026-12.md#8-december-2026-a-showrunner-for-the-series-as-a-weekly-routine
[8d]: decisions/2026-12.md#8-december-2026-the-storyboard-starts-from-cast-lists-and-element-canvases
[8c]: decisions/2026-12.md#8-december-2026-every-piece-of-the-owners-feedback-is-picked-up
[8b]: decisions/2026-12.md#8-december-2026-storyboard-feedback-for-the-scene-designer
[8a]: decisions/2026-12.md#8-december-2026-how-the-river-is-drawn
[7g]: decisions/2026-12.md#7-december-2026-production-roles-the-storyboard-in-versions-and-who-picks-up-what
[7f]: decisions/2026-12.md#7-december-2026-the-look-of-the-videos
[7e]: decisions/2026-12.md#7-december-2026-the-alps-video-becomes-20-minutes-from-the-rhône-to-italy
[7c]: decisions/2026-12.md#7-december-2026-the-series-outline-and-keeping-it-current
[7b]: decisions/2026-12.md#7-december-2026-episode-pages-the-visual-brief-and-the-way-from-script-to-video
[7a]: decisions/2026-12.md#7-december-2026-events-above-facts-files-in-git-with-a-query-index-and-what-comes-first
[6g]: decisions/2026-12.md#6-december-2026-a-daily-routine-reads-the-library
[6f]: decisions/2026-12.md#6-december-2026-verified-facts-in-drafts-the-owners-approval-before-release
[6d]: decisions/2026-12.md#6-december-2026-the-routes-label
[6c]: decisions/2026-12.md#6-december-2026-snow-on-the-peaks-not-on-the-pass
[6a]: decisions/2026-12.md#6-december-2026-parallel-lanes-github-workflow-video-length-editor
[5f]: decisions/2026-12.md#5-december-2026-step-15-approved-the-map
[5e]: decisions/2026-12.md#5-december-2026-step-12b-approved-the-tone-of-the-narration
[5d]: decisions/2026-12.md#5-december-2026-facts-verified-by-an-agent-routines-in-the-cloud
[5c]: decisions/2026-12.md#5-december-2026-starting-fresh
[5b]: decisions/2026-12.md#5-december-2026-voice-troops-moods-and-facts
[5a]: decisions/2026-12.md#5-december-2026-from-map-studio-to-video-studio
[0]: decisions/2026-12.md#earlier
