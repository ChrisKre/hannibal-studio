# Design topic: the finished film, without DaVinci

**Status: decided** (owner, 15 Dec: all five questions as recommended, [decisions](../decisions.md)). **Built:** voice, sound catalogue, cues, music, mix, 4K film, episode cards, packaging. Not built: the release command ([#327](https://github.com/ChrisKre/hannibal-studio/issues/327)) and the first finished film ([#336](https://github.com/ChrisKre/hannibal-studio/issues/336)). The table below shows the state before that. This is the Harness thread's answer to the owner's question of 15 December 2026, "What else would you improve? Think big. The goal is to maximize collaboration of agent and user for battle map video creation. The user is not a videographer.", and his pick of this piece first. Discussion [#322](https://github.com/ChrisKre/hannibal-studio/issues/322). It replaces two decisions in [decisions.md](../decisions.md): "Final cutting stays outside" (5 Dec) and the DaVinci part of "A studio app is where videos are assembled" (6 Dec).

## The problem in one paragraph

The way from script to video has 13 steps ([episode-pages-and-pipeline](episode-pages-and-pipeline.md#part-3-from-script-to-published-video)). Twelve are done by agents or need only a yes from the owner. Step 11, **"Final cut: music, sound, colour, intro and end", is the owner's, in DaVinci**. It is the only step that needs a video editor's craft, and the owner is not a videographer. The films the studio makes today are silent (`docs/scenes.md`: "Films are silent. Add voice and music in a video editor."). So the last mile, which decides how the video *feels*, sits with the one person who should spend his time on taste and truth, not on audio levels. The reason given on 5 Dec ("good video editors exist") assumed someone who uses one.

## Proposal in one sentence

**The studio delivers a finished, mixed, uploadable episode: the agent places voice, music and sound first, measures them, and the owner only listens and picks. DaVinci stays possible, never needed.**

## What "finished" means

| Part | Today | Proposed |
|---|---|---|
| Picture | Painted look, rendered from the scene file | Same, in the [block style](../style.md#the-block-style) once it is built (26 Dec). The look is graded by design, so there is **no colour step** |
| Voice | Not built (#116) | The studio's German text-to-speech (#116, decided 5 Dec), the master clock of the film |
| Sound effects | None | Cues pinned to beats, from a licensed **sound catalogue**; elements bring their own (oars when boats move, a clash in a fight) |
| Music | None | A bed per part from a licensed **music catalogue**, chosen by mood, cut at part boundaries, ducked under the voice |
| Mix | None | Made by code, the same bytes every time; loudness measured, not judged by ear |
| Intro, titles, end | Title cards exist as beats | Intro sting, title, chapter cards, end screen (20 s for YouTube's end-screen elements) |
| Subtitles, chapters | None | German subtitles (SRT) and chapter marks from the script's parts |
| Master | ProRes layers for DaVinci planned (decided 7 Dec) | **One file to upload**: 4K, 30 fps, H.264 or H.265 with AAC; the ProRes layers stay an option |

## Eight pieces

### 1. The voice first (#116)

Everything else hangs on it: beat lengths come from the voice, keys pinned to beats stretch with it (#256), music is cut to it, and the mix ducks under it. #116 is the gate for this whole page and should be built first.

### 2. A sound catalogue, like the element catalogue (#323)

Every sound effect and music track is a file with an id, what it is, what it stands for, its mood and tempo (music), and **its licence**: where it came from, who made it, and that it allows videos that earn money (the same rule as the voice, decided 5 Dec). The check refuses a sound without a licence, as it refuses a fact without a passage. The catalogue is listened to on a page, like the element canvases, and released by the owner per sound (the same release as #184, which lapses when the file changes).

### 3. Sound cues in the scene file (#324)

A cue is a track like a key: `{ "sound": "oars-steady", "at": "boats-push-off +0.5", "until": "drueben", "gain": -12 }`. Elements bring default cues (a moving boat rows, a fight clashes, an elephant trumpets once per scene at most), so the agent places most sound by placing the picture. Like keys, cues move with the beats when the voice changes. Sounds claim nothing, so they need no facts, but a sound that suggests something (a battle horn) is a gesture, marked like one.

### 4. Music per part, chosen by picking (#325)

The series brief and an episode's `tone` (decided 7 Dec) give each part a mood. The agent proposes two or three tracks per part from the catalogue, cut to the part's length, as **takes** (#302). The owner listens on the phone and picks. Music changes only at part boundaries or on a marked beat; it never fights the voice: it is ducked under every sentence and comes up in pauses and on the map moments.

### 5. A mix made by code, and ears for the agent (#326)

The audio is rendered from the scene file like the picture: the same inputs give the same bytes. Then the agent **measures** what a viewer would hear, as it measures pace and ground today:
- loudness of the whole episode (YouTube plays everything at about −14 LUFS, so the master aims there) and true peak (below −1 dBTP)
- how far the music sits below the voice in every sentence (so every word is understood)
- silences longer than planned, clipping, a sound that starts mid-word
- sound density per minute, against what the owner picked before

It fixes what is measured before the owner hears anything. Numbers to start from, to be checked when the story is built: ffmpeg's `ebur128` and `loudnorm` filters give these measures.

### 6. Intro, end, subtitles and chapters from the files (#327)

The episode's title, question and parts already exist (`content/episodes/`). From them: an intro sting in the film's look (the [block style](../style.md#the-block-style) since 26 Dec; the cards made so far are in the painted look), chapter cards (or none, by the owner's pick), German subtitles from the script's sentences timed by the voice, chapter marks for the YouTube description, and an end screen that leaves room for YouTube's end-screen elements and points to the next episode (the series outline knows which).

### 7. One command for the release master, with a release check (#327)

`npm run master -- EPISODE` renders picture and sound, measures them, and writes the upload file, the subtitles, the chapter list and a description draft with a link to the episode's sources. It refuses while the release check fails: DRAFT or TEST marks, a questionable fact without the owner's approval (decided 6 Dec), a sound without a licence, loudness out of range. A review cut (low resolution, DRAFT burned in) comes from the same command at any time.

### 8. The owner listens, pins and picks: on the Episode pages (#328)

Sound review joins the storyboard and pins (#301) on the Episode pages: play a part on the phone, tap "too loud here" or "music too sad" at a second (the feedback box "Voice or sound problem" exists), pick music takes. The agent answers with a new version, and a correction becomes a default (#260): "no horns under speeches" holds for every later episode.

## What it costs to do this right

- **Licences are the risk.** A track without a clear licence can earn a copyright claim on YouTube or take the video's income. Every sound is treated like a source: recorded, hashed, licensed, released.
- **The voice decides the quality ceiling.** A good mix cannot save a flat voice, so the owner hears voice samples first (decided: chosen in step 2, shown as samples).
- **Taste in sound is the owner's.** The agent gets it right on paper (levels, timing) but the feel comes from his picks. Picking between takes costs him minutes, not hours.
- **Determinism**: audio rendered by fixed code and fixed encoders, like frames; a render twice gives the same bytes on the same setup.

## Proposed order

| Step | What | Proves itself on |
|---|---|---|
| 1 | The voice (#116) and voice samples for the owner | The Rhône half read aloud, beats re-timed |
| 2 | Sound catalogue with licences, and the release page | Twenty sounds the Rhône half needs |
| 3 | Cues in the scene, defaults per element; the agent places them | The Rhône half with sound |
| 4 | Music catalogue, takes per part, ducking | The Rhône half with music |
| 5 | Mix, measures, release master, intro/end/subtitles/chapters | **The Rhône half as the first finished film** the owner could upload |
| 6 | Sound review on the Episode pages | The owner's first sound round |

## Questions the owner decided (15 Dec)

All five as recommended ([decisions](../decisions.md)):

1. ~~Replace "final cutting stays outside"?~~ **Yes**: the studio delivers the finished film; DaVinci is optional.
2. ~~Where music comes from?~~ **Compared first**: a paid stock library, music under open licences and music generated for the studio, with samples and licence terms, before one is picked (#323).
3. ~~How much sound?~~ **Sparse to begin with**: voice, music, a few cues, made richer by the owner's picks.
4. ~~Subtitles?~~ **A German SRT file** uploaded beside the video, not burned in.
5. ~~Does the DaVinci hand-off stay planned (#16, #35)?~~ **As an option** of the release command, no longer a step of the way.

## Stories

Under discussion [#322](https://github.com/ChrisKre/hannibal-studio/issues/322), milestone 2 Alps video, none `ready`: #116 voice (exists), #323 sound catalogue, #324 cues, #325 music, #326 mix and measures, #327 release master (Export lane), #328 sound review (Studio app lane). They are built once the owner labels them `ready`.
