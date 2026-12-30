# Storyboard: Warum heißt dein Ort so?

**Version 1, 30. Dezember 2026. Von Chris freigegeben**, mit dem Auftrag, zuerst Szene 2 in Bewegung zu versuchen. Was der Zuschauer in jeder Szene sieht, zum [Text](../content/scripts/place-names-a.json), den Chris am selben Tag freigegeben hat. 99 Einstellungen, etwa 24 Minuten Sprechtext. Geschrieben für den Stil [Ortsschild bei Nacht](../../../docs/design/episode-1-look.md), deshalb nicht im Format der Storyboards der Hannibal-Reihe. Im Studio ist dafür nichts gebaut.

Die Standbilder sind mit den echten Ortsdaten gezeichnet: `SET=board node render.ts --at 0` in [scratch/data-clips](../../../scratch/data-clips/README.md).

## Regeln für die Bilder

- **Gelb ist ein alter Name.** Solange wir beide Endungen zusammen zeigen, sind alle gelb. Ab Szene 4 wird -itz orange.
- **Weiß ist ein neuer Name.** Jeder Name, den ein Amt oder eine Regierung verordnet hat, steht auf einem weißen Schild. So sieht man in Szene 10 und 12 sofort, was geblieben ist.
- **Dunkel ist ein Name, der weg ist.** Das Schild geht aus, es verschwindet nicht.
- **Hellblau sind die Menschen.** Figuren haben keine Gesichter, denn wir wissen nicht, wie sie aussahen.
- **Erfundenes sieht erfunden aus.** Figuren, Hände und Papier sind flach gezeichnet. Wo man es für echt halten könnte, steht es klein dabei.

Die letzte Spalte sagt, worauf das Bild beruht: **aus Daten** (29 Einstellungen), **nach der Quelle gezeichnet** (29) oder **erfundenes Bild** (41), also ein Zeichen für etwas, das keine Quelle so zeigt. Die Belege jedes Satzes stehen im Text.

## 1. Die Meldung (1:10)

Ein Brief liegt auf dem dunklen Land, und die Schilder fangen an zu flackern.

![Der Brief liegt auf der Karte, darunter flackern die Schilder.](storyboard/01a-brief.jpg)

![Die Frage des Films: Alles geht aus, nur zwei Buchstaben bleiben.](storyboard/01b-frage.jpg)

| Sätze | Was man sieht | Beruht |
|---|---|---|
| `meldung-1937`, `meldung-merken` | Der Brief gleitet auf das dunkle Land. Erst leuchtet das Datum, dann der Name Emil Stürtz. Beim Satz „Merk dir diesen Namen“ steht nur noch der Name im Licht. | nach der Quelle gezeichnet |
| `meldung-verschwinden` | Die Zeile „nach und nach verschwinden“ wird gelb angestrichen. Unter dem Brief flackern Schilder, darunter auch blaue für Flüsse und Bäche. | nach der Quelle gezeichnet |
| `meldung-wendisch` | Das Wort „wendischen“ löst sich aus dem Brief und schwebt über der Lausitz, die schwach aufleuchtet. | nach der Quelle gezeichnet |
| `meldung-listen` | Der Brief teilt sich in viele kleine Briefe. Sie fliegen in die Kreise, und in jedem Kreis klappt eine leere Liste auf. | erfundenes Bild |
| `meldung-antwort` | Fahrt ins Osthavelland. Bötzow, Karpzow und Kartzow schreiben sich in die Liste, das „ow“ heller als der Rest. Der Satz des Landrats erscheint als Schreibmaschinenzeile. | nach der Quelle gezeichnet |
| `meldung-frage` | Alles geht aus. Von einem Schild bleibt nur „ow“. | erfundenes Bild |

**Fehlt noch:**

- Grenzen der Kreise von 1937. Bis wir sie haben, zeigt ein Lichtkreis ungefähr, wo das Osthavelland liegt.

## 2. Das Licht geht an (2:39)

Erst Staub, dann Licht, dann eine Kante, die niemand gezeichnet hat. Beide Endungen haben hier noch dieselbe Farbe.

![89.330 Orte fallen als Staub auf das leere Land.](storyboard/02a-staub.jpg)

![Licht an: Im Osten steht Schild neben Schild. Die Kante zieht sich selbst.](storyboard/02b-kante.jpg)

![Die Probe: Erst wiegen wir alle Orte, dann nur die leuchtenden.](storyboard/02c-waage.jpg)

| Sätze | Was man sieht | Beruht |
|---|---|---|
| `licht-alle-orte`, `licht-nichts` | 89.330 Punkte rieseln auf die leere Karte, bis das ganze Land bedeckt ist. Die Zahl zählt mit. | aus Daten |
| `licht-suche` | Zwei leere Schilder stehen links, eins bekommt „-ow“, eins „-itz“. Chemnitz und Görlitz fallen als Beispiele darunter. | aus Daten |
| `licht-an`, `licht-hinsehen` | Die Schilder gehen in Gruppen an, erst wenige, dann Hunderte. Bewegung 2. Dann fährt die Kamera zurück, bis das ganze Land im Bild ist. | aus Daten |
| `licht-kante` | Der dunkle Westen wird noch dunkler. Am Rand des Lichts zieht sich eine weiße Fahrbahnmarkierung von Norden nach Süden. Bewegung 3. | aus Daten |
| `licht-nur-namen`, `licht-zweifel` | Flüsse und Grenzen blinken kurz auf und verschwinden wieder, nur die Namen bleiben. Dann geht auch das Licht aus, und der Staub liegt wieder da. | aus Daten |
| `probe-strich` | Ein gerader Strich fällt am 11. Längengrad durchs Land. Aus ihm wächst eine Waage. | aus Daten |
| `probe-alle` | Der Staub aller Orte rieselt in die Waagschalen. Sie bleibt fast im Gleichgewicht: 48 zu 52. | aus Daten |
| `probe-leuchtende`, `probe-kein-zufall` | Der Staub fällt ab, nur die leuchtenden Schilder rieseln nach. Die östliche Schale kracht herunter: 95 von 100. | aus Daten |
| `licht-ddr`, `licht-viel-aelter` | Neben der leuchtenden Kante erscheint grau die alte innerdeutsche Grenze. Ein Kalender läuft rückwärts, an 1949 vorbei bis ins Mittelalter, und die graue Linie löst sich auf. | aus Daten |
| `licht-haken` | Nur die Kante steht noch auf der schwarzen Karte. | aus Daten |

**Ausprobiert:** Diese Szene gibt es als bewegten Probeclip, 2:17 Minuten, mit der Stimme des Studios. Gebaut mit [scene2.ts](../../../scratch/data-clips/scene2.ts), jede Bewegung hängt an einem gesprochenen Wort. Was wir dabei gelernt haben, steht in den [Datenanimationen](../../../docs/features/data-animations/proposal.md).

**Fehlt noch:**

- Der genaue Verlauf der innerdeutschen Grenze. Im Probeclip ist sie aus den heutigen Landesgrenzen zusammengesetzt (Natural Earth, gemeinfrei), das ist nah dran, aber nicht exakt. Das steht im Bild.
- Die gezeichnete Kante ist erst einmal gerechnet. Sie braucht die zweite Rechnung.

## 3. Die Falschen (1:43)

Wir greifen unsere eigene Karte an. Wer leuchtet da auf der falschen Seite?

![144 Lichter auf der falschen Seite.](storyboard/03a-ausreisser.jpg)

![Dreimal derselbe Name, zweimal im Licht, einmal nicht.](storyboard/03b-ihlow.jpg)

| Sätze | Was man sieht | Beruht |
|---|---|---|
| `falsche-im-westen` | Der Osten wird schwächer. Links vom Strich blinken einzelne Schilder auf, die Zahl läuft bis 144. Bewegung 5. | aus Daten |
| `falsche-namen`, `falsche-geirrt` | Titz, Bitz, Schlitz und Ihlow melden sich nacheinander mit Namen. Dann blinken alle vier, und die Kante dahinter wird unsicher. | aus Daten |
| `falsche-ihlow`, `falsche-ihlow-offen` | Drei Schilder mit demselben Namen steigen auf. Die zwei in Brandenburg bleiben hell, das im Westen wird grau und bekommt ein Fragezeichen. | aus Daten |
| `falsche-unecht`, `falsche-au` | Die einsamen Schilder werden eins nach dem anderen blass. Groß im Bild tauscht ein Schild seine letzten Buchstaben: aus -au wird -ow. | erfundenes Bild |
| `falsche-spur` | Ein einzelner Fußabdruck im Dunkeln. Dann Tausende, und alle laufen nach Osten. | erfundenes Bild |
| `falsche-stuertz`, `falsche-frage` | Das Land um Brandenburg wird dunkel, der Brief mit dem Namen Emil Stürtz glüht kurz auf. Am Ende stehen nur noch „-ow“ und „-itz“ da. | nach der Quelle gezeichnet |

## 4. Der Mensch im Namen (2:36)

Wir drehen ein Schild um. Auf der Rückseite steht ein Mensch. Erst am Ende bekommen die Endungen zwei Farben.

![Die Rückseite des Schilds: die Schreibung von 1222 und Wenzels Lesung.](storyboard/04a-boehlitz.jpg)

![Zwei Deutungen, ein Schild. Der Biber kommt in Szene 8 wieder.](storyboard/04b-bobritz.jpg)

![Jetzt bekommen die Endungen zwei Farben, und das Licht teilt sich.](storyboard/04c-farben.jpg)

| Sätze | Was man sieht | Beruht |
|---|---|---|
| `sinn-umdrehen`, `sinn-boehlitz` | Das Schild Böhlitz dreht sich auf seinem Pfosten. Hinten steht erst „Buliz“, dann „Bulici“, dann „die Leute des Bula“. | nach der Quelle gezeichnet |
| `sinn-bula`, `sinn-bula-rund` | Hinter dem Schild steht eine runde Figur ohne Gesicht. Sie kullert ein Stück zur Seite und steht wieder auf. | erfundenes Bild |
| `sinn-leute` | Weitere Schilder drehen sich um, hinter jedem steht eine Gruppe kleiner Figuren. | erfundenes Bild |
| `sinn-besitz` | Ein Schild auf -ow dreht sich. Dahinter steht eine einzelne Figur, die Hand an einem Haus. | erfundenes Bild |
| `sinn-norden-offen`, `sinn-norden-ehrlich` | Auf der Karte bleiben die Schilder im Süden umgedreht. Die im Norden rühren sich nicht und bekommen ein großes Fragezeichen. | aus Daten |
| `sinn-bobritz`, `sinn-bobritz-indizien`, `sinn-biber-merken` | Ein Schild flackert am Fluss: Bobritz. Links baut ein Biber, rechts stehen Leute. Die Seite mit den Leuten wird etwas heller. Dann schwimmt der Biber aus dem Bild. | nach der Quelle gezeichnet |
| `sinn-farben` | Die Karte kommt zurück. Die Schilder auf -itz drehen sich und sind orange, -ow bleibt gelb. Das Licht teilt sich in Nord und Süd. | aus Daten |
| `sinn-versteckt` | Im Süden glimmen unter den orangen Schildern blasse auf -au. | aus Daten |
| `sinn-haken` | Die Schilder bleiben hell, die kleinen Figuren dahinter verblassen. | erfundenes Bild |

**Fehlt noch:**

- Alle Orte auf -au müssten wir zählen und eingrenzen. Bis dahin ist das Glimmen nur eine Andeutung und muss so beschriftet sein.

## 5. Der Saum (1:48)

Aus der Kante wird eine Sprachgrenze, und aus der Grenze ein Saum.

![Elbe und Saale legen sich neben die Kante.](storyboard/05a-fluesse.jpg)

![Von nahem ist die Kante keine Linie: Dörfer beider Art liegen dicht nebeneinander.](storyboard/05b-saum.jpg)

| Sätze | Was man sieht | Beruht |
|---|---|---|
| `saum-wanderung` | Kleine Lichter ziehen von Osten ins leere Land und lassen sich nieder. Daneben steht: ungefähr, Weg und Zahl unbekannt. | erfundenes Bild |
| `saum-linie`, `saum-antwort` | Elbe und Saale leuchten blau auf und legen sich neben die Kante. Fluss und Kante werden zu einem hellen Band. | aus Daten |
| `saum-keine-mauer`, `saum-nachbarn` | Flug hinunter ins Wendland, bis man die Schilder lesen kann. Bewegung 6. Ein Weg läuft von einem Dorf ins nächste und wechselt auf halber Strecke die Farbe. | aus Daten |
| `saum-keine-vorfahren` | Menschen von heute gehen an einem Schild vorbei. Keine Linie verbindet sie mit den Figuren dahinter. | erfundenes Bild |
| `saum-burgen` | Taucha, Eilenburg und Püchau gehen als drei Burgen an. Ihr Licht legt sich über die Dörfer dazwischen. | nach der Quelle gezeichnet |
| `saum-verstummt` | Über den Dörfern schwingen Stimmen als kleine Wellen. Eine nach der anderen wird flach, nur in der Lausitz schwingt es weiter. | erfundenes Bild |
| `saum-frage`, `saum-haken` | Es ist still, die Schilder leuchten noch. Der Brief von 1937 zieht als Schatten darüber. Dann schwenkt der Blick in den schwarzen Westen. | erfundenes Bild |

## 6. Die anderen Schichten (1:46)

Jetzt geht überall Licht an, jede Endung in ihrer Farbe.

![Alle Schichten zugleich, aus der echten Ortsliste.](storyboard/06-schichten.jpg)

| Sätze | Was man sieht | Beruht |
|---|---|---|
| `schichten-ingen` | Der Südwesten geht in Blau an, Dorf für Dorf. | aus Daten |
| `schichten-ing` | Das Blau springt nach Bayern und verliert dabei zwei Buchstaben. Kurze Pause zum Raten, dann die 95. | aus Daten |
| `schichten-wald`, `schichten-axt` | Wald wächst über die Karte. In drei Gegenden öffnen sich Lichtungen, darin stehen -rath, -rode und -rade in Grün. | erfundenes Bild |
| `schichten-by` | Ganz im Norden gehen 67 Schilder in Rosa an. | aus Daten |
| `schichten-lesen` | Alle Farben leuchten gleichzeitig. | aus Daten |
| `schichten-falle`, `schichten-kein-stammbaum` | „Alemannen“ und „Franken“ legen sich groß über die Endungen, bekommen Risse und zerfallen. Die Schilder bleiben. | erfundenes Bild |
| `schichten-haken` | Alle Farben leuchten. Eine Hand greift nach einem Schalter. | erfundenes Bild |

**Fehlt noch:**

- Die Zählung der Endungen in dieser Szene ist nur einmal gemacht. Sie braucht die zweite.

## 7. Der Krieg gegen die Namen (2:33)

Die Antwort auf die Frage. Dann gehen die Lichter aus, im Osten in Bahnen, bei uns einzeln.

![Die Behauptung und das Schild, das ihr widerspricht.](storyboard/07a-boden.jpg)

![146 Umbenennungen, jede ein Schild. Neue Namen sind im ganzen Film weiß.](storyboard/07b-146.jpg)

| Sätze | Was man sieht | Beruht |
|---|---|---|
| `krieg-zurueck` | Die Farben gehen aus. Der Brief liegt wieder da. | nach der Quelle gezeichnet |
| `krieg-boden` | Ein Plakat mit „urgermanischer Boden“ deckt den Osten zu. Die Schilder scheinen durch das Papier. | erfundenes Bild |
| `krieg-antwort` | Plakat und Schild stehen sich gegenüber. Die Buchstaben „ow“ brennen ein Loch ins Papier. | erfundenes Bild |
| `krieg-zweck` | Eine lückenlose Reihe weißer Schilder wird über die gelben gemalt. | erfundenes Bild |
| `krieg-sorben` | In der Lausitz geht ein Saal dunkel. Die letzten schwingenden Wellen aus Szene 5 werden flach gedrückt. | erfundenes Bild |
| `krieg-geheim` | Eine Zeitungsseite mit einer geschwärzten Spalte. | erfundenes Bild |
| `krieg-naundorf` | Über dreißig Schilder „Naundorf“ bleiben hell. Das eine Schild „Jüdenhain“ geht aus. | nach der Quelle gezeichnet |
| `krieg-wehrmacht` | Eine Heereskarte auf einem Tisch. Namen darauf streichen sich selbst durch. | erfundenes Bild |
| `krieg-osten` | Die Karte wird weiter, bis in die Grenzen von 1937. In Ostpreußen und Schlesien gehen die Lichter in Bahnen aus. Zwei Zahlen: fast 3.000 und rund 1.800. | nach der Quelle gezeichnet |
| `krieg-146` | Zurück über die Oder. Hier gehen nur einzelne Schilder aus, 146, nach Ländern gezählt. | nach der Quelle gezeichnet |
| `krieg-haken` | Die Kamera hält vor einem einzelnen Schild im Dunkeln. | erfundenes Bild |

**Fehlt noch:**

- Die Grenzen des Deutschen Reichs von 1937, Ostpreußen und Schlesien. Gefunden ist eine Karte von NordNordWest bei Wikimedia Commons (CC BY-SA 3.0, Namensnennung nötig, abgeleitete Karten unter derselben Lizenz). Ob wir das wollen, ist offen.
- Welche Orte in Ostpreußen und Schlesien es waren, wissen wir nicht einzeln. Die Lichter dort stehen für die Zahl, nicht für echte Orte. Das muss im Bild stehen.
- Die Liste der 146 Orte. Lietz verweist für die Einzelheiten auf sein Buch „Zum Umgang mit dem nationalsozialistischen Ortsnamen-Erbe in der SBZ/DDR“ (Aufsatz, Anmerkungen 1 und 13). Wir haben es nicht, eine Bibliothek müsste helfen. Für die Lausitz gibt es eine Spur mit 137 Orten bei Wikipedia, sie ist kein Beleg.

## 8. Die Werkstatt der Namen (2:24)

Hier werden Namen gemacht. Jeder Fall hat einen eigenen Trick mit dem Schild.

![Die Vorschläge für Dobristroh laufen durch wie auf einer Abflugtafel.](storyboard/08a-tafel.jpg)

![Der neue Name löst sich ab, und dahinter sitzt der Biber.](storyboard/08b-biber.jpg)

![Der Name aus dem ersten Brief wird länger.](storyboard/08c-stuertz.jpg)

| Sätze | Was man sieht | Beruht |
|---|---|---|
| `werkstatt-auswahl` | Das Schild Dobristroh wird dunkel. Darunter klappern die Vorschläge durch wie auf einer Abflugtafel. | nach der Quelle gezeichnet |
| `werkstatt-unauffaellig` | Auf das neue Schild wird Rost und Moos gemalt. | erfundenes Bild |
| `werkstatt-freienhufen` | Die Tafel bleibt bei Freienhufen stehen. Am Pfosten hängt ein Zettel mit der Zeile aus dem Gedicht. | nach der Quelle gezeichnet |
| `werkstatt-bluno` | Beim Schild Bluno wird ein Buchstabe durchgestrichen, zwei werden dazugemalt: Blunau. | nach der Quelle gezeichnet |
| `werkstatt-luppa` | Zwei Schilder nebeneinander. Wendischluppa geht aus. Dann wird beim anderen „Deutsch“ überpinselt, übrig bleibt Luppa. | nach der Quelle gezeichnet |
| `werkstatt-wiesa` | Ein Schild wechselt zweimal hintereinander: Wiesa, Rabental, Altwiese. | nach der Quelle gezeichnet |
| `werkstatt-gero` | Das Schild Byhleguhre wird abgeschraubt. Ein neues kommt, hinter dem Namen Geroburg zeichnet sich ein Schwert ab. | erfundenes Bild |
| `werkstatt-nowawes` | Häuser um einen dreieckigen Platz. Über das Schild Nowawes wird Babelsberg geklebt. | erfundenes Bild |
| `werkstatt-biber`, `werkstatt-da-ist-er` | Der Aufkleber löst sich an der Ecke. Dahinter schaut der Biber aus Szene 4 hervor und schwimmt davon. | erfundenes Bild |
| `werkstatt-sturtzimil`, `werkstatt-eine-quelle` | Der Name aus dem ersten Brief wächst Buchstabe für Buchstabe: Sturtzimil. Dann stehen beide Namen untereinander, dazwischen ein Fragezeichen. | nach der Quelle gezeichnet |
| `werkstatt-haken` | Alles ist dunkel, nur am Rand leuchtet Thüringen. | aus Daten |

**Ausprobiert:** Auch diese Szene gibt es als bewegten Probeclip, 2:27 Minuten, mit langsamerer Stimme. Gebaut mit [scene8.ts](../../../scratch/data-clips/scene8.ts). Der dreieckige Platz fehlt darin, statt seiner stehen einfache Häuser.

**Fehlt noch:**

- Der dreieckige Platz von Nowawes braucht einen alten Plan als Vorlage. Sonst zeigen wir nur das Schild.

## 9. Die Bremser (2:05)

Einer drückt immer wieder auf den Schalter, und es passiert nichts.

![Thüringen bleibt hell.](storyboard/09a-thueringen.jpg)

![Güntersmark gibt es 39 Tage lang.](storyboard/09b-guentersmark.jpg)

| Sätze | Was man sieht | Beruht |
|---|---|---|
| `bremser-thueringen` | Thüringen leuchtet. Eine Hand drückt den Schalter immer wieder, und nichts geht aus. | aus Daten |
| `bremser-gutachten` | Zwei Schreibtische. Zwischen Schalter und Licht wächst ein Stapel Papier. | erfundenes Bild |
| `bremser-kleid` | Sommers Brief. Daneben hängt ein altes Kleid auf einem Bügel, das Etikett ist ein Ortsschild. | nach der Quelle gezeichnet |
| `bremser-alte-karte` | Ein Kind steht vor einer alten Karte. Die Namen darauf verschwimmen. | erfundenes Bild |
| `bremser-guentersmark` | Güntheritz und Rackwitz gehen aus, Güntersmark geht an. Ein Kalender zählt 39 Tage, dann wird zurückgetauscht. | nach der Quelle gezeichnet |
| `bremser-saultitz` | Ein Schild geht aus. Immer mehr Figuren stellen sich darum, und es geht wieder an. | erfundenes Bild |
| `bremser-keine-helden` | Derselbe Brief noch einmal. Ein Absatz weiter unten wird hell. | nach der Quelle gezeichnet |
| `bremser-osthavelland`, `bremser-schulterzucken` | Das Osthavelland aus Szene 1, noch hell, aber blass. Dahinter klappt jemand eine Akte zu und legt sie auf einen Stapel. | erfundenes Bild |
| `bremser-haken` | Alles wird schwarz. Dann ein Funke. | erfundenes Bild |

## 10. Wer bekommt seinen Namen zurück? (1:56)

Gelb kommt zurück, aber nicht überall. Wo der neue Name bleibt, bleibt das Schild weiß.

![Sachsen und Brandenburg im Vergleich.](storyboard/10a-zurueck.jpg)

![Das größte Schild auf -itz geht aus.](storyboard/10b-karl-marx-stadt.jpg)

| Sätze | Was man sieht | Beruht |
|---|---|---|
| `zurueck-quote` | Zwei Felder aus weißen Schildern. In Sachsen springen 62 von 79 auf Gelb zurück, in Brandenburg 14 von 54. | nach der Quelle gezeichnet |
| `zurueck-warum` | In Dresden fällt ein Stempel auf eine Liste. In Brandenburg geht das Schild Byhleguhre einfach wieder an, ohne Stempel. | erfundenes Bild |
| `zurueck-siegel` | Eine Schublade geht auf, darin liegt ein altes Siegel. Draußen geht ein Schild an. | erfundenes Bild |
| `zurueck-neue` | Menschen mit Koffern und Karren gehen an einem weißen Schild vorbei ins Dorf. | erfundenes Bild |
| `zurueck-fuenfzehn` | Fünfzehn Schilder flackern. Eins wechselt zwischen Wehrkirch und Horka und bleibt bei Horka stehen. | nach der Quelle gezeichnet |
| `zurueck-wem` | Ein leeres Schild steht zwischen Menschen, einem Amt und einer Fahne. | erfundenes Bild |
| `zurueck-adlig` | Vom Schild Adlig Dubrau fällt das Wort „Adlig“ herunter. | nach der Quelle gezeichnet |
| `zurueck-karl-marx` | Das größte Schild auf -itz geht aus. An seiner Stelle geht ein langes weißes an: Karl-Marx-Stadt. | aus Daten |
| `zurueck-muster`, `zurueck-haken` | Der Brief von 1937 und die Rede von 1953 liegen nebeneinander. Dann wird es dunkel, und an der Elbe brennt ein kleines Licht. | nach der Quelle gezeichnet |

## 11. Rüterberg (1:55)

Ein Zaun schließt sich um ein einziges Licht. Am Ende schreibt das Dorf sein Schild selbst.

![Der Zaun um das eine Dorf.](storyboard/11a-zaun.jpg)

![Der Zusatz, den sich das Dorf selbst gibt.](storyboard/11b-dorfrepublik.jpg)

| Sätze | Was man sieht | Beruht |
|---|---|---|
| `rueterberg-name` | Flug zum Dorf an der Elbe. Das Schild wechselt von Wendisch Wehningen zu Rüterberg. | aus Daten |
| `rueterberg-junker` | Ein paar Kilometer weiter wird auf einem Schild „Junker“ überpinselt. | nach der Quelle gezeichnet |
| `rueterberg-zaun` | Ein Zaun schließt sich um das eine Licht. Ein Tor fällt zu, die Uhr zeigt 23:00. | erfundenes Bild |
| `rueterberg-idee`, `rueterberg-republik` | Ein Versammlungsraum als Schattenriss. Ein Blatt geht von Hand zu Hand, dann gehen neunzig Hände hoch. Das Schild bekommt eine zweite Zeile. | erfundenes Bild |
| `rueterberg-mauer`, `rueterberg-noch-zu` | Weit hinter dem Dorf öffnet sich die Grenze als helle Linie, Autos rollen nach Westen. Das kleine Tor bleibt zu. | erfundenes Bild |
| `rueterberg-titel` | Das Schild mit dem Zusatz „Dorfrepublik 1967–1989“ wird festgeschraubt. | nach der Quelle gezeichnet |
| `rueterberg-chemnitz` | Stimmzettel fallen in eine Urne. Karl-Marx-Stadt geht aus, und das größte Schild auf -itz geht wieder an. | nach der Quelle gezeichnet |

**Fehlt noch:**

- Ein Foto des echten Schilds als Vorlage. Unseres ist gezeichnet.
- Der Verlauf des Zauns. Bis dahin ist er ein Zeichen, und das steht im Bild.

## 12. Dein Ort (1:34)

Alles kommt noch einmal zurück: die Liste, die zwei Buchstaben, Bula. Dann geht es hinunter zu dir.

![81 Schilder sind wieder gelb, 65 sind weiß geblieben.](storyboard/12a-65-bleiben.jpg)

![Die Namen aus dem Brief, auf der Karte von heute.](storyboard/12b-drei-namen.jpg)

![Der letzte Satz ist ein Schild.](storyboard/12c-ende.jpg)

| Sätze | Was man sieht | Beruht |
|---|---|---|
| `dein-ort-65` | Alle 146 Schilder in einem Feld. 81 werden gelb, 65 bleiben weiß. | nach der Quelle gezeichnet |
| `dein-ort-kein-antrag`, `dein-ort-stand` | Ein leeres Ablagefach auf einem Schreibtisch. Darüber steht 2004, die Jahre danach bleiben leer. | erfundenes Bild |
| `dein-ort-zuhause`, `dein-ort-strasse` | Abend in Freienhufen, ein Schulbus hält am weißen Schild. Dann geht darunter ein kleines Straßenschild an: Dobristroher Straße. | erfundenes Bild |
| `dein-ort-liste` | Die Liste aus Szene 1 legt sich über die Karte von heute. Bötzow, Kartzow und Buchow-Karpzow leuchten an ihrem Platz auf. | aus Daten |
| `dein-ort-antwort` | Der Brief verblasst. Nur „ow“ leuchtet, dann kommen die Nachbarn dazu, bis alles wieder hell ist. | aus Daten |
| `dein-ort-offen` | Bula steht noch einmal hinter seinem Schild und verblasst. Das Schild bleibt. | erfundenes Bild |
| `dein-ort-du`, `dein-ort-schluss` | Flug hinunter, alle Schichten in ihren Farben, bis jedes Schild lesbar ist. Bewegung 6. Der letzte Satz steht als Schild da. | aus Daten |

## Was gebaut werden müsste

- **Schon ausprobiert:** Karte mit Licht, Kante, Ausreißer, Flug bis zum lesbaren Schild (Bewegungen 1, 2, 3, 5 und 6).
- **Neu, kommt oft vor:** Ein Schild, das sich dreht, ausgeht, überklebt oder übermalt wird. Papier mit Schrift: Brief, Plakat, Zeitung, Karte. Einfache Figuren. Diese drei Dinge tragen das meiste Gezeichnete.
- **Neu, je einmal:** Waage, Abflugtafel, Kalender, Biber, Zaun, Stimmzettel. Wenn etwas wegfallen soll, dann hier.
