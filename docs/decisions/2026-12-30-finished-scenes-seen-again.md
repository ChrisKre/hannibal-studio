# 30 December 2026: finished scenes are looked at again after a change

([#857](https://github.com/ChrisKre/hannibal-studio/issues/857)) After the repair of the marches and fights ([#831](https://github.com/ChrisKre/hannibal-studio/pull/831)) only clips and stills had been drawn again, not the whole film. The owner wanted that prevented, and wanted no film drawn twice for it.

| Decision | Why |
|---|---|
| **Each finished scene keeps a record of what it draws, second by second** (`data/drawn/`) | A change to shared code touches films nobody thinks of. The record names them, and the seconds, in half a minute and without drawing |
| **`npm test` fails until those seconds are measured, drawn and looked at again,** and the new record is in the same pull request | So the change cannot be merged with an unseen picture |
| **Only the changed seconds are drawn, not the whole film** | A whole film takes half an hour on the owner's PC |
| **A scene that is itself being changed is not held up** | Its picture is meant to change; the record is renewed when it is finished again |

What it cannot see: colours, light, land, water, signs and words, which the page draws. For those a look at the film stays necessary.
