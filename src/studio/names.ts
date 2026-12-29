/**
 * What the owner reads in the editor instead of ids: what a thing is and whose, in German ("Fußvolk der Volker").
 * The id stays beside it, because the agent and the files use it.
 */
import type { Deed } from "../scene/deeds.ts";
import type { Men } from "../scene/counts.ts";
import type { LeaderKey, Order } from "../scene/host.ts";
import type { Bends } from "../scene/lead.ts";
import type { Group } from "../scene/model.ts";

/** One of it, and several. */
const WHAT: Record<string, [string, string]> = {
  "counter.foot": ["Fußvolk", "Fußvolk"],
  "counter.horse": ["Reiter", "Reiter"],
  "counter.column": ["Marschkolonne", "Marschkolonnen"],
  "counter.hero": ["Porträt", "Porträts"],
  boat: ["Boot", "Boote"],
  ship: ["Schiff", "Schiffe"],
  raft: ["Floß", "Flöße"],
  elephant: ["Elefant", "Elefanten"],
  horse: ["schwimmendes Pferd", "schwimmende Pferde"],
  camp: ["Lager", "Lager"],
  fire: ["Feuer", "Feuer"],
  blaze: ["Brand", "Brände"],
};
export const SIDES: Record<string, string> = { carthage: "Karthager", rome: "Römer", gauls: "Gallier", neutral: "ohne Seite" };
/** Whose it is, where the scene names somebody (`for`, an id of content/entities). */
const WHOSE: Record<string, string> = {
  hannibal: "Hannibals",
  hanno: "Hannos",
  "publius-scipio": "Scipios",
  "gnaeus-scipio": "Gnaeus Scipios",
  volcae: "der Volker",
  boii: "der Boier",
  allobroges: "der Allobroger",
  "numidian-horse": "der Numider",
  numidians: "der Numider",
  "numidian-cavalry": "der Numider",
  "carthaginian-army": "Hannibals",
  "carthaginian-cavalry": "der Karthager",
  "roman-cavalry": "der Römer",
};
const PEOPLE: Record<string, string> = { hannibal: "Hannibal", hanno: "Hanno", "publius-scipio": "Publius Scipio", "gnaeus-scipio": "Gnaeus Scipio" };
/** An id as words, for who has no name here. */
const words = (id: string) => id.replaceAll("-", " ").replace(/^./, (c) => c.toUpperCase());

export function groupName(g: Pick<Group, "element" | "side" | "for" | "count">): string {
  if (g.element === "counter.hero") return PEOPLE[g.for ?? ""] ?? words(g.for ?? "Porträt");
  const [one, many] = WHAT[g.element ?? ""] ?? [g.element ?? "Gruppe", g.element ?? "Gruppe"];
  // A unit stands for a body of men, so its number of marks says nothing; boats and animals can be counted.
  const what = g.count === 1 || one === many ? one : g.element?.startsWith("counter.") ? many : `${g.count} ${many}`;
  const whose = WHOSE[g.for ?? ""] ?? (g.side && g.side !== "neutral" && SIDES[g.side] ? `der ${SIDES[g.side]}` : "");
  return whose ? `${what} ${whose}` : what;
}

export const DEED: Record<Deed["do"], string> = { stand: "halten", land: "landen", march: "marschieren", attack: "angreifen", fight: "kämpfen", push: "vorstoßen", give: "weichen", flee: "fliehen" };

/** How several units take the bends of their way (src/scene/lead.ts). */
export const BEND: Record<Bends, string> = { wheel: "als Reihe schwenken", file: "hintereinander", front: "Front behalten", each: "jede für sich" };
/** How an army goes and camps on the campaign map, and how large its commander stands there (src/scene/host.ts). */
export const ORDER: Record<Order, string> = { loose: "lose Scharen", closed: "geschlossen" };
export const SHOW: Record<LeaderKey["show"], string> = { large: "groß", small: "klein", hidden: "nicht zu sehen" };
/** An army's number in words. */
export function countOf(k: Men): string {
  const n = (v: number | undefined, what: string) => (v ? [`${v.toLocaleString("de-DE")} ${what}`] : []);
  const parts = [...n(k.foot, "zu Fuß"), ...n(k.horse, "Reiter"), ...(k.elephants ? ["Elefanten"] : [])];
  return parts.join(", ") || (k.few ? "wenige" : "unbekannt");
}
/** The kinds of troops a unit of a fight can be drawn as. */
export const PIECE: Record<string, string> = { "block.foot": "Fußvolk", "block.light": "Leichtes Fußvolk", "block.slingers": "Schleuderer", "block.horse": "Reiter", "block.numidians": "Numidische Reiter", "block.elephants": "Elefanten", "block.legion": "Legionäre", "block.gauls": "Gallisches Fußvolk" };

const SHOWN: Record<string, string> = { hidden: "verborgen", visible: "sichtbar", named: "mit Namen", lit: "hervorgehoben", large: "groß" };
export const cityName = (id: string, how: string) => `${id === "*" ? "alle" : words(id)} ${SHOWN[how] ?? how}`;
export const MOODS: Record<string, string> = { danger: "Gefahr", relief: "Aufatmen", night: "Nacht" };
export const LIGHT: Record<string, string> = { day: "Tag", evening: "Abend", golden: "goldene Stunde", night: "Nacht" };
/** How troops are drawn close up. */
export const TROOP_LOOKS: Record<string, string> = { blocks: "Blöcke", mass: "lebende Masse", men: "echte Männer" };
/** The signs of the campaign map (src/scene/signs.ts). */
export const SIGN: Record<string, string> = { region: "Land", word: "Wort", intro: "Vorstellung", number: "Zahl", source: "Quelle", speech: "Sprechblase", thought: "Gedanke", question: "Frage", letter: "Brief", plan: "Geplanter Weg" };
/** What a group is told to do (src/scene/intents.ts). */
export const TOLD: Record<string, string> = { march: "Marsch", cross: "Übersetzen", attack: "Angriff", retreat: "Rückzug", hold: "Halt", camp: "Lagern" };
export const placeName = words;
/** A number of kilometres as it is written in German. */
export const km = (v: unknown) => `${String(v).replace(".", ",")} km`;

/** The things of a scene the owner keeps or refuses one by one (takes.ts), where they are no single thing of the list. */
const PARTS: Record<string, string> = { camera: "Kamera", texts: "Schrift", signs: "Zeichen auf der Karte", falls: "Gefallene", near: "Nahe Karten", snow: "Schnee", route: "Weg", arrows: "Pfeile", flashes: "Blitze", smoke: "Rauch", fights: "Kämpfe", battles: "Gefechte", volleys: "Salven", highlights: "Hervorhebungen", moods: "Stimmungen", time: "Licht", realms: "Reiche", cities: "Städte", troops: "Aussehen der Truppen", grows: "Wachsende Gebiete", spotlights: "Scheinwerfer", sounds: "Töne", intents: "Absichten", on_screen: "Wann die Szene zu sehen ist", timing: "Sprechtempo", title: "Titel" };
export function partName(object: string, groups: readonly Group[] = []): string {
  const [kind, id] = object.split("/") as [string, string?];
  if (kind === "places" && id) return `Ort ${placeName(id)}`;
  const g = kind === "groups" ? groups.find((q) => q.id === id) : undefined;
  if (g) return groupName(g);
  return PARTS[kind] ?? object;
}
