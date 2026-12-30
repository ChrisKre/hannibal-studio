# Drama check: a second reader for the telling

**Draft, not built** ([#283](https://github.com/ChrisKre/hannibal-studio/issues/283); the questions below were set on 17 Dec 2026 from an outside review of the episode 4 script, [decisions](../../decisions.md)). It becomes an agent in `.claude/agents/` only after it has been run by hand on the rewritten Rhône half and tested on planted scripts it was not tuned against (`tests/planted/`), as the fact-checker was.

## What it is

The fact-checker guards what is true. Nothing guards whether the script is a story, and the writer cannot judge his own. The drama check is a separate reader that gets **only the script's sentences, part by part, and the approved beat sheet without its fact names**. It answers the questions below with yes or no and the sentence it means. It reports; it never edits, and it never judges truth.

Its answers are a report in the script's pull request. They are not a gate: a "no" is fixed by the screenwriter, or explained.

## The questions, per part

| # | Question | A "no" looks like |
|---|---|---|
| 1 | Does the part open on a danger, a decision or a question? | It opens on a place, a date or a list |
| 2 | Does each thought follow from the one before with a "but" or a "therefore" that can be heard? | Three sentences in a row that only come next |
| 3 | Can the viewer say what is lost if it goes wrong? | The stakes were said once, parts ago |
| 4 | Where there is a clock, is it heard in this part? | The other side has not been seen for a minute |
| 5 | Does the part follow the beat sheet's chain, link by link? | A turn dropped, an order changed without a word |
| 6 | Is every disagreement told as part of the story? | A sentence about "the sources" or "the video" |
| 7 | Is anything told twice without something new the second time? | The cold open returns word for word |
| 8 | Does the part end on its hook? | It ends on a summary or an outcome |
| 9 | Is it written for the ear? | A sentence over about 30 words; a row of sentences of six words or fewer; a writer's name in the middle of an action; two new names in one sentence |

## What it must not reward

Adjectives, invented feelings and thoughts, a danger the facts do not give. A script that scores well by saying "Massaker" and "lautlos" where no passage does is worse, not better: the fact-checker will remove those words, and the drama check should not have asked for them. The questions are about order, cause and rhythm.
