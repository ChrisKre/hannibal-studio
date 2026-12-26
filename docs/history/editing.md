# Adding and changing content

Run `make edit` and open http://localhost:8218/. Press **Edit**. Everything you change is saved at once, and **Undo** takes back one step at a time. `make serve` opens the same map without the possibility to change anything.

## In the editor

- **Find or add.** The list shows every entry. Choose one to open it, or use *Add…* to put a new one in the middle of the map.
- **Move.** White dots can be dragged: a place, an event, each stop of an army, each point of a route. *Pick on map* does the same with one click.
- **Routes.** Drag the places a route passes. Double-click the map to add one after the chosen one. Press Delete to remove the chosen one.
- **Facts.** Add one with *Add…*, then say what is true, when, where and who says so. If the number is already kept at an army's stop, choose the stop under *Number kept at* and write `{foot}` or `{horse}` in the sentence. A place, event, army or route shows the facts that belong to it.
- **Scripts.** A script is a list of beats. Open one to change what is said, what it rests on and how long it takes. Scenes that use it follow at once. If you rename a beat, the scenes are changed with it.
- **Source texts.** Open a source and paste the passage into *Text*. Fill in *Translation and licence* too. Whole books and PDFs are taken in with `./studio library`, as [evidence.md](../evidence.md#sources-and-documents) explains.
- **Many at once.** *Paste many* takes rows copied from a spreadsheet. The first row must hold the column names, and the page lists the ones it knows.
- **Still to do** lists what was written from memory, what is a placeholder, and which texts are missing.
- **Scenes.** Open one with *Go to…*. Objects can be dragged, changed, added and locked. The time bar below changes the camera, captions and events; [scenes.md](../scenes.md#on-the-time-bar) explains it.
- **Notes in a scene.** *Add an object* also offers text, arrows, highlighted areas, pictures and cards. They start at the second you are looking at. Drag them where they belong; *Now* sets when they come and go.
- **Layers of a scene.** Show, hide, lock, fade, time and reorder them, or add your own.

If something cannot be right, such as an unreadable date, the form says why and does not save until it is corrected.

## How troops look

Open a *Look* in the list, such as *Carthage*, and change its colour, emblem, shape, size or lettering. Every army of that side changes at once. *Usual* goes back to the colour of the map style.

To change only some troops, add a look and choose a side and a kind of troops, or name the look in a single army or unit.

## Pictures

Put image files (PNG, JPEG, WebP or SVG) into `content/pictures`, and name the file in a picture note. Check that you may use an image in a published video, and write down where it came from.

## Dates

Write them as you would in a text: `2 Aug 216 BC`, `late Oct 218 BC`, `Aug 216 BC`, `autumn 218 BC`, `216 BC`, `14 Oct 1066`. A month, season or year counts as its middle when armies move. Ancient calendars drifted, so an exact day is never as exact as it looks.

## Armies and routes

An army is a list of stops. Each has the day it arrives, and optionally the day it leaves, its strength, and how well its place is known. Between two stops it marches at an even pace along the route named in *Came by*.

A route lists the places it passes. Drag them, and the way between them is found again. If a march could not have happened, for example because it crosses water or would need 50 km a day, the editor says so under the stop.

[evidence.md](../evidence.md) explains the status of an entry and the grades of evidence, and [routes.md](../routes.md) how to show another theory of the Alpine crossing.

## The files

Every entry is a small JSON file in `content/`, in a folder for its kind: `places`, `events`, `armies`, `routes`, `sources`, `facts`, `scripts`, `looks` or `scenes`. You can edit them in any text editor, or ask an assistant to. The open page shows such changes within a few seconds. If two people change the same entry at the same moment, the second is told and nothing is overwritten.

Older versions of everything changed in the editor are kept in `content/.history`, the last 50 of each.

`./studio check` checks all files, and `./studio todo` prints what is still open.
