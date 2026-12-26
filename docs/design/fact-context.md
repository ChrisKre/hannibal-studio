# Design topic: facts with who, where and when

**Status: decided on 7 December 2026** (see [decisions.md](../decisions.md), #100): the owner accepted every recommendation below. The formats on this page are the starting design for stories #105-#107, not rules; the decisions are.

**Built (#105):** events, entities and sites, their checks, the verifier's packet for an event's place and time, and the read-only commands `find`, `timeline` and `uses` are in [content.md](../content.md#events-contenteventsidjson). Where the built format differs from the sketches below, content.md holds: `where.sure` uses the same scale as times (`stated`, `reckoned`, `guessed`; an unnamed place is a described place, `stated`), every identification names the `fact` it rests on, and `sure` sits on each of `where`, `clock` and `date`. Threads, states, episodes and callbacks are not built yet ([#107](https://github.com/ChrisKre/hannibal-studio/issues/107)). The Read routine writes facts as today.

Related: topic labels and `who`/`where` fields were decided on 6 December ([decisions](../decisions.md), #49, story #58, not built yet); the canon of sources is open in [#46](fact-sources-and-enrichment.md).

## The Alps as events (#106, decided 7 December)

The owner followed every recommendation of the [proposal](https://claude.ai/artifact/DMfG6cbQB2hGMTP8PbihPS): Polybius's day count is the spine (`alps` clock: day 1 = the ambush and the town, summit day 9 as stated, 15 days in all), Livy fitted to it with differences as rivals; no date on each event, one guessed range (October to November 218 BC) on `alps-crossing`; from the Rhône crossing to the Po plain; the missing facts written with the events; no modern candidate for a place until a book in the library proposes one (Col Clapier has no source yet; Hoyos's Grenoble waits for #86); Livy's view of Italy as a rival event. Built: 31 events, 28 entities, 15 new facts, all judged by the verifier. Two things the counting showed: the Rhône-to-Alps leg has no day clock past the Island, because no source says how long the army stayed there; and the descent (one day for horses, three for elephants, the plain on the third day after) runs a day or two past Polybius's fifteen, so the arrival keeps the stated day 15.

## The problem, on one fact

`town-taken` says: *Hannibal took the nearly empty town the attackers had come from, recovered animals and captured men, and found corn and cattle for two or three days.* It is true to Polybius 3.51, and useless on its own:

- **Which town?** Nobody can say from the fact. It only makes sense after `column-attacked` and `allobroges-hold-the-road`.
- **When?** No date, no day of the march, no time of day.
- **Who?** "The attackers" are the Allobroges, but only the passage says so.
- **Found how?** No topic, place or time to search by. The screenwriter can only grep claims.
- **Same event, many facts.** Polybius, Livy, Goldsworthy and Hoyos each tell this capture. The Read routine already decides by hand that a book page is "covered"; nothing records that four facts describe one event.

### What the sources say (answer to the owner's question)

- **Which town:** no ancient writer names it. Polybius: the town the Allobroges came out of to attack (3.51.10), the same "neighbouring township" they withdrew to at night (3.50.7). Livy: a stronghold that was the chief place of the region, with the hamlets around it (21.33.11). Goldsworthy calls it an Allobrogian settlement (*Punic Wars* p164). Hoyos guesses it **may have been Grenoble** on the Isère (*Mastering the West* c7.3), which depends on his route. On our map it depends on the route we show ("eine mögliche Route: Col Clapier").
- **When:** a reckoning, not a date in any source. Polybius counts from the start of the climb: ten days along the river (3.50.1), the ambush, the town taken by evening of the first day of the climb (3.51), one day of rest there (3.52.1), the summit on the ninth day (3.53.9), the whole Alps in fifteen days (3.56.3). The summit is dated only by "close on the setting of the Pleiads" (3.54.1), which our facts render as late October or early November 218 BC and which `pleiades-calendar-open` leaves open. So: **day 1 of the ascent, about eight days before the summit; roughly mid to late October 218 BC**, and every step of that is a reckoning from three passages.

That last point is the hidden part: **the context of a fact is itself a claim**, and often a weaker one than the fact.

## A proposal: a layer of events above the facts

Facts stay what they are: one claim, its passages, its words, checked. Context goes mostly on **events**, which facts point to.

| Layer | What it is | Example |
|---|---|---|
| **Fact** | One claim from one or more passages (as today) | `town-taken` (Polybius), a Livy rival, a Goldsworthy reading |
| **Event** | Something that happened once, told by facts from several sources | `alps-town-captured` |
| **Entity** | A person, people, place or unit, with an id the map and the army card share | `hannibal`, `allobroges`, `allobrogian-town`, `numidian-cavalry` |
| **Timeline** | Events in order, on a campaign clock, anchored to dates where a source allows | Alps day 1 of 15 |

An event, for discussion:

```json
{
  "id": "alps-town-captured",
  "title": "Hannibal takes the Allobroges' town",
  "facts": ["town-taken", "livy-stronghold-taken (not yet written)", "goldsworthy-settlement-stormed (not yet written)"],
  "who": ["hannibal", "allobroges"],
  "where": { "place": "allobrogian-town", "sure": "unnamed" },
  "when": {
    "clock": { "campaign": "alps", "day": 1, "of": 15 },
    "date": { "from": "218-10-10", "to": "218-10-30", "sure": "reckoned" },
    "part": "evening",
    "from": ["town-taken", "nine-days-up", "pleiades-setting"]
  },
  "after": ["alps-allobroges-ambush"],
  "before": ["alps-rest-day"],
  "part_of": "alps-crossing",
  "topics": ["supply", "peoples"]
}
```

- **`when` names the facts it is reckoned from**, so the date can be traced like a claim, and says how sure it is: `stated` (a source gives it), `reckoned` (counted from stated facts), `guessed` (a historian's or our reading). The script must say "etwa", "wohl" when it is not `stated`.
- **Places that no source names** get an entity with candidates, each with who proposes it: `allobrogian-town` → Grenoble (Hoyos, on the Isère route), others on other routes. The scene draws the candidate of the route it shows.
- **Contested dates and places are rivals**, as facts are today: Polybius and Livy may count the days differently; both stay, linked, and the video says so where it matters.
- **Order** (`after`, `before`, `part_of`) is what lets a writer walk the story: the ambush, the town, the rest day, the false envoys on day 4, the gorge, the summit.

## Facts about people and places (added 7 December)

The owner asked whether facts about people or places, such as a place's coordinates, need to be treated differently. Yes: not every fact is about an event. Three kinds of thing need three homes.

| What | Example | Home | How it is checked |
|---|---|---|---|
| **Something that happened** | The town is taken | An **event**, holding the facts of each source | Facts by the verifier; date and place as in the event |
| **Something that was true for a while** | The Allobroges held the land along the river; Hannibal was about 29; Saguntum was Rome's friend in 219 | A fact whose **subject is an entity**, with the time it holds (`from`, `to`, or the event it was true at) | Like any fact: passage and words |
| **Where something is today** | Coordinates of Cartagena, the Col Clapier, Grenoble | **Data on the entity**, not a fact: a gazetteer or our own map, with its provenance, like the heights in [provenance](../../data/provenance.json) | Hash and licence, like map data |

The step between the last two is the one that matters: **identifying an ancient place with a spot on today's map is a claim, and usually a modern one.** New Carthage is Cartagena (certain, the city never moved); the "Island" is the land between the Rhône and probably the Isère (Polybius gives no name, `river-not-named`); the Allobroges' town is perhaps Grenoble (Hoyos, and only on his route). So an entity holds:

```json
{
  "id": "allobrogian-town",
  "kind": "place",
  "names": { "polybius": "the town the enemy had issued from", "livy": "castellum, caput eius regionis" },
  "identified_as": [
    { "site": "grenoble", "by": "hoyos-mastering-the-west-2015 c7.3", "sure": "guessed", "route": "isere" }
  ],
  "facts": ["allobroges-hold-the-road", "town-taken"]
}
```

and the site holds the coordinates:

```json
{ "id": "grenoble", "point": [5.724, 45.188], "from": "gazetteer, id and licence recorded" }
```

- **Identifications are facts of their own** (`kind: "place"`), with sources: an ancient description, a modern historian, an excavation. `sure` is `certain`, `likely`, `guessed` or `disputed` (rivals, as for facts). The map draws a place firmly only when it is `certain`; the others are drawn as the reading of the route shown.
- **Coordinates are never cited to an ancient writer.** They come from the site, which comes from a gazetteer such as Pleiades (named in [routes](../routes.md#datasets-that-could-help); licence to be checked) or from our own map, with provenance.
- **Places are not always points.** A people's land is a vague area, a pass is a line, a river may have moved since 218 BC. An entity can carry a point, a line or an area, each marked how sure it is.
- **People change over time.** Age, office, command, allegiance: each is a fact with the time it holds. Peoples change sides (the Allobroges hostile, the Insubres allied), which the map's colours depend on.
- **Units and numbers** (the army, the elephants, the Numidian horse) are entities whose counts are facts at a time, with rivals where sources differ (Polybius 3.56 and Livy 21.38 on the army that reached Italy).
- **Today's `kind`** (`place`, `person`, `number`) says what sort of statement a fact is; the subject (event or entity) says what it is about. Both stay.

## The whole series (added 7 December)

The owner's next question: the Hannibal campaign will be **30 or more episodes** of about 20 minutes. Facts must link to each other, serve one episode's script and the storytelling of the whole campaign, allow callbacks from later episodes to earlier ones, and track how things change along the whole timeline. Today none of this exists: [vision](../vision.md) asks for facts "with source, place and date", [storytelling](../storytelling.md) works inside one video, and [plan](../plan.md) knows three videos.

### Layers, from the bottom up

| Layer | What it holds | Who writes it | Example |
|---|---|---|---|
| **Fact** | One claim, its passages and words (as today) | Research; judged by the verifier | `town-taken` |
| **Event** (decided) | What happened once, with who, where, when, order; names the facts of every source | Research; places and times judged | `alps-town-captured` |
| **State** | How a thing stood at a time: an army's size, the elephants left, who is allied with whom, who commands. Each value is a fact at a time; between two values the gap is unknown, never filled in silently | Research | Elephants: 37 at the Rhône (Polybius 3.42), how many after the Trebia … |
| **Thread** | A strand of the story across years: a person, a question, a motif. Names the events it runs through, in order | Script, with the owner | "The elephants", "Scipio learns from Hannibal", "Rome's manpower", "Carthage's support at home" |
| **Episode** | One video: its span on the timeline, its events, the threads it advances, its question for the viewer | Script; the owner approves the list | Episode 4: the Alps |
| **Series** | The order of episodes and the big questions of the whole campaign | The owner | "How could Rome lose every battle and still win the war?" |

Facts and events are evidence; threads, episodes and the series are **story**: choices of what to tell and in what order. Story never adds a claim. Where a thread says "because" (the town's capture frightened the neighbours, Polybius 3.51.13), the "because" is a fact with its passage, or it is told as an interpretation.

### Links between facts

| Link | Meaning | Today |
|---|---|---|
| Same event | Two sources tell the same thing | Missing; the event layer adds it |
| Rival | They tell it differently | `disputed_by` |
| Reckoned from | A date, place or number worked out from other facts | Missing; `when.from` in an event |
| Before, after, part of | Order in time | Missing; on events |
| Cause | One thing led to another | Only inside a claim; as a fact or an interpretation |
| Same entity | Same person, people, place or unit | Missing; entities |

### Callbacks across episodes

- A beat may **recall** an event told earlier: `"recalls": "alps-elephants-thirty-seven"`. The check finds the episode that told it, and warns if none did, or if that episode told a different version (a rival).
- A beat may **set up** a thread that a later episode pays off. The series list shows open setups that no episode has paid off yet.
- The writer asks: "What has the viewer already seen about Scipio?" The answer is every beat in earlier episodes that names an event of that thread.

### Changes over time: two different things

1. **The world changing** (states): the army shrinks, allies switch sides, commanders die. Shown on screen as counters and colours ([vision](../vision.md): "how many men are left … who commands"). Built from facts at times, never interpolated without saying so.
2. **Our knowledge changing** (a fact revised after an episode is out): git already keeps every change, and `compared` and `verified` lapse when a fact changes. What is missing is a **published** mark on episodes and an index of which episodes use which facts, so that a change lists the published episodes it touches and a correction note can be written.

### What this asks of the owner

- A first **series outline**: about 30 episodes as spans of the timeline (Saguntum 219 to Zama 202 and after), each with one question. An agent can draft it from the timeline; the choices are the owner's.
- A short list of **threads** to follow from the first episode, so that setups are planted early.

## Storage and queries (decided 7 December)

The owner asked whether facts should live in a database, perhaps a graph database, and how agents would use it. **Decided by the owner on 7 December 2026:**

- **The truth stays as files in git**: facts, events, entities, threads and episodes as JSON, one file each, as today. Git gives history, pull requests, reviews and the hash checks; every change is seen by a person or a check before it counts.
- **A query index is rebuilt from the files** on each run, in seconds: in memory, or SQLite (Node 22 ships `node:sqlite`, so no new language or server). It is never edited and never committed; deleting it loses nothing.
- **Agents read through a few read-only query commands** (or one tool that wraps them), for example: `facts --place allobrogian-town`, `timeline --from 218-09 --to 218-12`, `thread elephants`, `callbacks --episode 12`, `uses --fact town-taken` (which scripts and episodes use it).
- **Agents write only through files and pull requests**, as today, so `npm run check`, the verifier and the owner see every change.
- **A real graph database** (e.g. Neo4j) is worth it only at tens of thousands of facts across several campaigns. The index can be swapped then without changing the files. Decided so on 7 December; the discussion [#104](https://github.com/ChrisKre/hannibal-studio/issues/104) is closed until that size is in sight.

## How the screenwriter would use it

1. **Outline from events, not facts.** The Alps outline (#28) becomes a list of events in order; each beat names an event and picks the facts it tells.
2. **Find:** `npm run find -- --campaign alps --day 1-9`, `--place allobrogian-town`, `--who allobroges`, `--topic supply`. Each answer is the event with all its facts, sources, status and rivals.
3. **A timeline view** in the preview, later the studio app: events on the clock, the army's position on the map, which events have facts verified, which are still single-source.
4. **Scene-ready** is computed, not written: an event is ready for a scene when it has a place on the map, a time on the clock, and at least one verified fact. Time of day and season feed the map moods (night ambush, snow at the summit).

## Backfill and the Read routine

- **77 facts today**, about 30 more each night from the Read routine (03:31 Berlin).
- **Order:** first an event skeleton for the Alps from Polybius 3.47-3.56 and Livy 21.31-21.38 (about 25 events), written by Research and judged by the verifier; then existing facts linked to events; then Read links each new fact to an event, or proposes a new event.
- **Who judges context:** the verifier judges what a source states (place, day, time of day) like a claim; a `reckoned` date is judged as arithmetic from its named facts; `guessed` is told as a guess.
- **Read until then:** the facts it writes stay valid, because the new layer only points at them. Two choices: keep it running (backfill links them later at the same cost) or pause it until the format is decided (fewer facts to link, but the library waits).

## What the owner may not see yet

- **Context is evidence too.** A wrong date or place in metadata misleads as much as a wrong claim, and it is checked less, so it needs the same tracing.
- **Most dates are reckonings.** Polybius gives day counts and one star setting; the calendar date comes from us. The video must sound as unsure as the reckoning is. The fact-checker already tripped on this once: "am nächsten Morgen" in `alpen-30s-a` is only partly supported because Polybius and Livy place the speech on different days.
- **Unnamed places depend on the route theory.** Showing the town at Grenoble commits the video to one route; the map's label already says it is one possible route.
- **Without events, duplicates grow.** The same capture told by four sources becomes four unconnected facts, and a script may tell it twice or pick the weakest one.
- **The map and the studio app need the same layer**: the army's position at each day, moods from time of day and weather, the timeline in the editor.
- **Cost:** about 25 events for the Alps, plus links for every fact; the owner's review time stays bounded if events are judged by the verifier and only contradictions reach him.

## Questions for the owner (all answered 7 December: as recommended)

1. ~~An event layer above facts, or context fields on each fact only?~~ Decided 7 December: events above facts.
2. The Read routine until this is decided: keep running, or pause?
3. Should the verifier judge places and times, or only claims?
4. Which first: the Alps event skeleton (then #28 outline builds on it), or `topics` alone (#58) first?
5. Identifications of places as facts with `sure`, and coordinates as data from a gazetteer, as in "Facts about people and places"?
6. Threads, episodes and a series outline as in "The whole series": should a first series outline (about 30 episodes) be drafted now, before the Alps video, so that its setups are planted?
