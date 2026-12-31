# Decisions that hold

What the owner has settled and what is true today, by subject. **Binding.** Each date opens the full decision, with the reason, what was not chosen and the owner's words; decisions that were replaced stand only there, in [the folder](decisions/2026-12.md). To reopen one, bring a new reason to the owner. What is still open is in [plan.md](plan.md#waiting-for-the-owner).

**Writing down a new decision:** a file of its own, `docs/decisions/YYYY-MM-DD-NAME.md`, [like this one](decisions/2026-12-30-one-file-per-decision.md), and here one line, in place of the line it replaces, that ends with the date as a direct link to that file. The log of December is closed.

## The channel

- The videos are in German, for viewers of 35 and over; facts, roles and docs are in English. [5 Dec][5c] [17 Dec][17a]
- The focus is on battles and strategy. [7 Dec][7c]
- An episode lasts 20 to 25 minutes. The Alps video is one 20-minute episode, from the Rhône to the plain of the Po. [7 Dec][7e] [27 Dec][27a]
- **Hannibal: the film of the Rhône half is finished before new scripts or map tools begin.** Work the owner has ordered goes on. [30 Dec](decisions/2026-12-30-rhone-film-first.md)
- The series has 30 episodes as a working draft, not as a final list. [7 Dec][7c] [7 Dec][7e]
- The Caesar series tells the war in Gaul and the civil war, 58 to 44 BC, in two seasons of 12 and 10 episodes ([outline](../series/caesar/knowledge/outline.md)). The first works on its own; titles may still change. [30 Dec][30d] [30 Dec][30f]
- Each episode is its own story with its own shape, never the same shape twice in a row. It has a title card and ends on a cliffhanger, without a preview. [8 Dec][8g] [17 Dec][17a]
- **Scripts are told after the model of HistoryMarche:** a [narrator who sees the whole field](storytelling.md#the-narrator), both plans with their reasons, long sentences for the reasons and short ones at the turn. Tried on Cannae; all other episodes are retold in order, beginning with episode 1. The Caesar series follows it too. [30 Dec][30g] [30 Dec][30h]
- **Each type of series has its own storytelling blueprint.** This one is for war series. A map film is told as [an investigation](../series/explainer/knowledge/storytelling.md): one question that returns, the trace before its explanation, and our own doubts. [30 Dec][30g] [30 Dec][30blueprint]
- Rival theories may appear when they make the story better, always said as theories. [15 Dec][15a]

## Truth

- An agent verifies facts, another one checks scripts, and neither has seen how they were written. Only the owner signs a fact as `checked`. [5 Dec][5d] [5 Dec][5a] [earlier][0]
- The owner is asked about contradictions between sources, about every questionable fact before release, and about a random sample of about 10 facts per video. [5 Dec][5d] [6 Dec][6f] [6 Dec][6g]
- Questionable is a fact with a rival, one that rests on a single modern book, one the verifier ever doubted, one read by text recognition, and an interpretation. [6 Dec][6g]
- A modern historian's view is told as a guess ("wohl", "vermutlich"); he is named aloud only where the dispute is itself the story. [30 Dec][30g]
- Ancient writers are named aloud only where they disagree; all sources stand on the page of sources. [29 Dec][29w]
- **When a new book has been read, the owner sees what it changes, one list per episode.** Wrong or disputed sentences are corrected at once and shown beside the old ones; story changes wait for his yes; an episode being filmed changes only for a real mistake. [How](workflow.md#when-a-new-book-changes-a-finished-script). [30 Dec][30book]
- **Caesar series: Caesar is witness of his own war.** Places, marches and units are told plainly; motives, blame, praise and the numbers of enemies and dead always with his name. His silences are told, and later writers who agree are no proof. This goes before the rule above in that series. [30 Dec][30e]
- Caesar series: the battle near Bibracte is shown north-west of Toulon-sur-Arroux, and the film says that the place is presumed. [30 Dec][30bib]
- **A disputed fact told as plain holds back the release, never the work before it.** By then the beat says that the writers differ, or gives a [reason](features/series-story/formats.md#scripts-contentscriptsidjson) why nothing needs saying there. [30 Dec][30disputed]
- Drafts may use facts that are not approved, and invented test content, marked everywhere. A published film may not. [6 Dec][6a] [6 Dec][6f]
- Events stand above facts and carry who, where and when. An ancient place on today's map is a claim of its own, with how sure it is. [7 Dec][7a]
- Facts are small files in git; the index for questions is rebuilt from them. [7 Dec][7a] [5 Dec][5a]
- Snow lies on the peaks around the pass, not on the pass: Polybius rules there. The route's label is "eine mögliche Route: Col Clapier". [6 Dec][6c] [6 Dec][6d] [6 Dec][6f]

## From a book to a film

- **The owner says yes four times per episode: Story, Storyboard, Film, Release.** A yes is always the merge of a pull request whose title starts with "Yes:". A comment is never a yes. The steps: [workflow](workflow.md). [17 Dec][17a]
- **The Story is one yes for the beat sheet and the script together, after he has heard the script.** A beat sheet alone does not wait for him. [30 Dec][30yes]
- **A new style starts with one script;** no second one is written in it before he has said yes to the first. [30 Dec][30yes]
- A beat sheet comes before the script. The dramaturg writes it, the screenwriter turns it into German. The showrunner looks after the whole series and writes no beats. [17 Dec][17a] [8 Dec][8g]
- New facts never change a story silently. Only an outline's events and gaps may change without the owner, and the episode in production and the next three are firm. [7 Dec][7c] [17 Dec][17b]
- An episode's status is `outline`, `draft`, `review`, `locked` or `published`. `review` comes with the owner's yes to the Film; the last two are his. [7 Dec][7b] [26 Dec][26f]
- A storyboard starts from a list of what each beat shows and comes in versions. The owner comments card by card, and each new version answers every comment. [8 Dec][8d] [7 Dec][7g] [8 Dec][8b]
- **Every storyboard uses each open idea for its episode, or says why not,** in every series. [30 Dec](decisions/2026-12-30-storyboards-answer-ideas.md)
- All the owner's comments on the pages are picked up, wherever he leaves them. [8 Dec][8c]
- **The agent makes the whole scene first; the owner corrects it and may add single things.** What he changed by hand is locked. [15 Dec][15a] [25 Dec][25a]
- **The Rhône half of episode 4 is `rhone-uebergang-d`,** nine long scenes on two maps, told by the narrator; the older versions are deleted. [30 Dec][30film] [30 Dec][30rhone]
- **The Alps half of episode 4 is `alpenuebergang-a`,** 10:43 long. Both halves become one script when the scenes of the Alps are built. [30 Dec][30alps]

## The look

- **Few long scenes, few cuts.** A cut only where the story changes its place, few maps, and the same place always from the same view. [29 Dec][29y]
- **A scene says on which bank of a river each army stands,** by its facts or openly as a guess, and is refused where the picture differs. [30 Dec](decisions/2026-12-30-which-bank.md)
- **Every new or changed storyboard says where each army stops on the wide map, and the next film takes it over there.** The owner sees a map of all stops. [30 Dec](decisions/2026-12-30-where-every-army-stops.md)
- **Nobody walks on or through a river:** boats, rafts or swimming that is drawn. Troops move slowly. [29 Dec][29y]
- **There is one look, the block style:** a dark, serious 3D ground seen from high above, without a tilted camera, finished with thin ink lines and soft depth. Rules and numbers: [style guide](style.md), `data/block-style.json`. [26 Dec][26b] [26 Dec][26h] [25 Dec][25b]
- **One exception to the camera: a battle map may open along a line and show the land from the side in the gap,** first in Caesar episode 1. **At Ilipa the field is a sundial,** and the light follows the hour there, noon included. [31 Dec](decisions/2026-12-31-the-land-may-be-cut-open.md)
- **The series of data-driven map explainers has no fixed look:** the video idea comes first, then its map, from the [six styles tried](design/map-styles.md) or a new one. The block style is Hannibal's. [30 Dec][30b]
- **The episode on place names is told with road signs at night:** a dark country in which each place in -ow or -itz glows as a yellow place sign. [30 Dec][30c]
- **Every picture of a war series is drawn with the film's own code, storyboards too,** never with a sketch tool of its own. **The series sets how its troops look,** small men for Hannibal and Caesar; a scene changes that only to try something out. [30 Dec](decisions/2026-12-30-one-code-for-every-picture.md)
- Pages about looks that are out are deleted, the page of old elements too. [26 Dec][26e] [30 Dec](decisions/2026-12-30-everything-legacy-goes.md)
- **One empire has one colour everywhere:** Carthage dark green, Rome red, Saguntum violet. [8 Dec][8j] [26 Dec][26b]
- **Close up, troops shown as blocks are few and large,** 9 to a unit of foot, each kind with an outline of its own and a pale slope at its front. The campaign map and films with small men are not touched. [30 Dec](decisions/2026-12-30-large-blocks.md)
- A block means troops, a round piece means one person, a portrait square means a main character. Hannibal rides with eight small guards, four on wide maps; the guard is a guess and marked as one. There are no standards, but for the commander's banner on the campaign map. [26 Dec][26b] [27 Dec][27b] [29 Dec][29a]
- The light follows the hour that the story names; without a source for the hour it is marked as a guess. [7 Dec][7f]
- **The book style covers everything that tells:** signs, date, chapter and caption. Its headings are easy to read and in dark ink, because red belongs to Rome. Names on the map stay in Cinzel. The other sign styles stay available. [30 Dec][30look] [7 Dec][7f]
- **The low sun, its dark nights and its weather are the light of every war series from now on,** Hannibal and Caesar, without a setting: [style guide](style.md#light). [30 Dec](decisions/2026-12-30-low-sun-is-the-default.md)
- **The target look of every war series is the low sun:** warm light on the fight, long shadows, dark land around it, on a richer ground, river, smoke and fire ([picture](style.md#the-target)). The workshops work towards it. [30 Dec][30target]
- **What is only planned, feared, remembered or told is shown on a page:** the land there turns into the parchment of the scorched chronicle, and the figures on it keep the colour of their side. [30 Dec](decisions/2026-12-30-a-page-for-what-does-not-happen.md)
- **Light is worked on first,** then terrain and trees, water, the signs and cards, fire and fog, cities and camps: every colour is judged in the light. [30 Dec][30look]

## The campaign map

- **Shown as blocks, one stands for 1,000 men,** and every block is 0.5 % of the picture's width. Horse are longer blocks, elephants one block with tusks, fewer than 1,000 men one small piece with the number in words, an unknown number a plain slab. [27 Dec][27a] [27 Dec][27c]
- **Who leads an army on the campaign map is a standard flown from the side of a pole,** its cloth moving in a west wind and answering the march, large while the story is about him: every commander has one, with a portrait or, until one is drawn, a letter. The sign on the pole and the end of the cloth tell the side: an eagle and a straight end with a fringe for Rome, a disc in a crescent and three points for Carthage. Portraits are for Hannibal, both Scipios, Fabius, Marcellus and Hasdrubal. [30 Dec](decisions/2026-12-30-side-flown-standard.md)
- **Commanders of one side at one place share one pole,** the first one's flag on top and the others as pennants below; the poles of enemies step and lean apart. No flag turns against the wind. [30 Dec](decisions/2026-12-30-one-pole-per-side.md)
- **His men are small, one for 500.** They march as one column, unit behind unit, at a calm pace, and arrive with him; a scene can ask for loose bands or a closed square. The army told about is shown whole, the others small and quiet. [28 Dec][28m], [29 Dec][29march], [22:18][29size]
- **The map over time shows the commanders** at the place of the last event that has them there in person. [28 Dec][28n]
- **Men stand beside them there only where a checked fact counts them**, one for 1,000, or for more where land is tight. [29 Dec][29m] [29 Dec][29x]
- **Nobody stands where nobody can stand,** in trials too: no man, block or boat in the water without something that carries him, camped in high mountains, on a city, or in another unit he does not fight. The studio moves an army to the nearest good land, at most as far as its camp is wide, or refuses the picture; an exception is written down with its reason. [29 Dec][29x]
- An army shown as blocks carries one big sign, and the army itself is the arrow: a column with its leader in front, a trail behind, a dashed plan ahead. [27 Dec][27c] [26 Dec][26c]
- A realm's colour is strongest at the border and fades inwards. The border is a row of small blocks: closed is firm, gaps are a reading, wide gaps are disputed. Allies are striped. [26 Dec][26c]
- A city's size shows its historical importance and changes only when a fact says so. The story decides whether it is hidden, visible, named, lit or large, and can never change who holds it. [27 Dec][27a] [28 Dec][28a]
- A city changes only through an event of the story that names its fact. [28 Dec][28a]
- **Cities stand on their hill, in the land:** a rise of the same rock and grass as the map, walls that follow the coast, houses of one size, the holder's colour in the soil and on the chief roof; also a city that lay flat gets a low rise. Eight have plans of their own; a town that matters to an episode may get one of four general pieces. [29 Dec][29hill] [28 Dec][28a]
- **A city appears, lights up at night, is besieged and burns, and changes hands,** only when the story and a fact need it. [29 Dec][29hill]
- All other towns are a few small houses on the land itself, without a plate, the soil round them in their holder's colour. Without a fact about the holder the soil is plain earth. [29 Dec][29hill] [28 Dec][28j]
- A camp is a bank round its army. [28 Dec][28a]
- The map shows roads, towns, ports, ships and a mine when the story needs them. What no fact backs is marked as invented. [26 Dec][26c]
- The story lights the map: a spotlight, fog, and battle scars that stay. [26 Dec][26c]
- **The camera stands still on this map:** two or three fixed views an episode, and a dive only before a battle map. [29 Dec][29c]
- **What happens between armies in the land plays on this map,** not on a separate, closer one; close stages are for the places where men meet. [29 Dec][29wide]
- **37 tools tell the story on this map,** a first set to be refined. Each sentence brings at most one new sign, which leaves with it; never more than three at once, a sidebar at most twice an episode. [29 Dec][29t]
- **The tools are built step by step, first the signs made of words.** Their look can be switched, and it should feel like the time of the story. **The standard is the ribbon of a medieval book:** what is said runs out of its speaker on parchment, what is only thought stands on a dark veil; every other look can be kept for a single film. [30 Dec](decisions/2026-12-30-speech-on-a-ribbon.md) [29 Dec][29s] [29 Dec][29u] [29 Dec][29z]
- **A speech bubble says only what a source reports.** [29 Dec][29v]
- On the map the owner changes directly what the viewer sees of a city. Who holds a city or an area, and where a border runs, changes only through an event and its fact; he leaves a note for the agent. [28 Dec][28g]

## Battles

- **Fights are slow and heavy.** The tempo is that of the test clip, in one small file. A fight that decides something gets 30 to 90 seconds, a skirmish 15 to 20, and a beat may last longer than its words. [27 Dec][27a] [27 Dec][27b]
- **Fights are seen from a distance,** not close up: the picture is at least 4 km wide. [28 Dec][28b] A short closer moment in real men is the exception, and the owner judges each one. [28 Dec][28l]
- **A film shows its troops in one way from beginning to end: as small men,** also where nobody gives their number. The studio keeps blocks and the living mass as looks. [29 Dec][29y] [28 Dec][28l]
- Men may leave their block's square: they turn, step back, fall and flee one by one. Where the unit stands and how many blocks fall stays. [28 Dec][28l]
- In a battle a block has no fixed number of men. Only the ratio between the two sides is right. [27 Dec][27a]
- **A fight is written as a short order:** who meets whom, from which side, when they first touch, who breaks when. The studio works out the steps; what is set by hand wins. [28 Dec][28f]
- The order's version number decides where the line bends, where blocks fall and which way they flee. Who wins, when, and how many fall never depend on it. [28 Dec][28f]
- March and attack are one movement without a halt. Units side by side turn as one line, or as the order says. [28 Dec][28f] [28 Dec][28e]
- Horse rides off and strikes again, except where a source says that it stayed, as at Cannae. [28 Dec][28f]
- What a unit has lost it lacks in its next fight. Tiredness is not shown. [28 Dec][28f]
- A fallen block tips over and lies there, dark, until the scene ends. [27 Dec][27c]
- **Shown as blocks from beginning to end, troops move with weight,** each kind its own way; a side's usual losses are rounded once. The order alone still says who wins and who falls. [30 Dec](decisions/2026-12-30-blocks-have-weight.md)
- In close pictures the front row of a unit carries its sign, in a marching column every block. [28 Dec][28i]
- A position is raised ground: troops stand on ramparts and walls as on a hill. An unbroken wall is stormed only with ladders, a ram or a tower that a source names. [28 Dec][28a]
- Shields and weapons show only in the front rank and only close up. A formation needs a source for that army: tight lines at the Rhône and Cannae, a tight group with shields in front at the gate of New Carthage in 209 BC. [27 Dec][27c] [28 Dec][28d]
- **Each series has its own sheet of formations,** with the passage for each; what the sheet does not name is not shown. Shields overhead may be shown in the Caesar series, not at New Carthage. [30 Dec](decisions/2026-12-30-formations-per-series.md)
- Archers and other kinds of troops stay out until a video needs them and a source is found. [26 Dec][26b]
- A siege looks like the picture of Saguntum: a walled city on its real hill, units on the walls, a wall that breaks open, six siege pieces. [26 Dec][26b]
- Camps close up: an uneven palisade for Carthage and the Gauls, a square with ditch and streets for Rome. [26 Dec][26h]
- What the Rhône film needs is built first. Large battles are designed now and built for Cannae, the film that tests the battle kit. [27 Dec][27a] [15 Dec][15a]
- **An army that camps comes to life on the map itself,** at every distance, without an extra close-up scene: it marches in, builds or lives in its camp and marches on. Which stop is a camp stands in the list of stops. [31 Dec](decisions/2026-12-31-camp-comes-alive.md)

## Adventure scenes

- **The map tells the story; adventure scenes are few.** [27 Dec][27e] [25 Dec][25c]
- An adventure scene never shows or explains the map. It ends with the chosen way, and a normal map scene explains the plan. [27 Dec][27e]
- Episode 4 has one, the council at the Rhône. The elephants on the rafts and the empty posts at night are told on the map. [27 Dec][27e]
- They are drawn, serious, dark and fierce, like a dark anime. [25 Dec][25c] [26 Dec][26h]
- When a person weighs what to do, each way out appears as a scene behind the face. There is no menu of choices. [26 Dec][26i]
- Hannibal wears the dark, closed helmet with the green crest. [26 Dec][26i]

## Ground and rivers

- Heights are measured data (Copernicus GLO-30); the same data gives the same map. No modern roads for ancient marches. [5 Dec][5c] [earlier][0]
- Water on a map: the natural lakes and lagoons its stage file lists, with today's shores. Every other lake and all reservoirs are level ground. [30 Dec, Caesar][30lake] [30 Dec, Hannibal][30hlake]
- Close pictures show the river's real banks, wide ones a smoothed line. [8 Dec][8a]
- The pass is shown no closer than about 15 km across. [5 Dec][5f]

## Voice, sound and film

- The studio delivers the finished film. DaVinci is an option. [15 Dec][15c]
- The studio makes the German voice. [5 Dec][5c]
- Music is free music for now, with the credit in the description. Sound starts sparse. [15 Dec][15c]
- Subtitles are a German file beside the video, not in the picture. [15 Dec][15c]
- **Every card that fills the picture is a page of one book, the scorched chronicle:** burnt parchment with ink, spears, thorns and battered shields; black pages with gold only for nights, deaths and the fall of a city. Every episode opens with its title card. [30 Dec](decisions/2026-12-30-scorched-chronicle.md)
- **Each series has its own motif in that book:** Hannibal is revenge (burnt, glowing edges, thorns), Caesar ambition (pages soaked in red, flaked gold, laurel; purple instead of black). A new series picks its own. [31 Dec](decisions/2026-12-31-a-motif-for-each-series.md)
- Films aim at 4K with 30 pictures a second. [7 Dec][7g]
- **The same files give the same film** on the same setup. A picture follows from the scene file and its second; only a fight may be worked out from its first second. Films may be drawn with the graphics card (`--card`); a pixel may then differ now and then by one step of 255. [28 Dec][28c] [26 Dec][26g] [27 Dec][27b] [5 Dec][5c]
- Each video's public sources page lives on GitHub Pages, in a repository of its own. [15 Dec][15d]

## The scene editor

- The settings of the selected thing are always at the right. [28 Dec][28e]
- It is built in this order: finding things and notes to the agent, moving units and drawing their paths, encounters. [28 Dec][28e]
- The owner may draw the path of a unit. How the troops take a curve is chosen from a menu, for the whole path or for each section. [28 Dec][28e]
- Things that meet become an encounter that makes its own movement, somewhat different each time; the owner and the agent can both order it. How it works is open. [28 Dec][28e]
- Whole scenes are not built by hand. [25 Dec][25a]

## The studio's code

- **A change to the shared code is finished when the finished scenes it touches have been drawn and looked at again.** A record of what each one draws names them. [30 Dec](decisions/2026-12-30-finished-scenes-seen-again.md)
- **One repository for several series:** a shared engine, editor and collection of effects, and a folder per new series (`series/NAME/`); Hannibal stays in the repository's own folders. Each series has a Claude project of its own. Being tried, step by step. [29 Dec][29r] [30 Dec][30a]
- **A map explainer aims at 20 to 40 minutes.** [30 Dec][30l]
- **The first map explainer** is about German place names, starting with -ow and -itz. [30 Dec][30n]
- One language: TypeScript on Node. Rust or another language only after a measurement. [5 Dec][5c] [26 Dec][26g]
- One renderer (three.js 0.170.0) draws the editor, the stills and the film. [26 Dec][26g]
- No feature without a video that needs it now. New editor features come from use in a film. [26 Dec][26f]
- Packages are allowed for reading books, each with its licence and a measurement. [6 Dec][6a]
- No graph database before tens of thousands of facts, and no simulation before about three videos. [7 Dec][7a] [5 Dec][5a]

## The library

- The owner's books stay in the private library, never in git and never in anything published. Its cloud folder is the master, the PC a mirror. [6 Dec][6a] [5 Dec][5b]
- A book is read only after the owner has compared about ten of its pages. Books are cited by printed page. [6 Dec][6g] [6 Dec][6a]
- Maps in books are leads, never facts, and are never shown. [6 Dec][6a]
- **The books are read in the order of the war,** in batches by blocks of episodes, so that the timeline and the series plan fill early. Read, Propose and Verify run every night. [28 Dec][28h]

## Working together

- **Work starts on the owner's word.** The agent finds or creates the issue, and every pull request names one, except those of the scheduled routines. [27 Dec][27a] [27 Dec][27b]
- **Lanes are labels;** none is switched on or off. [27 Dec][27a]
- Small pull requests merge themselves when the check passes, big ones wait for the owner, and nobody pushes to `main`, which GitHub protects. [6 Dec][6a] [26 Dec][26f]
- The repository is public and is the source of truth. [26 Dec][26f] [6 Dec][6a]
- One assistant with skills; only independent checks are separate agents. A skill is written after its work was done once by hand. [5 Dec][5a] [7 Dec][7g]
- **The scheduled runs take their instructions from [one page](routines.md#every-run);** the tasks themselves only point there. They cover every series, as far as its books can be reached, and only Read and Verify run in the Hannibal project, where the books are. [30 Dec](decisions/2026-12-30-routines-from-one-page.md)
- Product owner is off until the owner says otherwise. Showrunner and Dramaturg run on Saturdays. [26 Dec][26f] [22 Dec][22a]
- Each feature gets one folder in `docs/features/`: what is true, the formats, what is open, and the evidence. [27 Dec][27d]
- The owner has about 8 hours a week. His time goes to taste and truth. [5 Dec][5c] [15 Dec][15c]

[29y]: decisions/2026-12.md#29-december-2026-2055-a-calmer-film-one-kind-of-unit
[29w]: decisions/2026-12.md#29-december-2026-1752-the-narrator-is-a-storyteller
[29r]: decisions/2026-12.md#29-december-2026-1800-one-shared-studio-a-folder-per-series
[29a]: decisions/2026-12.md#29-december-2026-0009-a-banner-for-every-commander
[29b]: decisions/2026-12.md#29-december-2026-0846-each-side-has-its-own-banner
[29c]: decisions/2026-12.md#29-december-2026-1427-the-camera-stands-still-on-the-campaign-map
[29t]: decisions/2026-12.md#29-december-2026-1211-one-sign-per-sentence
[29wide]: decisions/2026-12.md#29-december-2026-1952-the-wide-moments-play-on-the-campaign-map
[29z]: decisions/2026-12.md#29-december-2026-1909-the-medieval-book-is-the-standard
[29hill]: decisions/2026-12.md#29-december-2026-2121-cities-on-their-hill-in-the-land
[29x]: decisions/2026-12.md#29-december-2026-1809-nobody-stands-where-nobody-can-stand
[29v]: decisions/2026-12.md#29-december-2026-1734-what-a-speech-bubble-may-say
[29u]: decisions/2026-12.md#29-december-2026-1726-carved-stone-and-the-medieval-book
[29s]: decisions/2026-12.md#29-december-2026-1654-build-the-map-tools-in-a-look-that-can-be-switched
[29m]: decisions/2026-12.md#29-december-2026-midday-men-beside-their-commander-on-the-map-over-time
[30target]: decisions/2026-12.md#30-december-2026-1834-the-low-sun-is-the-target-look
[30look]: decisions/2026-12.md#30-december-2026-1751-one-hand-for-the-whole-picture-light-first
[30h]: decisions/2026-12.md#30-december-2026-1252-all-episodes-are-told-in-the-new-style
[30blueprint]: decisions/2026-12.md#30-december-2026-1235-map-films-are-told-as-an-investigation
[30g]: decisions/2026-12.md#30-december-2026-1211-scripts-are-told-after-the-model-of-historymarche
[30hlake]: decisions/2026-12.md#30-december-2026-1615-only-natural-lakes-and-lagoons-are-water-on-the-hannibal-maps
[30book]: decisions/2026-12.md#30-december-2026-1548-what-a-new-book-may-change-in-a-finished-script
[30lake]: decisions/2026-12.md#30-december-2026-1600-natural-lakes-are-water-on-the-caesar-maps
[30bib]: decisions/2026-12.md#30-december-2026-1429-the-battle-near-bibracte-is-shown-near-toulon-sur-arroux
[30f]: decisions/2026-12.md#30-december-2026-1120-the-caesar-series-has-22-episodes
[30d]: decisions/2026-12.md#30-december-2026-1103-the-caesar-series-tells-gaul-and-the-civil-war
[30c]: decisions/2026-12.md#30-december-2026-1102-the-place-names-episode-is-told-with-road-signs-at-night
[30b]: decisions/2026-12.md#30-december-2026-1029-the-data-series-chooses-its-look-per-video
[30a]: decisions/2026-12.md#30-december-2026-0716-hannibals-folders-stay-where-they-are
[30l]: decisions/2026-12.md#30-december-2026-1111-map-explainers-last-20-to-40-minutes
[30n]: decisions/2026-12.md#30-december-2026-1051-the-first-map-explainer-is-about-place-names
[30e]: decisions/2026-12.md#30-december-2026-1109-five-rules-for-caesar-as-witness-of-his-own-war
[28n]: decisions/2026-12.md#28-december-2026-2334-commanders-on-the-map-over-time
[30alps]: decisions/2026-12.md#30-december-2026-1802-the-alps-half-is-good
[30rhone]: decisions/2026-12.md#30-december-2026-1322-the-new-rhone-script-is-good
[30film]: decisions/2026-12.md#30-december-2026-1009-the-nine-scene-film-is-good
[29size]: decisions/2026-12.md#29-december-2026-2218-one-man-stands-for-500
[29march]: decisions/2026-12.md#29-december-2026-2018-armies-march-as-one-column
[28m]: decisions/2026-12.md#28-december-2026-2319-the-commander-stands-on-the-map-his-men-are-small-and-go-loose
[28l]: decisions/2026-12.md#28-december-2026-2131-how-single-men-move-and-which-look-does-what
[28j]: decisions/2026-12.md#28-december-2026-1953-small-towns-as-a-few-houses
[28i]: decisions/2026-12.md#28-december-2026-1924-the-front-row-carries-the-sign
[28h]: decisions/2026-12.md#28-december-2026-1743-the-books-are-read-in-the-order-of-the-war
[28g]: decisions/2026-12.md#28-december-2026-1728-what-the-owner-may-change-on-the-campaign-map-directly
[28f]: decisions/2026-12.md#28-december-2026-1608-short-orders-for-fights-and-how-units-go
[28e]: decisions/2026-12.md#28-december-2026-how-the-editor-is-arranged-and-what-is-built-first
[28d]: decisions/2026-12.md#28-december-2026-no-shields-overhead-at-new-carthage
[28c]: decisions/2026-12.md#28-december-2026-the-graphics-card-may-draw-films
[28b]: decisions/2026-12.md#28-december-2026-fights-from-further-away-and-the-alps
[28a]: decisions/2026-12.md#28-december-2026-places-over-time-cities-in-the-land-troops-in-the-terrain
[27e]: decisions/2026-12.md#27-december-2026-the-map-tells-the-story-adventure-scenes-are-the-exception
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
[25c]: decisions/2026-12.md#25-december-2026-a-map-from-above-with-adventure-moments-in-a-dark-anime-look
[25b]: decisions/2026-12.md#25-december-2026-the-map-is-seen-from-high-above
[25a]: decisions/2026-12.md#25-december-2026-what-the-scene-editor-is-for
[22a]: decisions/2026-12.md#22-december-2026-the-script-from-the-beat-sheet-is-good-enough-to-go-on
[30yes]: decisions/2026-12.md#30-december-2026-1627-one-yes-for-beat-sheet-and-script
[17b]: decisions/2026-12.md#17-december-2026-the-routines-follow-the-new-steps
[17a]: decisions/2026-12.md#17-december-2026-a-beat-sheet-before-the-script-and-four-yeses-per-episode
[15d]: decisions/2026-12.md#15-december-2026-where-the-sources-pages-live
[30disputed]: decisions/2026-12.md#30-december-2026-1757-disputed-facts-are-settled-before-the-release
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
[5d]: decisions/2026-12.md#5-december-2026-facts-verified-by-an-agent-routines-in-the-cloud
[5c]: decisions/2026-12.md#5-december-2026-starting-fresh
[5b]: decisions/2026-12.md#5-december-2026-voice-troops-moods-and-facts
[5a]: decisions/2026-12.md#5-december-2026-from-map-studio-to-video-studio
[0]: decisions/2026-12.md#earlier
