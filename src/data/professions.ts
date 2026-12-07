import type { ProfessionDef } from '../engine/types';

/**
 * Runde 3, Phase 3: Berufsbaum Epoche 1–10 nach SPIELDESIGN.md 9.5 (PK „Berufslinien“ mit Priesterzweig,
 * Parapsychologe und Datenanalyst aus dem Professor). Je Zeile: Kennung, Name, weibliche Form ('' = Name + „in“),
 * Symbol, Vorberufe. Beförderung immer ab Level 4 im Vorberuf; mehrere Vorberufe = Wege treffen sich.
 * Meisterberufe (Epoche 10) tragen die Startlinie, aus der sie kommen dürfen (nur Wurzel-Bewohner, Phase 13).
 */
type Row = [id: string, name: string, female: string, icon: string, from: string[], desc?: string];

const tree: Record<number, Row[]> = {
  1: [
    ['woodcutter', 'Holzfäller', '', 'axe', [], 'Fällen im Wald, Steinwerkzeuge am Werkplatz'],
    ['hunter', 'Jäger', '', 'bow', [], 'Fleisch, Fell und Knochen; ab der Jungsteinzeit auch Fischen'],
    ['gatherer', 'Sammler', '', 'food', [], 'Beeren und Fasern, Lesesteine, Schilf, Lagerfeuer'],
  ],
  2: [
    ['forester', 'Förster', '', 'sapling', ['woodcutter'], 'Bäume pflanzen, Holz spalten und sägen'],
    ['charcoaler', 'Köhler', '', 'coal', ['woodcutter'], 'Meiler für Holzkohle'],
    ['stonemason', 'Steinmetz', '', 'wall', ['woodcutter'], 'Fels brechen, Quader und Spitzen schlagen'],
    ['tanner', 'Gerber', '', 'hide', ['hunter'], 'Häute zu Leder, Leder zu Rüstung'],
    ['herder', 'Viehhalter', '', 'sheep', ['hunter'], 'Tiere im Pferch'],
    ['shaman', 'Schamane', 'Schamanin', 'moon', ['hunter'], 'Ahnenfeuer und Geister'],
    ['farmer', 'Bauer', 'Bäuerin', 'wheat', ['gatherer'], 'Felder bestellen, Seile drehen'],
    ['healer', 'Heiler', '', 'heart', ['gatherer'], 'Wunden versorgen'],
    ['storyteller', 'Erzähler', '', 'campfire', ['gatherer'], 'Geschichten am Feuer, Wissen weitergeben'],
  ],
  3: [
    ['woodworker', 'Holzhandwerker', '', 'saw', ['forester'], 'Platten, Pfeilschäfte und Bögen'],
    ['smelter', 'Schmelzer', '', 'fire', ['charcoaler'], 'Öfen für Bronze und Guss'],
    ['potter', 'Töpfer', '', 'campfire', ['charcoaler'], 'Gefäße und Ziegel brennen'],
    ['miner', 'Bergmann', 'Bergfrau', 'ore', ['stonemason'], 'Erz, Gold und Kohle aus dem Berg'],
    ['saddler', 'Sattler', '', 'hide', ['tanner'], 'Sättel und Zaumzeug'],
    ['oxherd', 'Ochsenhirte', 'Ochsenhirtin', 'sheep', ['herder'], 'Rinder, Schafe und Hühner auf der Weide'],
    ['seer', 'Wahrsager', '', 'moon', ['shaman'], 'Zeichen deuten'],
    ['plowman', 'Ackermann', 'Ackerfrau', 'wheat', ['farmer'], 'Pflügen mit dem Ochsen'],
    ['weaver', 'Weber', '', 'cloth', ['farmer'], 'Wolle und Flachs zu Stoff'],
    ['saltboiler', 'Salzsieder', '', 'fire', ['farmer'], 'Salz sieden, Fleisch pökeln'],
    ['herbalist', 'Kräuterkundiger', 'Kräuterkundige', 'berry', ['healer'], 'Heilkräuter kennen'],
    ['scribe', 'Schreiber', '', 'scroll', ['storyteller'], 'Schrift und Tafeln'],
  ],
  4: [
    ['wheelwright', 'Wagner', '', 'gear', ['woodworker'], 'Räder und Wagen'],
    ['millwright', 'Mühlenbauer', '', 'gear', ['woodworker'], 'Mühlen und Wasserräder'],
    ['ironworker', 'Eisenhüttenmann', 'Eisenhüttenfrau', 'iron', ['smelter'], 'Rennofen und Eisen'],
    ['smith', 'Schmied', '', 'anvil', ['smelter'], 'Werkzeuge, Klingen und Münzen'],
    ['builder', 'Baumeister', '', 'hammer', ['potter'], 'Bauen und Bildhauen'],
    ['foreman', 'Steiger', '', 'ore', ['miner'], 'Führt die Grube'],
    ['carter', 'Fuhrmann', 'Fuhrfrau', 'horse', ['saddler'], 'Lasten fahren'],
    ['breeder', 'Viehzüchter', '', 'sheep', ['oxherd'], 'Zucht von Rind und Schaf'],
    ['priest', 'Orakelpriester', 'Orakelpriesterin', 'temple', ['seer'], 'Schrein, Glaube und Kultur'],
    ['miller', 'Müller', '', 'wheat', ['plowman'], 'Korn mahlen'],
    ['clothier', 'Tuchmacher', '', 'cloth', ['weaver'], 'Feines Tuch'],
    ['smoker', 'Räucherer', '', 'meat', ['saltboiler'], 'Räuchern und Haltbarmachen'],
    ['barber', 'Bader', '', 'heart', ['herbalist'], 'Badestube und Wundpflege'],
    ['teacher', 'Lehrer', '', 'book', ['scribe'], 'Lehren, Universität, Theater'],
  ],
  5: [
    ['carpenter', 'Zimmermann', 'Zimmerin', 'saw', ['wheelwright', 'millwright'], 'Dachstühle und Fachwerk'],
    ['bowyer', 'Bogner', '', 'bow', ['wheelwright'], 'Langbögen'],
    ['steelsmith', 'Stahlschmied', '', 'anvil', ['ironworker', 'smith'], 'Stahl und Hochofen'],
    ['weaponsmith', 'Waffenschmied', '', 'sword', ['smith'], 'Schwerter und Speere'],
    ['armorsmith', 'Plattner', '', 'shield', ['smith'], 'Plattenrüstung'],
    ['mastermason', 'Steinmetzmeister', 'Steinmetzmeisterin', 'wall', ['builder'], 'Kathedralen und Gewölbe'],
    ['minemaster', 'Bergmeister', 'Bergmeisterin', 'ore', ['foreman'], 'Tiefe Gruben'],
    ['horsebreeder', 'Pferdezüchter', '', 'horse', ['carter', 'breeder'], 'Pferde für Reiter und Wagen'],
    ['shepherd', 'Schafhirte', 'Schafhirtin', 'sheep', ['breeder'], 'Große Herden'],
    ['astrologer', 'Astrologe', 'Astrologin', 'star', ['priest'], 'Sterne deuten'],
    ['baker', 'Bäcker', '', 'wheat', ['miller'], 'Brot backen'],
    ['dyer', 'Färber', '', 'cloth', ['clothier'], 'Farben und Beizen'],
    ['storekeeper', 'Vorratsmeister', 'Vorratsmeisterin', 'warehouse', ['smoker'], 'Vorräte für den Winter'],
    ['apothecary', 'Apotheker', '', 'heart', ['barber'], 'Arzneien mischen'],
    ['monk', 'Mönch', 'Nonne', 'book', ['teacher'], 'Abschreiben und Beten'],
  ],
  6: [
    ['shipwright', 'Schiffbauer', '', 'plank', ['carpenter'], 'Schiffe und Kähne'],
    ['papermaker', 'Papiermacher', '', 'scroll', ['carpenter'], 'Papier aus Lumpen und Holz'],
    ['cannonfounder', 'Kanonengießer', '', 'fire', ['steelsmith'], 'Großguss und Hochofen'],
    ['gunsmith', 'Büchsenmacher', '', 'gear', ['bowyer', 'weaponsmith', 'armorsmith'], 'Musketen'],
    ['glassblower', 'Glasbläser', '', 'fire', ['mastermason'], 'Glas und Linsen'],
    ['coalminer', 'Kohlebergmann', 'Kohlebergfrau', 'coal', ['minemaster'], 'Steinkohle fördern'],
    ['coachman', 'Kutscher', '', 'horse', ['horsebreeder'], 'Kutschen lenken'],
    ['animalbreeder', 'Tierzüchter', '', 'sheep', ['horsebreeder'], 'Zucht aller Tiere'],
    ['saltpeterman', 'Salpetersieder', '', 'fire', ['horsebreeder', 'shepherd'], 'Salpeter aus Stall und Erde'],
    ['occultist', 'Okkultist', '', 'moon', ['astrologer'], 'Geheimes Wissen'],
    ['brewer', 'Brauer', '', 'wheat', ['baker', 'storekeeper'], 'Bier brauen'],
    ['powdermaker', 'Pulvermacher', '', 'fire', ['dyer'], 'Schießpulver mischen'],
    ['doctor', 'Arzt', 'Ärztin', 'heart', ['apothecary'], 'Kranke heilen'],
    ['printer', 'Drucker', '', 'book', ['monk'], 'Bücher drucken'],
    ['preacher', 'Prediger', '', 'temple', ['monk'], 'Predigen'],
  ],
  7: [
    ['sawyer', 'Sägewerker', '', 'saw', ['shipwright', 'papermaker'], 'Dampfsägen'],
    ['stoker', 'Heizer', '', 'fire', ['shipwright', 'coalminer'], 'Kessel heizen'],
    ['machinist', 'Maschinenbauer', '', 'gear', ['cannonfounder'], 'Maschinen bauen'],
    ['foundryman', 'Hüttenmann', 'Hüttenfrau', 'iron', ['cannonfounder'], 'Hochofen-Abstich'],
    ['armsmaker', 'Waffenfabrikant', '', 'sword', ['gunsmith'], 'Waffen in Serie'],
    ['engineer', 'Ingenieur', '', 'gear', ['glassblower'], 'Dampf, Fabriken, Kraftwerke'],
    ['mineengineer', 'Bergbauingenieur', '', 'ore', ['coalminer'], 'Bergbau mit Maschinen'],
    ['enginedriver', 'Lokführer', '', 'gear', ['coachman'], 'Lokomotiven fahren'],
    ['rancher', 'Viehwirt', '', 'sheep', ['animalbreeder'], 'Großställe'],
    ['chemworker', 'Chemiearbeiter', '', 'fire', ['saltpeterman', 'powdermaker'], 'Chemie in der Fabrik'],
    ['spiritist', 'Spiritist', '', 'moon', ['occultist'], 'Séancen'],
    ['canner', 'Konservenmeister', 'Konservenmeisterin', 'warehouse', ['brewer'], 'Konserven'],
    ['surgeon', 'Chirurg', '', 'heart', ['doctor'], 'Operieren'],
    ['scientist', 'Wissenschaftler', '', 'knowledge', ['printer'], 'Forschen'],
    ['pastor', 'Pfarrer', '', 'temple', ['preacher'], 'Die Gemeinde führen'],
  ],
  8: [
    ['woodchemist', 'Holzchemiker', '', 'log', ['sawyer'], 'Holz als Rohstoff der Chemie'],
    ['powerworker', 'Kraftwerker', '', 'bolt', ['stoker'], 'Kraftwerke fahren'],
    ['electrician', 'Elektriker', '', 'bolt', ['machinist', 'engineer'], 'Strom verlegen'],
    ['technician', 'Techniker', '', 'gear', ['machinist', 'foundryman', 'engineer'], 'Anlagen warten'],
    ['weapontech', 'Waffentechniker', '', 'sword', ['armsmaker'], 'Moderne Waffen'],
    ['oilworker', 'Ölarbeiter', '', 'ore', ['mineengineer'], 'Bohrtürme'],
    ['mechanic', 'Mechaniker', '', 'gear', ['enginedriver'], 'Motoren'],
    ['vet', 'Tierarzt', 'Tierärztin', 'heart', ['rancher'], 'Tiere heilen'],
    ['chemist', 'Chemiker', '', 'fire', ['chemworker', 'scientist'], 'Öl, Kunststoff, Silizium'],
    ['psychologist', 'Psychologe', 'Psychologin', 'moon', ['spiritist'], 'Die Seele verstehen'],
    ['agritech', 'Agrartechniker', '', 'wheat', ['canner'], 'Landmaschinen'],
    ['pharmacist', 'Pharmazeut', '', 'heart', ['surgeon'], 'Medikamente'],
    ['professor', 'Professor', '', 'knowledge', ['scientist'], 'Lehrt und forscht'],
    ['counselor', 'Seelsorger', '', 'temple', ['pastor'], 'Trost und Rat'],
  ],
  9: [
    ['bioengineer', 'Bio-Ingenieur', '', 'sapling', ['woodchemist', 'chemist', 'agritech'], 'Leben gestalten'],
    ['fusiontech', 'Fusionstechniker', '', 'bolt', ['powerworker', 'technician'], 'Fusionsreaktoren'],
    ['roboticist', 'Robotiker', '', 'gear', ['electrician', 'technician'], 'Roboter bauen'],
    ['cleanroomtech', 'Reinraumtechniker', '', 'gear', ['technician', 'chemist'], 'Chips fertigen'],
    ['armsengineer', 'Rüstungsingenieur', '', 'shield', ['weapontech'], 'Rüstung der Zukunft'],
    ['rawtech', 'Rohstofftechniker', '', 'ore', ['oilworker'], 'Sand, Erz, Öl'],
    ['dronepilot', 'Drohnenpilot', '', 'feather', ['mechanic'], 'Drohnen steuern'],
    ['geneticist', 'Genetiker', '', 'sapling', ['vet'], 'Gene lesen'],
    ['analyst', 'Datenanalyst', '', 'target', ['professor'], 'Daten deuten'],
    ['parapsychologist', 'Parapsychologe', 'Parapsychologin', 'moon', ['psychologist'], 'Das Unerklärliche'],
    ['physician', 'Mediziner', '', 'heart', ['pharmacist'], 'Heilkunst der Zukunft'],
    ['programmer', 'Programmierer', '', 'gear', ['professor'], 'Programme schreiben'],
    ['airesearcher', 'KI-Forscher', '', 'knowledge', ['professor'], 'Künstliche Intelligenz'],
    ['aiwarden', 'KI-Aufseher', '', 'target', ['professor'], 'Die KI ausrichten'],
    ['theologian', 'Theologe', 'Theologin', 'temple', ['counselor', 'professor'], 'Gott und Welt'],
  ],
  10: [
    ['druid', 'Druide', 'Druidin', 'tree', ['bioengineer'], 'Meister: Ley-Knoten und Natur'],
    ['alchemist', 'Alchemist', '', 'fire', ['bioengineer', 'geneticist'], 'Stoffe verwandeln'],
    ['runemaster', 'Runenmeister', 'Runenmeisterin', 'scroll', ['fusiontech', 'rawtech', 'analyst', 'programmer'], 'Runen schneiden'],
    ['artificer', 'Artefaktschmied', '', 'anvil', ['roboticist', 'cleanroomtech'], 'Artefakte schmieden'],
    ['golemmaster', 'Golemmeister', 'Golemmeisterin', 'stone', ['roboticist'], 'Golems erwecken'],
    ['banesmith', 'Bannschmied', '', 'anvil', ['armsengineer'], 'Kaltes Eisen gegen Magie'],
    ['baneknight', 'Bannritter', 'Bannritterin', 'shield', ['armsengineer'], 'Kämpft gegen Magie'],
    ['beastmaster', 'Bestienbändiger', '', 'horse', ['dronepilot', 'geneticist'], 'Meister: zähmt magische Kreaturen'],
    ['sage', 'Weiser', 'Weise', 'crown', ['analyst', 'airesearcher', 'aiwarden', 'theologian'], 'Rat der Ältesten'],
    ['warlock', 'Hexenmeister', 'Hexenmeisterin', 'skull', ['parapsychologist'], 'Meister: satanische Magie'],
    ['shadowwitch', 'Schattenhexer', 'Schattenhexe', 'skull', ['parapsychologist'], 'Schattenzauber'],
    ['clairvoyant', 'Hellseher', '', 'moon', ['parapsychologist'], 'Sieht, was kommt'],
    ['lightmage', 'Lichtmagier', '', 'sun', ['physician', 'theologian'], 'Licht und Heilung'],
    ['archmage', 'Erzmagier', '', 'star', ['physician', 'programmer', 'airesearcher'], 'Meister: Großzauber'],
    ['highpriest', 'Hohepriester', 'Hohepriesterin', 'temple', ['theologian'], 'Meister: göttliche Magie'],
  ],
};

/** Meisterberufe (Epoche 10) und die Startlinie, aus der sie kommen dürfen (SPIELDESIGN 9.4). */
const masters: Record<string, string> = {
  druid: 'woodcutter', beastmaster: 'hunter', warlock: 'hunter', archmage: 'gatherer', highpriest: 'gatherer',
};

function femaleOf(name: string): string {
  return name + 'in';
}

export const treeProfessions: ProfessionDef[] = Object.entries(tree).flatMap(([e, rows]) =>
  rows.map(([id, name, female, icon, from, desc]): ProfessionDef => ({
    id, name, female: female || femaleOf(name), icon, ring: Number(e), epoch: Number(e), from, desc: desc ?? '',
    ...(Number(e) === 1 ? { root: true } : {}),
    ...(masters[id] ? { master: [masters[id]] } : {}),
  })),
);

/** Alte Berufs-Kennungen (bis Spielstand v19) → neue (für die Migration). */
export const oldJobMap: Record<string, string> = {
  fisher: 'hunter', toolmaker: 'woodcutter', trader: 'smith', scholar: 'scribe', physicist: 'fusiontech', mathematician: 'scientist',
};
