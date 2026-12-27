# Episode pages: evidence

Made on 27 December 2026 from commit `f55e8af`, in the cloud container, with the library visible.

![Episode 4 on the page: its status, its counts and the first sentences of its script, underlined in green](episode.jpg)

*Built from the files today and opened in Chrome. The line at the top right appears only outside claude.ai.*

| What must hold | Shown by | Result |
|---|---|---|
| The page builds from the files alone | `npm run pages`: 30 episodes, 416 facts, 126 events, 30 sounds in 1.5 minutes | ✔ |
| It opens at the overview, an episode and its storyboard | Opened in Chrome, pictures looked at for the episode and the storyboard | ✔ |
| No passage text and no quoted words on it | `tests/pages.test.ts`, on invented content | ✔ |
| A round of feedback becomes one issue per lane, must-change first | `tests/storyboard-feedback.test.ts` | ✔ |
| A tapped spot is the place the camera saw | The same tests: page and code reckon the same point | ✔ |
| Saving a comment on the published page | Not tried today | open |

**What this does not show:** the published page itself, which may be older than the files, and the storyboard's pictures and sound, which were left out here.

## Make it again

```
HANNIBAL_LIBRARY=… npm run pages -- OUT --no-sound     # 1.5 minutes; serve OUT on a local port to open it
node --test tests/pages.test.ts tests/series-page.test.ts tests/storyboard-feedback.test.ts    # seconds
```

Make it again when `src/app/pages.ts`, `src/app/episode-page.html` or `src/scene/feedback.ts` changes.
