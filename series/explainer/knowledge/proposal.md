# Proposal: knowledge base and routines

**Open, not decided.** Only the owner decides.

## 1. The form

| Option | For | Against |
|---|---|---|
| **A. Two lists and the fact files we have (recommended)** | Readable without a tool, nothing to build. Facts keep the checks that exist | Routines must keep the lists tidy by hand |
| B. One file per idea and dataset, with a check | Harder to break, easy to sort | Needs new code before the first video |
| C. A table outside the repository | Comfortable to sort | Breaks the rule that the repository is the source of truth |

With A:

- **Ideas** and **datasets** are the two lists in this folder.
- **Facts** are made only for ideas on the shortlist. They use the format of `content/facts/`, in the folder of the series, so every video can cite them. This starts when the series gets its settings file.
- **A number becomes a fact in three steps.** The measurement is written down as a short text: which file, which filter, which calculation, which result. The fact cites that text. A second agent then measures again.

## 2. The gap that must close first

In the studio the second agent sees only the written figures. It cannot notice a wrong filter. Proposal, tried once on 30 December 2026 on the ten ideas of the shortlist, where it found one wrong number: it gets the dataset and the question, **not our number**, and works it out itself. If the two numbers differ, the idea goes back.

**Also open: the language for measuring.** The figures in [ideas.md](ideas.md) were worked out in Python, outside the repository, because the rule is one language, TypeScript. Options: write measurements in TypeScript (keeps the rule), or allow Python for measuring only (faster, more tools). Recommended: TypeScript until a dataset makes it impractical.

## 3. The routines

Two are enough to begin with. Both only open a pull request that waits for the owner. They publish nothing.

| | Scout | Check |
|---|---|---|
| Does | Opens one or two new datasets, looks for surprising patterns, adds at most five ideas | Works out the number of each new idea again without seeing ours, corrects "how sure", sorts the list |
| When | Once a week | The day after Scout |
| Model | Sonnet 5.6 | Opus 5.6 |
| Stops | At five ideas, or at the limit | When every new idea is checked, or at the limit |
| Trial run of 30 December 2026 | 4 minutes, 84,766 tokens, 5 ideas | 7 minutes, 93,435 tokens, 10 ideas checked |
| Cost per run, calculated | about 0.60 dollars, at most 1.20 | about 1.30 dollars, at most 2.60 |
| Per month, calculated | about 3 dollars, at most 5 | about 6 dollars, at most 11 |

**Time and tokens are measured, dollars are not:** the trial runs showed no bill of their own. The calculation reads the token number as the size of the last step, with everything written once to the cache, read again at each of about 13 steps, and 30 % of it output. The upper limit takes all of it as output. [List prices](https://platform.claude.com/docs/en/about-claude/pricing) of 30 December 2026: Opus 5.6 4 dollars per million tokens in, 0.20 from the cache, 20 out; Sonnet 5.6 half of that. Runs under a subscription use up its limit instead of dollars. One run each: other weeks will differ.

**Before switching one on:** the owner sets the limit. Nothing is switched on now.

## 4. What the owner decides

1. The form: A, B or C.
2. The second agent measures again without seeing our number: yes or no.
3. Switch Scout and Check on, and with which limit per run and month.
