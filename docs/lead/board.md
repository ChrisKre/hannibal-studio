# Board

One page: the milestone, who does what, what is next, what waits for Chris. Kept by the project Studio_Lead. As of 31 December 2026, 15:50 Berlin time. From the repository and the reports of all six projects.

## Milestone

**The Rhône half of episode 4, about 11 minutes, ready to upload, in the look of the reference piece** ([#336](https://github.com/ChrisKre/hannibal-studio/issues/336)).

| Step | State |
|---|---|
| 1. Take stock | Done with this page |
| 2. Four views: very far, campaign far, campaign close, battle | Round 1 runs since Chris's go-ahead today: test pictures and short clips, with blocks in both campaign views and men only in the battle. The views themselves are a proposal until Chris says yes |
| 3. Reference piece, 90 seconds | Round 1 is its first trial scene |
| 4. Every picture knows its look; looks come in versions | After step 3 |
| 5. New features behind a switch | After step 3 |

**Paused until step 3 is done:** new storyboards, long renders, new looks outside round 1.

## Waits for Chris

1. **[PR 971](https://github.com/ChrisKre/hannibal-studio/pull/971), living camps on every map.** Recommended: merge. It is a tool and changes no finished scene, and #977 needs two files that it changes. How a camp looks, and whether the Rhône film gets one, is then judged on the reference piece.

## Who does what

| Project | Now: round 1 | Next |
|---|---|---|
| Hannibal Studio | [#975](https://github.com/ChrisKre/hannibal-studio/issues/975): a plain trial scene for the whole reference piece, first of all, and how its two scene files join | The Rhône scenes in the new look |
| Arts_Effects | [#976](https://github.com/ChrisKre/hannibal-studio/issues/976): the land of campaign close, 15 to 60 km | After step 3: the drawings Caesar episode 1 lacks ([PR 968](https://github.com/ChrisKre/hannibal-studio/pull/968)) |
| Armies_Battles | [#977](https://github.com/ChrisKre/hannibal-studio/issues/977): first the fault that turns standing men round, then blocks in both campaign views, blocks that become men, the banner. Builds on PR 971, in a pull request of its own | Men who move one by one ([#835](https://github.com/ChrisKre/hannibal-studio/issues/835)), before horse and elephants ([#862](https://github.com/ChrisKre/hannibal-studio/issues/862)) |
| Innovator | [#978](https://github.com/ChrisKre/hannibal-studio/issues/978): two dives from campaign far to campaign close | Open |
| Quality_Manager | [#979](https://github.com/ChrisKre/hannibal-studio/issues/979): one page with before and after for Chris, last of all | Step 4 |
| Cesar | Paused, no part in round 1. Episode 1 has all scenes as working versions, episode 2 an approved storyboard | Nothing before step 3 |

The scheduled runs (reading, facts, outlines) go on; they draw nothing.

## The Rhône half: what is there, what is missing

**There:** the script `rhone-uebergang-d`, which Chris called good; nine scenes on two maps; a draft voice and music; the command for the upload file.

**Missing:**
- The new look, and a drawing of the whole film. The last one is older than the latest repairs (PRs 876, 906, 912, 925).
- Passages between the two maps instead of hard cuts at 3:17, 4:26 and 5:05; fewer cards close together; sound for pages ([list](../lab/whole-episode.md#what-broke)).
- The final voice, thumbnails in the new look, Chris's yes to the film, his signature under the facts.
- A bug in the shared troop code: men who stand longer than about a minute turn round by themselves (`src/scene/blocks.ts`, `behind`). Whether it shows in the Rhône film is not checked. In work with [#977](https://github.com/ChrisKre/hannibal-studio/issues/977).
- A first real run of the upload command on Chris's PC. It has never been used with finished pictures.
- A check whether [#285](https://github.com/ChrisKre/hannibal-studio/issues/285), [#361](https://github.com/ChrisKre/hannibal-studio/issues/361), [#449](https://github.com/ChrisKre/hannibal-studio/issues/449) and [#516](https://github.com/ChrisKre/hannibal-studio/issues/516) still hold: they were written before this script.

## Chris's comments of 31 December

49 on both Episode pages, sorted by cause: 9 praise, 7 troops too small or not part of the land, 6 the commander's banner disappears, 6 ideas, 5 drawn scenes look cheap, 4 old look, 4 cities and walls, 4 signs too big, 2 empty land, 2 sources in speech bubbles. They feed steps 2 and 3; no card is repaired singly before that.

## Waiting list

- **Hannibal:** storyboard of episode 14 ([PR 970](https://github.com/ChrisKre/hannibal-studio/pull/970)) and of 15 to 30; four small questions ([#441](https://github.com/ChrisKre/hannibal-studio/issues/441)); credit for Google's picture service, used up as of 30 December.
- **Caesar:** Chris's view on place, movement and pace in the six draft clips of episode 1; [PR 972](https://github.com/ChrisKre/hannibal-studio/pull/972), three small repairs; music for its title card; whether episodes 3, 5, 7 and 12 each cover one more year.
- **Looks:** which thumbnail draft goes on; workshops for terrain, water, cities and camps, fire.
- **Ideas:** a rough cut before scenes are built, silent moments, one real find per episode, five strangers as test viewers, the ring at Cannae (its trial is in the lab, [PR 868](https://github.com/ChrisKre/hannibal-studio/pull/868)).
- **Ways of working:** the full fact check after Chris likes a script; whether the weekly quality check goes on after its trial on 3 January; the routines text in the Hannibal project.
- **Study** of the best battle videos.
