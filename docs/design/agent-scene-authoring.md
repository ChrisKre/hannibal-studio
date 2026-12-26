# Design topic: scenes made by an agent

**Status: open.** Nothing here is decided. This page collects the idea, what already points to it and what has to be settled. It becomes a decision in [decisions.md](../decisions.md) only when the owner says so. Tracked by the epic issue [#1](https://github.com/ChrisKre/hannibal-studio/issues/1). Needed before the editor is built in step 2 ([plan](../plan.md)).

## The idea

An agent builds a scene on its own, from an approved script and its verified facts: the moods, the camera and its tracking shots, the styling of the map, battles and towns (poleis), information boxes, highlights, effects and the other storytelling elements. The owner then watches, corrects and approves.

So the editor may be less a tool to build scenes by hand than a tool to **see, judge and correct** what the agent made. Decided on 25 December: that, plus adding single things.

## What already points this way

- [vision.md](../vision.md): "You say what happens and when; the software creates the movement." Everything is text, so an agent and a person work on the same files.
- The old build's scene page (removed 26 Dec 2026, in git before): the assistant gets **numbers to work with and pictures to check with** (`describe`, `probe`, `claims`, `check`, `snap`, `film --draft`), and works in a loop: storyboard, stage, large things, details, check, snap, correct, with the owner approving the storyboard and the layout.
- [storytelling.md](../storytelling.md): every beat names something visible that happens; every effect means something (darkness: nobody knows; blur: look here).
- [decisions.md](../decisions.md): one assistant with a skill per craft, a separate agent only for independent checks; objects marked `"locked": true` belong to the owner.
- The plan's rule: a skill (`scene`) is written only after its work has been done once by hand (step 1.6).

## Open questions

Answered on 25 December 2026: *what is the editor for?* Correcting what the agent made, and adding single things ([decisions](../decisions.md)).

| Question | Options to weigh | Settled by |
|---|---|---|
| What may the agent decide alone, and what does the owner approve? | Storyboard, layout, look, moods, camera, each approved or not | Owner |
| Which commands does the agent get? | The old `describe / probe / claims / check / snap / film --draft`, plus what is missing | First scene made by hand (1.6) |
| What vocabulary of storytelling elements exists? | Moods, highlights, info boxes, labels, captions, tracking shots, effects; each with a meaning and a fact it rests on | Owner, from mock-ups |
| How does each element rest on evidence? | Every element that states something points to a fact, or is a labelled guess or illustration (as beats do) | Follows [evidence.md](../evidence.md) |
| How is the agent's taste judged? | It sees stills, not motion: measured checks (speed, jerk, reading time), a `film-review` skill, the owner and a test viewer | Step 1.8 and after |
| How do the owner's corrections teach the agent? | Locked objects; corrections recorded as rules in the `scene` skill; a style guide | Step 2 |
| How is it tested? | Held-out scripts: the agent makes a scene it has never seen; `check` must pass and the owner rates it | Before the `scene` skill is called done |

The editor itself, its sessions, keyframes and stories: [scene-editor](scene-editor.md) (open).

## How to work on it

Add findings here as the steps produce them: what the 1.6 scene needed, which commands were missing, which corrections the owner made. When a question is answered, the owner decides, a row goes into [decisions.md](../decisions.md), and the question leaves this table.
