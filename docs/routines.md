# Routines

Scheduled cloud agents that keep the knowledge base sound and growing, and (once switched on) build ready stories. Decided on 5 Dec 2026 ([decisions](decisions.md)). Each run starts from `main`, works on a branch `routine/NAME-DATE`, and opens a pull request labelled `routine`. GitHub Actions runs `npm test` and `npm run check`, and sizes it with the size rule ([lanes](lanes.md#workflow)). It merges itself if both pass, it is `small` (at most 30 facts, no binding docs, no withdrawn fact) and it has no `contradiction` label. A bigger one waits for the owner.

Every run first reads [AGENTS.md](../AGENTS.md). It needs Node 22.18 or later; if the machine has an older Node, it says so in the pull request and stops.

## What reaches the owner

Only **contradictions**, as GitHub issues labelled `contradiction`, one per question:

- two sources disagree on something a planned video needs, and no rival fact can simply hold both; or
- the researcher and the verifier still disagree about a fact after one round of fixing.

The issue quotes both passages with their references, says which facts and scripts it touches, and gives a recommendation. A pull request that raises one gets the `contradiction` label too, so it waits. Everything else is fixed by the routine, or written as a rival or an open question.

Each video also gets a **random sample of about 10 of its facts** for the owner to sign (`checked`), and before release the owner signs every questionable fact it uses ([decisions](decisions.md)). If the owner disagrees with a verified fact, that is a verifier error: it is recorded in the issue tracker, and the verifier's instructions are corrected.

A daily routine that reads the whole library from a priority queue, replacing Grow, is an open design topic: [daily-fact-routine](design/daily-fact-routine.md) (#79). Until it is decided, Verify and Grow run as below.

## Verify: daily

1. `npm run packet -- --unverified`. If it is empty, skip to 4.
2. Give the packet, and nothing else, to a fresh `fact-verifier` agent. Record its report with `npm run verdict -- FILE`.
3. For each `partly` or `unsupported` verdict: read the passages again with the `research` skill. Narrow the claim, quote the missing words, research again, or withdraw the fact (and anything resting on it). Then `npm run compare` and verify again, once. If the two still disagree, raise a contradiction.
4. Look for facts that contradict each other without naming each other (`disputed_by`): different numbers, days, places or order of events for the same thing. Link real rivals; raise a contradiction where a video needs a choice.
5. `npm run check` and `npm test` must pass. Open the pull request with a summary: verdicts, fixes, rivals, contradictions raised.

## Grow: weekly

1. Read [plan.md](plan.md): which video comes next, and which passages it needs that the library lacks. Today: the whole Alps video (Polybius 3.33–3.60, Livy 21.21–21.38), then Cannae (Polybius 3.107–3.118, Livy 22.40–22.52).
2. Bring in one well-bounded range per run, with the `research` skill: three witnesses, rivals, licences checked for the US and the EU.
3. Write its facts, compare them, then run **Verify** on them in the same run.
4. Open the pull request with what was added, what surprised, and what is still missing.

A run adds at most about 30 facts, so that the verifier's work stays readable.

## Build: twice a week (defined, not switched on)

Turns one `ready` story or bug into one pull request. **Not scheduled yet.** It is switched on only after the owner has approved step 1.2b, step 1.3 is open, and one run started by hand from a thread on a real story has been compared with what the owner would have done. Planned schedule: Tuesday and Thursday 02:00 Berlin, clear of Grow (Monday 03:00) and Verify (daily 06:00).

1. Read [AGENTS.md](../AGENTS.md), [lanes.md](lanes.md) and [plan.md](plan.md); run `npm run status`. The active lanes are named in plan.md.
2. **Stop** without a pull request if: no lane is active; or three pull requests from Build (`build/*` branches) are still open. Say why in the final message.
3. Pick work, oldest first: a `bug` labelled `ready`, else a `story` labelled `ready` in an active lane, at most one open Build pull request per lane. Skip anything labelled `blocked`, `in-progress`, `needs-owner` or `hold`, and skip what a cloud run cannot do: the Research and Script lanes (Verify, Grow and the owner's threads do those), anything that needs `HANNIBAL_LIBRARY`, renders that must run on the owner's PC, and anything that would write `content/scripts/`, `content/scenes/` or `content/checks/`. If nothing is left, stop.
4. Label the issue `in-progress`. Branch `build/ISSUE-SLUG` from `main`.
5. Read what the lane's row in the "Read before" table of AGENTS.md lists. Implement the story's acceptance criteria and nothing more. Tests go in `tests/`, on held-out data, in temporary folders. A bug fix starts with a test that fails.
6. If the story needs more than its criteria say, needs a fact that does not exist, or needs an owner's choice: stop. Comment on the issue with what is missing, label it `blocked` (and `needs-owner` if it needs the owner), remove `in-progress`, and open a research story or a `decision` issue instead. Never widen a fact or a story to fit.
7. `npm run check` and `npm test` must pass. Commit (never `--no-verify`), push the branch, and open a pull request with the template filled in, `Closes #ISSUE`, the lane label and the milestone. CI sizes it; a big one waits for the owner.
8. Final message: the issue, the pull request, and anything unverified, skipped or failed, in five lines or fewer.

Hard rules, besides AGENTS.md: one issue per run; never push to `main`; never merge; never start the next plan step; never write German script text; never touch `content/checks/`, `content/verdicts/`, `content/scripts/`, `content/scenes/`.

## Not routines

The owner's sample and `checked`, scripts, scenes and films. Routines never touch `content/checks/`, `content/scripts/` or `content/scenes/`.
