# Ideas

46 ideas whose point was found in the opened data, 7 that failed, 7 not checked yet. State of 30 December 2026.

**What "checked" means here:** an assistant opened the dataset and worked the number out once. Only the ten on the [shortlist](#shortlist) were worked out a second time, by a second agent that did not see the first number. None of it is a fact in the sense of [evidence](../../../docs/evidence.md) yet. Reasons are guesses unless a source is named.

**How sure** is our judgement, not a test. *high*: we expect the point to survive small changes in how it is counted. *medium*: true in this data, with a weakness that the film must say. *low*: fun, but thin.

Datasets by their id: [datasets.md](datasets.md).

| No. | Idea | Field | Dataset | Sure |
|---|---|---|---|---|
| 1 | White Christmas is halving | Climate | ghcn-daily | high |
| 2 | Jena measures heat since 1824 | Climate | ghcn-daily | medium |
| 3 | Your city has moved south | Climate | ghcn-daily | medium |
| 4 | Weekend rain is a feeling | Climate | ghcn-daily | medium |
| 5 | The last frost comes 6 days earlier | Nature | ghcn-daily | high |
| 6 | Half of humanity on one percent of the land | People | ghs-pop | medium |
| 7 | Java has more people than Russia | People | ghs-pop, owid-co2 (population) | medium |
| 8 | Two thirds of Canada live south of Paris | People | ghs-pop | high |
| 9 | Egypt is a line | People | ghs-pop | high |
| 10 | Shenzhen grew tenfold | Cities | ghs-pop | medium |
| 11 | The Ruhr shrank while the world doubled | Cities | ghs-pop | medium |
| 12 | Every fifth flat is empty | Cities | census-gerda | high |
| 13 | The East aged in one generation | People | inkar-gerda | high |
| 14 | Young districts are the ones with many foreigners | People | inkar-gerda | high |
| 15 | The border village with 43 % foreigners | People | census-gerda | medium |
| 16 | The GDR is still visible in the nursery | People | inkar-gerda | high |
| 17 | Berlin lost its cheap rents | Money | inkar-gerda | medium |
| 18 | Japan froze its prices | Money | big-mac | high |
| 19 | How long a barista works for a cappuccino | Money | cappuccino | low |
| 20 | The most cars per head are not on the road there | Traffic | inkar-gerda | medium |
| 21 | The city farthest from a flight | Traffic | ourairports, natural-earth | medium |
| 22 | Doctors live in the city | Health | inkar-gerda | medium |
| 23 | Men and women grow old together again | Health | gapminder | medium |
| 24 | Niger is 34 years younger than Japan | People | gapminder | high |
| 25 | Britain burns less coal than in 1750 | Energy | owid-co2 | high |
| 26 | Pakistan went solar quietly | Energy | owid-energy | medium |
| 27 | China adds three Germanies of sun in a year | Energy | owid-energy | high |
| 28 | 330 times less power | Energy | owid-energy | medium |
| 29 | Switzerland imports its CO2 | Money | owid-co2 | medium |
| 30 | A line of -ow and -itz | Language | overture-divisions | high |
| 31 | The Danes left -by | Language | overture-divisions | medium |
| 32 | Tea came by ship, chai by land | Language | wals | medium |
| 33 | Our ü is rare | Language | wals | high |
| 34 | One island, one seventh of all languages | Language | glottolog | high |
| 35 | Where languages die | Language | glottolog | high |
| 36 | Africa sings its words | Language | wals | medium |
| 37 | Meteorites do not fall on Antarctica more often | Nature | meteorites | high |
| 38 | Earthquakes draw the volcanoes | Nature | quakes, volcanoes | high |
| 39 | Bolivia plays with the thin air | Sport | football | medium |
| 40 | In Kashgar noon is at three | Time | natural-earth | high |
| 41 | Former enemies became twins | History | wikidata | medium |
| 42 | Where the vegetables grow, the men are | Work | eurostat-grid, overture-landuse | medium |
| 43 | Spain looks empty and lives crowded | People | eurostat-grid | high |
| 44 | The countryside is male, the city female | People | eurostat-grid | high |
| 45 | A foreign town in the woods | History | eurostat-grid | medium |
| 46 | Poland's island of children | People | eurostat-grid | medium |

## Shortlist

The ten best, in the order recommended on 30 December 2026: **30, 3, 13, 41, 1, 37, 32, 35, 40, 6**. The owner chose 30 as the first episode. A page with a picture of each: [Ten film ideas](https://claude.ai/artifact/XJ3sQALB9m4nwJVMV3j4b2).

The second count changed three of them: 3 and 6 had to be reworded, 35 was wrong. **Lesson: work a number out again, a second way and by someone who has not seen it, before it is shown.**

## The ideas

### 1. White Christmas is halving

- **Point:** In 1961 to 1990 snow lay on all three Christmas days in 29 % of years at an average German station, in 1996 to 2025 in 15 %.
- **Data:** ghcn-daily. 177 German stations.
- **Map:** Dots of all stations; each flips from white to grey as the years run.
- **Sure:** high. **Could be wrong:** Stations sit where they were kept, more in hills than people live. Lost in 173 of 177 stations. **Second count:** 29.5 and 15.2 % with 217 stations; only stations under 300 m 17.7 and 7.4 %; at 3 cm 22.9 and 12.3 %.

### 2. Jena measures heat since 1824

- **Point:** Days of 30 °C or more rose from 9.8 a year (1950 to 1979) to 21.5 (2010 to 2025).
- **Data:** ghcn-daily. Jena, 1824 to 2026.
- **Map:** One city; every year a ring round it, turning red.
- **Sure:** medium. **Could be wrong:** The data is not corrected for moved instruments or a growing city.

### 3. Your city has moved south

- **Point:** Berlin of 1996 to 2025 has the monthly temperatures that the Upper Rhine had in 1961 to 1990.
- **Data:** ghcn-daily. Berlin against about 540 stations.
- **Map:** Cities slide along lines to their old twin.
- **Sure:** medium. **Could be wrong:** Only temperature, no rain. Name the region, not one town. **Second count:** 466 stations, Mainz first (0.33 °C apart), then Gernsheim; the first count has Gernsheim first (0.38 °C). An earlier version with 26 stations said Basel and Dijon: too few to compare. Munich, Stuttgart, Hamburg and Cologne were counted once.

### 4. Weekend rain is a feeling

- **Point:** Every weekday has the same share of rainy days: between 33.5 and 34.5 %.
- **Data:** ghcn-daily. German stations, 1961 to 2026.
- **Map:** Seven maps of Germany that turn out the same.
- **Sure:** medium. **Could be wrong:** Rain of 1 mm or more. Differences this small were not tested for chance.

### 5. The last frost comes 6 days earlier

- **Point:** The last frost of spring moved from about 27 April to about 22 April.
- **Data:** ghcn-daily. 163 German stations, 1961 to 1990 against 1996 to 2025.
- **Map:** A frost line that withdraws up the hills.
- **Sure:** high. **Could be wrong:** Average hides single late frosts, which still kill blossom. Earlier at 133 of 163 stations.

### 6. Half of humanity on one percent of the land

- **Point:** Half of all people live on about 1 % of the land.
- **Data:** ghs-pop. World, 2020.
- **Map:** The world empties until only the full half is left, then the pieces slide together.
- **Sure:** medium. **Could be wrong:** The area depends on the cell size: 484,000 km² with cells of 1 km, 1.69 million with 10 km. Always name the cell size. **Second count:** 514,000 and 1.85 million km² in equal-area cells. The comparison with Spain is withdrawn.

### 7. Java has more people than Russia

- **Point:** About 151 million on one island, 146 million in the largest country.
- **Data:** ghs-pop, owid-co2 (population). 2020.
- **Map:** Java laid over Russia, both filled with dots.
- **Sure:** medium. **Could be wrong:** Java is measured in a rectangle that may take in a little of its neighbours.

### 8. Two thirds of Canada live south of Paris

- **Point:** 69 % of Canadians live farther south than Paris (48.86° north).
- **Data:** ghs-pop. Canada, 2020.
- **Map:** The line of Paris runs across Canada; the people above it fade.
- **Sure:** high. **Could be wrong:** Depends on the model, but little: the big cities lie far from the line.

### 9. Egypt is a line

- **Point:** 95 % of Egyptians live on about 20,000 km², some 2 % of the country.
- **Data:** ghs-pop. Egypt, 2020.
- **Map:** The desert goes dark, the Nile lights up.
- **Sure:** high. **Could be wrong:** Depends on the model; the country area is from memory.

### 10. Shenzhen grew tenfold

- **Point:** From 1.6 to 15.6 million people between 1975 and 2020; Dubai from 0.2 to 4.1 million.
- **Data:** ghs-pop. Rectangles round the cities.
- **Map:** Towers of people rising, with the Ruhr beside them as a ruler.
- **Sure:** medium. **Could be wrong:** Rectangles, not city limits; 1975 is the weakest year of the model.

### 11. The Ruhr shrank while the world doubled

- **Point:** The Ruhr went from 4.9 to 4.7 million, the world from 4.1 to 7.8 billion.
- **Data:** ghs-pop. 1975 to 2020.
- **Map:** Two counters, one map.
- **Sure:** medium. **Could be wrong:** A rectangle, not the official Ruhr region.

### 12. Every fifth flat is empty

- **Point:** In Altenburg 20.2 % of flats stand empty, in Garching near Munich 1.8 %.
- **Data:** census-gerda. German municipalities, 2022.
- **Map:** Lights in windows that go out, town by town.
- **Sure:** high. **Could be wrong:** Why they are empty is not in the data.

### 13. The East aged in one generation

- **Point:** In 1995 the median age was 39.5 in East and West; in 2023 it was 47.6 and 44.3.
- **Data:** inkar-gerda. 400 districts, 1995 to 2023.
- **Map:** A border that is invisible in 1995 and appears by itself.
- **Sure:** high. **Could be wrong:** Middle district of each side. Berlin counts as West here. **Second count:** mean of the districts, without Berlin, 39.5 and 39.5, then 47.4 and 44.3. Not settled: whether the table gives a mean or a median age. The usual reason, young people leaving, needs a source.

### 14. Young districts are the ones with many foreigners

- **Point:** The two go together strongly (rank correlation -0.76 between age and share of foreigners).
- **Data:** inkar-gerda. 400 districts, 2022.
- **Map:** Two maps that slide over each other.
- **Sure:** high. **Could be wrong:** Goes together, not causes: jobs draw both. Within the East only -0.47.

### 15. The border village with 43 % foreigners

- **Point:** In Perl, beside Luxembourg, 43.1 % of residents are foreigners, more than in Offenbach (37.9 %).
- **Data:** census-gerda. Municipalities, 2022.
- **Map:** The border lights up, not the big cities.
- **Sure:** medium. **Could be wrong:** That people work in Luxembourg and live here is a guess. Two smaller places lie higher, for reasons not checked.

### 16. The GDR is still visible in the nursery

- **Point:** Children under three in day care: 62.7 % in the East, 33.5 % in the West (2023); 40.7 and 7.1 % in 2006.
- **Data:** inkar-gerda. 400 districts.
- **Map:** The old border stays while both sides darken.
- **Sure:** high. **Could be wrong:** Middle district of each side. Berlin counts as West here.

### 17. Berlin lost its cheap rents

- **Point:** Asking rents went from about 6 to about 15 euros per m² (2010 to 2023), the fastest rise of all districts.
- **Data:** inkar-gerda. 400 districts.
- **Map:** Towers of rent; Berlin overtakes city after city.
- **Sure:** medium. **Could be wrong:** Rounded to whole euros, so "2.5 times" may be 2.2 to 2.8. New offers, not what people pay.

### 18. Japan froze its prices

- **Point:** A Big Mac cost 2.77 dollars in Japan in 2000 and 3.08 in 2026; in the USA it went from 2.24 to 6.22.
- **Data:** big-mac. 2000 to 2026.
- **Map:** Burgers as towers; Japan stays small.
- **Sure:** high. **Could be wrong:** Much of it is the weak yen, not only prices.

### 19. How long a barista works for a cappuccino

- **Point:** 15 minutes in Germany, 10 in Australia, 172 in India.
- **Data:** cappuccino. Countries, 2026.
- **Map:** Clocks on the map that run at different lengths.
- **Sure:** low. **Could be wrong:** Reported by viewers; India rests on 11 answers.

### 20. The most cars per head are not on the road there

- **Point:** Wolfsburg has 940 cars per 1,000 people, Berlin 339.
- **Data:** inkar-gerda. 400 districts, 2023.
- **Map:** A map with one absurd spike, then the reason.
- **Sure:** medium. **Could be wrong:** Company cars registered at the factory are the likely reason: a guess. Good film about a trap in data.

### 21. The city farthest from a flight

- **Point:** Abéché in Chad has over 100,000 people and 486 km to the next airport with scheduled flights.
- **Data:** ourairports, natural-earth. Cities over 100,000.
- **Map:** Circles grow from each airport until one city is left.
- **Sure:** medium. **Could be wrong:** Cities in Ukraine come close because of the war. Airport list kept by volunteers.

### 22. Doctors live in the city

- **Point:** 31 doctors per 10,000 people in Rosenheim, 7 in the district of Coburg.
- **Data:** inkar-gerda. 400 districts, 2022.
- **Map:** Bright cities, dark rings round them.
- **Sure:** medium. **Could be wrong:** Many people from the ring go to the doctor in the city, so it looks worse than it is.

### 23. Men and women grow old together again

- **Point:** In Germany women lived 6.5 years longer in 1980 and 4.7 in 2023; in Ukraine it is 13.3.
- **Data:** gapminder. Countries, 1950 to 2023.
- **Map:** Two layers per country, the gap between them.
- **Sure:** medium. **Could be wrong:** Ukraine 2023 shows the war and is an estimate.

### 24. Niger is 34 years younger than Japan

- **Point:** Half of Niger is under 15.4 years old, half of Japan over 49.4.
- **Data:** gapminder. 2024.
- **Map:** Countries sorted by age along a line, then back.
- **Sure:** high. **Could be wrong:** 2024 is an estimate of the UN.

### 25. Britain burns less coal than in 1750

- **Point:** CO2 from coal fell to 5.3 million tonnes in 2025, the lowest since the series begins in 1750 (peak 502 in 1916).
- **Data:** owid-co2. United Kingdom, 1750 to 2025.
- **Map:** Smoke that rises for 170 years and vanishes in ten.
- **Sure:** high. **Could be wrong:** 2025 may be revised. Coal burnt abroad for British goods is not in it.

### 26. Pakistan went solar quietly

- **Point:** Solar grew from 2.8 % of electricity in 2020 to 18.8 % in 2025, more than Germany (17.9 %).
- **Data:** owid-energy. 2020 to 2025.
- **Map:** A race of two countries.
- **Sure:** medium. **Could be wrong:** Pakistan's roofs are hard to count, so the figure is partly estimated.

### 27. China adds three Germanies of sun in a year

- **Point:** Its solar power grew by 336 TWh in 2025; all German solar power makes 90.
- **Data:** owid-energy. 2025.
- **Map:** Germany's whole output as a tile, dropped into China again and again.
- **Sure:** high. **Could be wrong:** China has 17 times as many people.

### 28. 330 times less power

- **Point:** A person in Chad uses about 19 kWh a year, a German 6,100.
- **Data:** owid-energy. 2023.
- **Map:** Lights on the map, scaled per person.
- **Sure:** medium. **Could be wrong:** Private generators and panels are hardly counted.

### 29. Switzerland imports its CO2

- **Point:** 3.6 tonnes per head at home, 13.3 with imported goods; Germany 7.0 and 9.0.
- **Data:** owid-co2. 2023.
- **Map:** Emissions flow back to the buyer.
- **Sure:** medium. **Could be wrong:** Trade emissions are modelled.

### 30. A line of -ow and -itz

- **Point:** 95 % of German places ending in -ow or -itz lie east of 11° east, against 48 % of all places.
- **Data:** overture-divisions. About 3,000 places.
- **Map:** Names light up; an old border draws itself.
- **Sure:** high. **Could be wrong:** That these endings are Slavic needs a linguistic source, and some are not. **Second count:** 95.3 % of 3,071 places; 95.2 % without hamlets.

### 31. The Danes left -by

- **Point:** 93 % of the 71 places ending in -by lie north of 54.3°, close to Denmark.
- **Data:** overture-divisions. Germany.
- **Map:** Second half of the same film.
- **Sure:** medium. **Could be wrong:** Few cases. A few, such as Barby on the Elbe, are something else.

### 32. Tea came by ship, chai by land

- **Point:** 110 of 230 languages say a form of "cha", 84 a form of "te".
- **Data:** wals. World.
- **Map:** Two waves run out of China, one over land, one over sea.
- **Sure:** medium. **Could be wrong:** The routes are the atlas authors' reading, not in the numbers. Portuguese says cha though it came by ship. **Second count:** the same.

### 33. Our ü is rare

- **Point:** Only 37 of 562 languages have sounds like ü or ö.
- **Data:** wals. World.
- **Map:** Germany and a few islands of sound light up.
- **Sure:** high. **Could be wrong:** A sample of languages. 29 of the 37 are spoken in Europe and Asia.

### 34. One island, one seventh of all languages

- **Point:** 1,197 of 8,312 languages lie on and round New Guinea.
- **Data:** glottolog. World.
- **Map:** A small island swells to a seventh of the map.
- **Sure:** high. **Could be wrong:** A rectangle that includes nearby islands.

### 35. Where languages die

- **Point:** 64 % of Australia's rated languages are extinct, 6 % of Africa's.
- **Data:** glottolog. World.
- **Map:** Points that go out.
- **Sure:** high. **Could be wrong:** Extinct as listed by Glottolog, which includes languages being revived. 8,246 languages with a rating, without dialects. **Second count:** corrected the first (80 and 7 %), which could not be repeated.

### 36. Africa sings its words

- **Point:** 88 % of the African languages in the sample use pitch to tell words apart, none of the Australian.
- **Data:** wals. 527 languages.
- **Map:** A map you can hear.
- **Sure:** medium. **Could be wrong:** A sample. A link to climate is claimed and disputed.

### 37. Meteorites do not fall on Antarctica more often

- **Point:** Yet 71 % of all finds with a known place come from there, and none from a large part of the Amazon.
- **Data:** meteorites. World, to 2013.
- **Map:** First the finds, then where people look.
- **Sure:** high. **Could be wrong:** Almost a third of the finds have no usable place; counting them too, it is at least 50 %. **Second count:** the same 71.1 % of 31,091; none of those seen falling fell there. A film about how looking makes data.

### 38. Earthquakes draw the volcanoes

- **Point:** 71 % of strong quakes happen within 300 km of a volcano; of random points on the globe, 12 % lie that close.
- **Data:** quakes, volcanoes. 1965 to 2016.
- **Map:** Quakes appear one by one until the edges of the plates are there.
- **Sure:** high. **Could be wrong:** Goes together: both come from the plates.

### 39. Bolivia plays with the thin air

- **Point:** In World Cup qualifiers since 1980 Bolivia takes 61 % of the points at home and 10 % away, the widest gap in South America.
- **Data:** football. 80 home, 80 away matches.
- **Map:** A pitch that rises to 3,600 m.
- **Sure:** medium. **Could be wrong:** Points count a draw as half. Height is the likely cause, not proven. La Paz: 72 of 80 home matches.

### 40. In Kashgar noon is at three

- **Point:** All China uses one time, so in Kashgar the sun stands highest almost three hours after noon.
- **Data:** natural-earth. World cities over 200,000.
- **Map:** Sun and clock run over the map and drift apart.
- **Sure:** high. **Could be wrong:** Worked out from longitude only; many people there use a local time of their own (from memory). **Second count:** the same, 14:56, moving between 14:40 and 15:10 over the year.

### 41. Former enemies became twins

- **Point:** Wikidata lists 1,466 town partnerships between Germany and France, 534 with Poland and 451 with Italy.
- **Data:** wikidata. Germany, 30 December 2026.
- **Map:** Threads tie the two countries together until the border disappears under them.
- **Sure:** medium. **Could be wrong:** Counts what volunteers entered, about 1,300 German places. First among the 14 countries compared. **Second count:** the same (16 countries); German municipalities only 1,381, 496 and 436. A shorter list of cities only gave the opposite result.

### 42. Where the vegetables grow, the men are

- **Point:** Rural square kilometres with at least 20 ha of greenhouses have 112.5 men per 100 women, those with under 5 ha 98.4.
- **Data:** eurostat-grid, overture-landuse. Nine countries, 2021.
- **Map:** Spots with many more men light up in Spain, Italy, Portugal and Greece; then the greenhouses appear under them.
- **Sure:** medium. **Could be wrong:** Strong in Spain (130 against 103), no effect in Germany, France, Poland and the Netherlands. Greenhouses are unevenly mapped, Portugal rests on 451 people. That it is migrant farm labour is a guess.

### 43. Spain looks empty and lives crowded

- **Point:** The middle Spaniard lives in a square kilometre with 6,304 people, the middle German with 1,946.
- **Data:** eurostat-grid. 2021.
- **Map:** Spain goes dark, then a few towers rise.
- **Sure:** high. **Could be wrong:** Countries place people into cells differently. Spain stays first of ten countries with cells of 2 and 5 km. Not compared with ghs-pop.

### 44. The countryside is male, the city female

- **Point:** In 28 of 29 countries, areas with few people have more men per woman than the big cities.
- **Data:** eurostat-grid. 2021.
- **Map:** Female islands in a male sea.
- **Sure:** high. **Could be wrong:** Age is mixed in. A modest surprise.

### 45. A foreign town in the woods

- **Point:** In one square of 20 km in the north-east of Lithuania 48 % of the people were born abroad.
- **Data:** eurostat-grid. 2021.
- **Map:** A dark country with one bright dot.
- **Sure:** medium. **Could be wrong:** Only one square size tried. The town (Visaginas) and the reason (a Soviet nuclear plant) are from memory.

### 46. Poland's island of children

- **Point:** West of Gdańsk 23.8 % of the people are under 15, in Poland 15.6 %.
- **Data:** eurostat-grid. 2021.
- **Map:** One glowing patch.
- **Sure:** medium. **Could be wrong:** First also with squares of 10 and 40 km. The reason is open; suburbs may play in.

## Did not hold

Kept so that nobody proposes them again.

- **Nigeria will have 730 million people.** The copy at Gapminder is an old forecast. Take the current UN figures.
- **Six thousand years of the largest cities.** The open collection Stadestér (zenodo.org/records/17172245) counts places twice and puts 10.8 million people in Montevideo in 2000. The older Yale list on Figshare was not opened.
- **Home advantage in football is dying.** Not in this data: 63 % of the points in the 1970s, 62 % in the 2020s.
- **Switzerland has the most railway stations.** An artefact of the list, which counts bus stops.
- **Germany is the land of castles.** The list takes only castles with an article and a photo.
- **In north-west Spain 40 % moved within a year.** The census grid says so; not believed, probably a fault in its columns.
- **Doctors go where the old people are.** No link (rank correlation -0.12).

## Not checked

The data was not opened.

- Where Germans move to and from, by district (Destatis).
- New Year's Eve as the dirtiest hour of the year (Umweltbundesamt, OpenAQ).
- Turnout and election results since 1953 by district (GERDA; free, but stored where I cannot download it).
- Street names: who is honoured where (OpenStreetMap; its query server did not answer).
- Delays of trains (Deutsche Bahn).
- Migrating storks (Movebank).
- Life expectancy by district (RKI, BBSR).
