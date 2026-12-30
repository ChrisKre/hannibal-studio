/**
 * What the owner reads in the editor is German (#387); the command line, the agent's tools and the files stay English.
 * The checks and refusals are written once, in English, where they are made; the page says them through this table.
 * What the table does not know is shown as it is, and marked as English, so nothing is ever swallowed.
 */
type Say = (m: RegExpExecArray) => string;

/** A time as the checks write it: "3.5–4.9 s" becomes "3,5–4,9 s". */
const comma = (s: string) => s.replace(/(\d)\.(\d)/g, "$1,$2");

const TABLE: [RegExp, Say][] = [
  // Wrappers: what they carry is said through the table again.
  [/^operation (\d+) of (\d+)(?: \([\w-]+\))?: (.+)$/s, (m) => `Schritt ${m[1]} von ${m[2]}: ${german(m[3]!)}`],
  [/^[\w-]+ (\S+): the scene ([\w-]+) would not hold: (.+)$/s, (m) => `${m[1]}: Die Szene ${m[2]} wäre danach nicht mehr gültig. ${german(m[3]!)}`],
  [/^ground not checked: (.+)$/s, (m) => `Untergrund nicht geprüft: ${german(m[1]!)}`],
  [/^the checks could not run: (.+)$/s, (m) => `Die Prüfungen konnten nicht laufen: ${german(m[1]!)}`],
  // The checks.
  [/^group ([\w-]+) moves too fast to follow, (.+?) s \((.+?)\): up to (\d+) units a second on screen, at most (\d+)\./, (m) => `Gruppe ${m[1]} bewegt sich zu schnell für das Auge, ${comma(m[2]!)} s (${m[3]}): bis zu ${m[4]} Einheiten je Sekunde im Bild, erlaubt sind ${m[5]}. Gib der Bewegung mehr Zeit, oder blende die Gruppe aus und am Ziel wieder ein.`],
  [/^group ([\w-]+): a (\S+) floats, but stands on land at (.+); first at (.+)$/s, (m) => `Gruppe ${m[1]}: ${m[2]} schwimmt, steht aber an Land: ${spans(m[3]!)}; zuerst bei ${m[4]}`],
  [/^group ([\w-]+): a (\S+) stands on land, but is in the water \(.+?\) at (.+); first at (.+)$/s, (m) => `Gruppe ${m[1]}: ${m[2]} gehört an Land, steht aber im Wasser: ${spans(m[3]!)}; zuerst bei ${m[4]}. Wenn sie übersetzt, braucht sie „afloat“ mit einem Warum.`],
  [/^group ([\w-]+): (\d+) of (\d+) men are suddenly somewhere else at (.+), up to ([\d.]+) times their height$/s, (m) => `Gruppe ${m[1]}: ${m[2]} von ${m[3]} Männern springen: ${spans(m[4]!)}; bis zu ${comma(m[5]!)}-mal so weit, wie sie groß sind.`],
  [/^group ([\w-]+): (\d+) of (\d+) men go on the water at (.+); first at ([-\d., ]+)$/s, (m) => `Gruppe ${m[1]}: ${m[2]} von ${m[3]} Männern gehen auf dem Wasser: ${spans(m[4]!)}; zuerst bei ${m[5]}.`],
  [/^group ([\w-]+): (\d+) of (\d+) men stand in one another at (.+); first at ([-\d., ]+)$/s, (m) => `Gruppe ${m[1]}: ${m[2]} von ${m[3]} Männern stehen ineinander: ${spans(m[4]!)}; zuerst bei ${m[5]}.`],
  [/^group ([\w-]+): (\d+) of (\d+) men whirl about at (.+), up to (\d+) degrees a second$/s, (m) => `Gruppe ${m[1]}: ${m[2]} von ${m[3]} Männern wirbeln herum: ${spans(m[4]!)}; bis zu ${m[5]} Grad je Sekunde.`],
  [/^group ([\w-]+): the feet do not fit the ground at (.+): they step ([\d.]+) times the way the men go$/s, (m) => `Gruppe ${m[1]}: Die Füße passen nicht zum Boden: ${spans(m[2]!)}; sie schreiten ${comma(m[3]!)}-mal so weit, wie die Männer gehen.`],
  [/^group ([\w-]+): up to (\d+) of (\d+) stand in the water at (.+); first at ([-\d., ]+)\. Say.+$/s, (m) => `Gruppe ${m[1]}: Bis zu ${m[2]} von ${m[3]} stehen im Wasser: ${spans(m[4]!)}; zuerst bei ${m[5]}. Wer übersetzt, braucht ein Boot im Bild, oder „afloat“ mit einem Warum.`],
  [/^group ([\w-]+): up to (\d+) of (\d+) stand in a river or on its other bank at (.+); first at ([-\d., ]+)\. Move.+$/s, (m) => `Gruppe ${m[1]}: Bis zu ${m[2]} von ${m[3]} stehen im Fluss oder auf dem anderen Ufer: ${spans(m[4]!)}; zuerst bei ${m[5]}. Schieb ihren Ort weiter vom Fluss weg. Setzt das Heer gerade über, braucht die Gruppe „stands“ mit Grund.`],
  // Banks of a river (src/scene/banks.ts).
  [/^group ([\w-]+): up to (\d+) of (\d+) stand on the wrong bank of the river (.+?) at (.+); first at ([-\d., ]+)\. By .+ the (left|right) bank$/s, (m) => `Gruppe ${m[1]}: Bis zu ${m[2]} von ${m[3]} stehen auf dem falschen Ufer des Flusses ${m[4]}: ${spans(m[5]!)}; zuerst bei ${m[6]}. Nach den Angaben der Szene gehört sie auf das ${m[7] === "left" ? "linke" : "rechte"} Ufer (flussabwärts gesehen).`],
  [/^group ([\w-]+): it stands near the river (.+?) at (.+), and the scene does not say/s, (m) => `Gruppe ${m[1]}: Sie steht nahe dem Fluss ${m[2]}: ${spans(m[3]!)}. Die Szene sagt nicht, auf welches Ufer sie gehört.`],
  [/^group ([\w-]+): it changes to the other bank of the river (.+?) at ([\d.]+) s \(([\w-]+)\) before/, (m) => `Gruppe ${m[1]}: Sie wechselt bei ${comma(m[3]!)} s (${m[4]}) vor den Augen der Zuschauer das Ufer des Flusses ${m[2]}, ohne überzusetzen.`],
  [/^river at (\[[-\d, ]+\]): (.+?) stand near it at (.+), and the scene does not name it/s, (m) => `Fluss bei ${m[1]}: In seiner Nähe stehen ${m[2]}: ${spans(m[3]!)}. Die Szene nennt diesen Fluss nicht.`],
  [/^group ([\w-]+): up to (\d+) of (\d+) camp in high mountains at (.+); first at ([-\d., ]+)\. Say.+$/s, (m) => `Gruppe ${m[1]}: Bis zu ${m[2]} von ${m[3]} lagern im Hochgebirge: ${spans(m[4]!)}; zuerst bei ${m[5]}. Will die Geschichte das so, braucht die Gruppe „stands“ mit einem Warum.`],
  [/^group ([\w-]+): up to (\d+) of (\d+) stand on the city ([\w-]+) at (.+); first at ([-\d., ]+)\. Say.+$/s, (m) => `Gruppe ${m[1]}: Bis zu ${m[2]} von ${m[3]} stehen auf der Stadt ${m[4]}: ${spans(m[5]!)}; zuerst bei ${m[6]}. Sind sie in der Stadt, braucht die Gruppe „stands“ mit einem Warum.`],
  [/^group ([\w-]+): up to (\d+) of (\d+) stand in group ([\w-]+) at (.+); first at ([-\d., ]+)\. Move.+$/s, (m) => `Gruppe ${m[1]}: Bis zu ${m[2]} von ${m[3]} stehen in der Gruppe ${m[4]}: ${spans(m[5]!)}; zuerst bei ${m[6]}. Schieb eine der beiden zur Seite.`],
  [/^group ([\w-]+): no room for the army at ([\d.]+) s within/, (m) => `Gruppe ${m[1]}: Bei ${comma(m[2]!)} s ist im Umkreis eines Lagers kein Platz für das Heer: Wasser, ein Fluss, Gebirge, eine Stadt oder ein anderes Heer ist im Weg. Schieb seinen Ort weiter weg.`],
  [/^scene ([\w-]+) is not drawn, somebody stands where nobody can stand: (.+)$/s, (m) => `Die Szene ${m[1]} wird so nicht gezeichnet, jemand steht, wo niemand stehen kann. ${m[2]!.split(/; (?=group )/).map(german).join(" ")}`],
  [/^places\/([\w-]+): placed by hand; say why/, (m) => `places/${m[1]}: von Hand gesetzt. Sag in einem Satz, warum der Ort dort liegt, oder nenne seine Fakten.`],
  [/^(\w+\/[\w-]+): changed by hand; name its facts/, (m) => `${m[1]}: von Hand geändert. Nenne die Fakten, oder sag in einem Satz, was angenommen ist oder warum.`],
  [/^a film uses "(.+?)", which the owner has not released$/, (m) => `Ein Film benutzt „${m[1]}“, das du noch nicht freigegeben hast.`],
  [/^intent ([\w-]+): (\d+) km in (\S+) days is (\d+) km a day; no army marches (\d+) km a day$/, (m) => `Absicht ${m[1]}: ${m[2]} km in ${m[3]} Tagen sind ${m[4]} km am Tag; kein Heer marschiert ${m[5]} km am Tag.`],
  [/^the elements' default sound "(.+?)" is (wanted, not taken yet|not in the catalogue): a placeholder plays there$/, (m) => `Der übliche Klang „${m[1]}“ ${m[2]!.startsWith("wanted") ? "fehlt noch" : "steht nicht im Katalog"}; dort läuft ein Platzhalter.`],
  // Signs on the campaign map.
  [/^sign ([\w-]+): begins in the same sentence as ([\w-]+) /, (m) => `Zeichen ${m[1]}: Es beginnt im selben Satz wie ${m[2]}. Ein Zeichen je Satz.`],
  [/^sign ([\w-]+): stays ([\d.]+) s after its sentence/, (m) => `Zeichen ${m[1]}: Es bleibt ${comma(m[2]!)} s nach seinem Satz stehen. Es soll mit dem Satz gehen.`],
  [/^sign ([\w-]+): more than (\d+) signs at once$/, (m) => `Zeichen ${m[1]}: Mehr als ${m[2]} Zeichen auf einmal.`],
  [/^sign ([\w-]+): quotation marks are for words a source gives/, (m) => `Zeichen ${m[1]}: Anführungszeichen stehen nur für Worte, die eine Quelle wörtlich angibt. Ist das so?`],
  [/^sign ([\w-]+): "to" comes before "from"$/, (m) => `Zeichen ${m[1]}: Das Ende läge vor dem Anfang.`],
  [/^sign ([\w-]+): has no "words"$/, (m) => `Zeichen ${m[1]}: Es hat keine Worte.`],
  // Battles.
  [/^battle ([\w-]+) is seen from too near: the picture is ([\d.]+) km wide at ([\d.]+) s, at least ([\d.]+) km/, (m) => `Gefecht ${m[1]}: Bei ${comma(m[3]!)} s ist das Bild nur ${comma(m[2]!)} km breit, mindestens ${comma(m[4]!)} km sollen es sein. Näher geht nur mit echten Männern und deinem Ja: Stell das Bild dort ein und drück „◆ Kamera hier“.`],
  [/^(.+): only the owner allows a shot nearer than usual/, (m) => `${m[1]}: Näher heran als üblich darf eine Einstellung nur mit deinem Ja.`],
  [/^battle ([\w-]+): (\S+) and (\S+) stand in one another: move one of them aside$/, (m) => `Gefecht ${m[1]}: ${m[2]} und ${m[3]} stehen ineinander. Schieb eine der beiden zur Seite.`],
  [/^battle ([\w-]+): (.+?) should touch (.+?) at ([\d.]+) s, but (?:never reach them|do so at ([\d.]+) s): let them stand (nearer|further off)/, (m) => `Gefecht ${m[1]}: ${m[2]} gegen ${m[3]}: Laut Szene berühren sie sich bei ${comma(m[4]!)} s, im Bild ${m[5] ? `bei ${comma(m[5])} s` : "nie"}. Stell sie ${m[6] === "nearer" ? "näher heran, oder lass sie später aufeinandertreffen" : "weiter weg, oder lass sie früher aufeinandertreffen"}.`],
  [/^battle ([\w-]+): (\S+) should lose (\d+) blocks, but the fight is over before anyone can fall$/, (m) => `Gefecht ${m[1]}: ${m[2]} soll ${m[3]} Blöcke verlieren, aber der Kampf ist vorbei, bevor jemand fallen kann.`],
  [/^battles\/(\d+): (.+) at "(.+?)" \((?:ends|steps)\) set by hand; say in one line why/, (m) => `Gefecht ${Number(m[1]) + 1}: ${m[2]} bei „${m[3]}“ von Hand gesetzt. Sag in einem Satz, warum sie weichen oder fliehen.`],
  [/^battle ([\w-]+): (.+) break at "(.+?)", before the meeting at "(.+?)"$/, (m) => `Gefecht ${m[1]}: ${m[2]} gingen bei „${m[3]}“, bevor sie bei „${m[4]}“ überhaupt kämpfen.`],
  [/^battle ([\w-]+): the (?:end|meeting) at "(.+?)" is not within the battle$/, (m) => `Gefecht ${m[1]}: „${m[2]}“ liegt außerhalb des Gefechts.`],
  [/^battle ([\w-]+): \S+ at "(.+?)" comes after the battle's end$/, (m) => `Gefecht ${m[1]}: „${m[2]}“ liegt nach dem Ende des Gefechts.`],
  [/^battle ([\w-]+): \S+ at "(.+?)" comes before the step above it$/, (m) => `Gefecht ${m[1]}: „${m[2]}“ liegt vor dem Anfang des Gefechts.`],
  [/^battle ([\w-]+): \S+ at "(.+?)": "until" comes before "at"$/, (m) => `Gefecht ${m[1]}: Bei „${m[2]}“ läge das Ende vor dem Anfang.`],
  [/^battle ([\w-]+): \S+ at "(.+?)": no unit "(.+?)" yet$/, (m) => `Gefecht ${m[1]}: Die Einheit „${m[3]}“ gibt es bei „${m[2]}“ noch nicht.`],
  [/^battle ([\w-]+): "until" comes before "from"$/, (m) => `Gefecht ${m[1]}: Das Ende läge vor dem Anfang.`],
  [/^battle ([\w-]+): unit (\S+) says where it stands \(at\), or it lands, one of them$/, (m) => `Gefecht ${m[1]}: Ohne diese Landung stünde ${m[2]} nirgends.`],
  // Why a scene is not drawn in blocks.
  [/^blocks draw no (.+) yet \(#435\)$/, (m) => `Blöcke zeichnen noch nicht: ${m[1]} (#435).`],
  [/^a group names no element of the catalogue$/, () => "Eine Gruppe nennt kein Element des Katalogs; der Agent muss es eintragen."],
  [/^three\.js is not installed, and the studio draws with it\. Run: npm ci$/, () => "three.js fehlt, damit werden die Blöcke gezeichnet. Im Terminal: npm ci"],
  // Why a scene cannot open.
  [/^stage ([\w-]+) is not built(?: here)?(?: \(|\. Run: )(npm run map -- build [\w-]+).*$/s, (m) => `Die Bühne ${m[1]} ist auf diesem Rechner noch nicht gebaut. Im Terminal: ${m[2]}`],
  [/^route ([\w-]+) is not built\. Run: (.+)$/, (m) => `Der Weg ${m[1]} ist auf diesem Rechner noch nicht gebaut. Im Terminal: ${m[2]}`],
  [/^no scene (?:content\/scenes\/([\w-]+)\.json|"([\w-]*)")$/, (m) => `Die Szene ${m[1] ?? m[2]} gibt es nicht.`],
  [/^no script content\/scripts\/([\w-]+)\.json$/, (m) => `Das Skript ${m[1]} gibt es nicht.`],
  // What the scene file refuses, where the editor's own controls can lead to it.
  [/^group ([\w-]+) at "(.+?)": (\d+) points for (\d+) marks$/, (m) => `Gruppe ${m[1]} bei „${m[2]}“: ${m[3]} Punkte für ${m[4]} Zeichen.`],
  [/^group ([\w-]+): "(.+?)" cannot be on side "(.+?)"/, (m) => `Gruppe ${m[1]}: „${m[2]}“ gibt es nicht für die Seite „${m[3]}“.`],
  [/^group ([\w-]+): no portrait of "(.+?)"/, (m) => `Gruppe ${m[1]}: Für „${m[2]}“ gibt es noch kein Porträt.`],
  [/^group ([\w-]+): "for" must name the person/, (m) => `Gruppe ${m[1]}: Ein Porträt braucht den Namen der Person; der Agent muss ihn eintragen.`],
  [/^group ([\w-]+): (\S+) is on side "(.+?)", not "(.+?)"$/, (m) => `Gruppe ${m[1]}: ${m[2]} gehört zur Seite „${m[3]}“, nicht „${m[4]}“.`],
  [/^group ([\w-]+): a person is one mark/, (m) => `Gruppe ${m[1]}: Eine Person steht nur einmal da.`],
  [/^group ([\w-]+): (\S+) already has a portrait/, (m) => `Gruppe ${m[1]}: Von ${m[2]} gibt es in dieser Szene schon ein Porträt.`],
  [/^group ([\w-]+): "(.+?)" is not drawn as a group$/, (m) => `Gruppe ${m[1]}: „${m[2]}“ wird nicht als Gruppe gezeichnet.`],
  [/^intent ([\w-]+) begins before ([\w-]+) of the same group ends$/, (m) => `Die Absicht ${m[1]} beginnt, bevor ${m[2]} derselben Gruppe endet.`],
  [/^(.+?): "(.+?)" comes before the change above it$/, (m) => `${m[1]}: „${m[2]}“ läge vor der Änderung davor. Die Reihenfolge muss bleiben.`],
  [/^(.+?): "(to|until)" comes before (?:"(\w+)"|it)$/, (m) => `${m[1]}: Das Ende läge vor dem Anfang.`],
  [/^(.+): the fight ends \(to\) before it begins \(contact\)$/, (m) => `${m[1]}: Der Kampf endete, bevor er beginnt.`],
  [/^the time "(.+?)" names no beat of the script$/, (m) => `Die Zeit „${m[1]}“ nennt keinen Beat des Skripts.`],
  [/^cannot read the time "(.*?)"$/, (m) => `Die Zeit „${m[1]}“ ist nicht lesbar.`],
  // The operations.
  [/^[\w-]+ (\S+): (\S+) is locked by the owner$/, (m) => `${m[1]}: ${m[2]} ist gesperrt.`],
  [/^(?:[\w-]+: )?"(.+?)": no "(.+?)" in .+$/, (m) => `„${m[1]}“ gibt es in der Szene nicht (mehr).`],
  [/^move (\S+): not a thing that stands somewhere$/, (m) => `${m[1]} steht an keinem Ort und lässt sich nicht verschieben.`],
  [/^move (\S+): this is not a thing that stands somewhere$/, (m) => `${m[1]} steht an keinem Ort und lässt sich nicht verschieben.`],
  [/^move (\S+): a caption on the picture moves to a spot 0,0 to 1,1$/, (m) => `${m[1]}: Die Schrift muss im Bild bleiben.`],
  [/^retime (\S+): not a thing with times$/, (m) => `${m[1]} hat keine Zeiten.`],
  [/^remove (\S+): a scene file cannot do without it$/, (m) => `${m[1]}: Darauf kann eine Szene nicht verzichten.`],
  [/^replace (\S+): only a group is drawn as an element/, (m) => `${m[1]}: Nur eine Gruppe lässt sich durch ein anderes Element ersetzen.`],
  [/^replace: (\S+) is not a group of ([\w-]+)$/, (m) => `${m[1]} ist keine Gruppe der Szene ${m[2]}.`],
  // The session.
  [/^changed outside the session since it last wrote them: (.+?)\. Discard/, (m) => `Von außen geändert, seit die Sitzung sie schrieb: ${m[1]}. Verwirf die Sitzung, oder gib sie ab und beginne neu.`],
  [/^changed outside the session: (.+?)\. (?:Discard with|Look at them)/, (m) => `Außerhalb der Sitzung geändert: ${m[1]}.`],
  [/^the checks find errors in (.+); fix them, undo, or discard$/, (m) => `Die Prüfungen finden Fehler in ${m[1]}. Behebe sie, nimm die Änderung zurück oder verwirf die Sitzung.`],
  [/^the last step is the (agent|owner)'s, not yours/, (m) => `Der letzte Schritt ist ${m[1] === "agent" ? "vom Agenten" : "von dir"}.`],
  [/^the scene changed since you saw it$/, () => "Die Szene wurde inzwischen geändert."],
  [/^no session to keep$/, () => "Es gibt keine offene Sitzung."],
  [/^nothing changed in this session; it is closed$/, () => "In dieser Sitzung hat sich nichts geändert; sie ist geschlossen."],
];

/** "3.5–4.9 s (mark 2, drueben), and 3 more" as the ground check lists it. */
const spans = (s: string) => comma(s).replaceAll("(mark ", "(Zeichen ").replace(/, and (\d+) more/, " und $1 weitere");

/** The German of a check or a refusal, or null when the table does not know it. */
export function known(text: string): string | null {
  for (const [r, say] of TABLE) {
    const m = r.exec(text);
    if (m) return say(m);
  }
  return null;
}

export function german(text: string): string {
  return known(text) ?? `Meldung des Studios (englisch): ${text}`;
}
