# Pictures of the cities

How the evidence pictures of the cities on the campaign map are made. Not part of the studio.

- `page.ts`: draws one picture for each job with the studio's renderer. Copy it to `src/web/zz-still.ts` while drawing and delete it afterwards.
- `draw.ts`: `node scratch/city-pictures/draw.ts scratch/city-pictures/jobs.json OUT 4`. Needs the campaign map built (`npm run map -- build campaign`) and Playwright.
- `jobs.json`: appear (`cities`), night, siege and change of hands (`after`, `from`, `u`), fire. A job is a place in stage metres and a width.
- `zoom.ts`: how far a city moves on the picture while the camera comes nearer.

The workshop's three ways are in git at 9790017.
