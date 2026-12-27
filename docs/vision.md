# What this project is for

A studio for making animated battle-map videos, starting with the Second Punic War, for a YouTube channel. It covers the work from research to finished shots: find out what happened, write the script, set the scene on a real map, direct armies and camera, and export. A person and an AI assistant work on the same readable files.

**The goal behind everything: videos that are entertaining and teach something true.** Each feature should serve one of the two. Accuracy without a story does not hold viewers, and a story on a wrong map is not worth telling.

**The promise to the viewer:** every sentence in a video can be traced to a source, or is openly marked as a guess.

What is built and what comes next is in [plan.md](plan.md), and nowhere else.

## From question to video

| Stage | What happens | Result |
|---|---|---|
| **Research** | Read the sources, collect facts, find what is disputed and what is worth telling | Facts, each with its source, place and date |
| **Script** | Tell the story in short steps, called beats, in a chosen tone | What is said, and which facts it rests on |
| **Voice**, later | The owner or an actor records the script, outside the studio | The length of each beat |
| **Design** | Places, armies, terrain details, plants, buildings, looks | The map and what stands on it |
| **Animate** | Camera, movement, moods, notes, captions, changes | A scene that plays |
| **Check** | Compare script and scene with the facts. Read the script as a bored viewer would | A list of what to correct |
| **Export** | Films, subtitles, and the description with sources and credits | Files for the video editor and for YouTube |

## Three layers

| Layer | Says | Points to |
|---|---|---|
| **Facts** | What is true, where, when, and who says so | Sources, places, routes, armies |
| **Script** | What is told, in which order and tone | Facts |
| **Scene** | What is seen | The script, and the campaign's armies and places |

Each layer points only downwards. A fact knows nothing of cameras, so it can serve many videos, and a corrected fact shows which scripts it touches. Every fact is tied to the map and to a date, so that one can ask what happened near a place at a time.

## Who does the work

- **One assistant, with a skill for each craft:** research, script, scene and camera. The crafts share files and depend on one another, so they are not separate agents.
- **A separate fact checker** that sees the script and the sources, but not the writer's reasoning.
- **Code** for everything that can be calculated: order of events, numbers of men, distances, speeds.
- **The owner** decides on story, look and final wording, and alone can mark something as checked.

[decisions.md](decisions.md) gives the reasons.

## What it should replace, and what it should not

| It should do | Leave to other software |
|---|---|
| Research notes, facts and scripts | Composing music and recording sounds (they come licensed, from catalogues) |
| Map shots: pans, zooms, routes, moving armies, captions | Filmed footage, and the finish: final colour, grain, glow, transitions |
| Camera moves over a map or battlefield, seen from high above | Preparing pictures |
| Moods that tell the story: light, weather, focus, darkness | |
| Staged battles, later simulated ones | A cut by hand, if one is ever wanted (DaVinci, optional) |
| The finished film: the studio's voice, sound and music placed and mixed, intro, end, subtitles (decided 15 Dec, [voice and sound](features/voice-and-sound/README.md)) | |
| Export of finished shots, also with a transparent background, subtitles, and a rough cut in script order | |

So it can take the place of After Effects with a map plug-in for this kind of video. It is not a general replacement for After Effects, nor a video editor.

## Information that runs along

While an army marches, the picture should tell the viewer what matters now: how many men are left, how far they have come, who commands, what the weather was, what the sources say. This is filled from the content wherever possible, so a corrected number is corrected in every video.

## Two scales

- **Campaign map.** The whole western Mediterranean, sharp for views down to a few dozen kilometres across.
- **Stages.** Small areas with fine detail, a few kilometres across, or a long strip for a camera that travels. Trees, houses and troops stand on a stage. The camera can dive from the map into one.

## Principles

- **Everything is text.** Anything on screen can be traced to a line in a file that a person can read.
- **Same file, same picture.** A scene gives the same frames every time on the same setup.
- **You say what happens and when; the software creates the movement.**
- **Drawn, not photographic.** One drawn look carries through ground, trees, buildings and troops: the [block style](style.md#the-block-style) since 26 December 2026.
- **Every effect means something.** Darkness says that nobody knows, blur says look here. An effect that tells nothing stays out.
- **Easy to restyle.** Colours, emblems and shapes of troops are settings that anyone can change, not code.
- **As close to history as the evidence allows.** [evidence.md](evidence.md) explains how the project says how sure it is, and [routes.md](routes.md) how marches are drawn.
- **Nothing invented is passed off as a source.** Quotations are never made up. Staged battles are called illustrations.
- **Tone may change the words, never the facts.** [storytelling.md](storytelling.md) explains how scripts are written.
- **Fits its period.** For 218 BC that means walled towns, marching camps, towers and farms. Medieval castles would belong to a later kit.

## Where it came from

The project grew out of a historical simulation, in which soldiers follow rules and numbers instead of an animator's hand. That goal is kept in [simulation.md](history/simulation.md).
