# Routines

Scheduled cloud agents that keep the knowledge base sound and growing. Decided on 5 Dec 2026 ([decisions](decisions.md)). Each run starts from `main`, works on a branch `routine/NAME-DATE`, and opens a pull request labelled `routine`. GitHub Actions runs `npm test` and `npm run check`, and sizes it with the size rule ([lanes](lanes.md#workflow)). It merges itself if both pass, it is `small` (at most 30 facts, no binding docs, no withdrawn fact) and it has no `contradiction` label. A bigger one waits for the owner.

Every run first reads [AGENTS.md](../AGENTS.md). It needs Node 22.18 or later; if the machine has an older Node, it says so in the pull request and stops.

## What reaches the owner

Only **contradictions**, as GitHub issues labelled `contradiction`, one per question:

- two sources disagree on something a planned video needs, and no rival fact can simply hold both; or
- the researcher and the verifier still disagree about a fact after one round of fixing.

The issue quotes both passages with their references, says which facts and scripts it touches, and gives a recommendation. A pull request that raises one gets the `contradiction` label too, so it waits. Everything else is fixed by the routine, or written as a rival or an open question.

Each video also gets a **random sample of about 10 of its facts** for the owner to sign (`checked`). If the owner disagrees with a verified fact, that is a verifier error: it is recorded in the issue tracker, and the verifier's instructions are corrected.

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

## Not routines

The owner's sample and `checked`, scripts, scenes and films. Routines never touch `content/checks/`, `content/scripts/` or `content/scenes/`.
