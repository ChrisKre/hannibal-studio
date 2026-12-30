# 30 December 2026: each decision gets its own file

The audit of the harness counted what happens when two projects work at once. In eight days, 69 of 310 merges met a conflict. In 35 of them the decisions pages were part of it, and in 25 they were the only reason. Every new section went to the same place at the top of the log, and every new link to the same place at the end of the short page ([#802](https://github.com/ChrisKre/hannibal-studio/issues/802)). The owner chose the audit's order of fixes, this one last ("Blueprints first, as recommended").

| Decision | Why |
|---|---|
| **A new decision is a file of its own,** `docs/decisions/YYYY-MM-DD-NAME.md` | Two new files never conflict |
| **Its line on the short page links the file directly** | The list of links at the end grows no more |
| **The log of December stays as it is and takes nothing new** | Splitting its 113 sections would change some hundred links and gain nothing |

Two projects that change the same line of the short page still conflict, on purpose: only one of the two can hold.
