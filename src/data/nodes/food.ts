import type { NodeDef } from '../../engine/types';

/**
 * Nahrung (Runde 3, Phase 2: Urzeit neu, Nahrung als Mischform). Jede Sorte ist ein eigenes Gut mit Nährwert; der
 * Nahrungsvorrat ist die Summe aller Sorten × Nährwert (`food` in resources.ts).
 *   Sammelplatz (Sammler, gratis)  6 Beeren/min (3 Gänge), je Gang dazu 1 Faser, jeder 4. Gang 1 Feuerstein
 *   Jagdgrund (Jäger)              4 Fleisch/min (2 Gänge), je Gang dazu 1 Fell und 1 Knochen; verschleißt ab L3 Jagdspeere (Phase 2.5)
 *   Fischer, Feld (Jungsteinzeit)  Fisch, Getreide (Saatgut und Wasser kommen mit Phase 4)
 *   Vorratsgrube                   Lager für alle Nahrungssorten (Forschung „Vorratsgruben“)
 * Jäger und Sammler leben vom Wald: Ein kleiner Wald bremst sie (`habitat`, in der Urzeit höchstens −25 %).
 */
export const foodNodes: NodeDef[] = [
  {
    // Runde 3, Phase 2: kostet 10 Holz (Wunsch des Spielers aus 0.7.3); nach gut 40 s bezahlbar – Nahrung vor Minute 1
    id: 'gatherer', category: 'food', name: 'Sammler', icon: 'berry', hireLabel: 'Einstellen', habitat: 'trees',
    desc: 'Sammelt im Wald Beeren (zwei je Gang) und reißt Fasern von Gräsern und Nesseln (anderthalb je Gang). Ab und zu findet er einen Feuerstein (etwa jeder vierte Gang).',
    // 2 Beeren je Gang, 3 Gänge/min; je Beere ¾ Faser und ⅛ Feuerstein (= 1,5 Fasern je Gang, 1 Feuerstein je 4 Gänge)
    effects: [{ type: 'produce', res: 'berries', perMin: 6, byproducts: { fibers: 0.75, flint: 0.125 } }],
    cost: { tiers: [{ logs: 10 }, { sickle: 4, cloth: 4 }, { iron: 4, cloth: 8 }] },
  },
  {
    id: 'hunter', category: 'food', name: 'Jäger', icon: 'meat', hireLabel: 'Einstellen', habitat: 'trees',
    desc: 'Jagt im Wald: zwei Fleisch je Gang, dazu ein Fell und ein Knochen. Ab Level 3 bricht ab und zu ein Jagdspeer – der Werkplatz macht neue aus Knochen.',
    effects: [{ type: 'produce', res: 'meat', perMin: 4, byproducts: { fur: 0.5, bones: 0.5 } }],
    cost: { tiers: [{ logs: 12 }, { bronze: 5, huntspear: 10 }, { iron: 5, coins: 3 }] },
  },
  {
    // Runde 3: Jungsteinzeit (Netz aus Seil, PK)
    id: 'fisher', category: 'food', name: 'Fischer', icon: 'fish', hireLabel: 'Einstellen', ring: 2,
    desc: 'Fängt mit Reusen und Netzen Fische im Fluss. Die Gräten taugen als Knochen.',
    unlock: { stat: 'made:food', gte: 90 },
    hint: 'Im Fluss springt etwas … (Jungsteinzeit)',
    discoverText: 'Im Fluss wimmelt es von Fischen. Ein Fischer könnte Reusen auslegen.',
    // 12 Nahrung/min = 6 Fisch (Nährwert 2)
    // Runde 3, Phase 5: Gräten – Knochen schon in der Jungsteinzeit nicht nur vom Jäger (das Ahnenfeuer frisst Knochen)
    effects: [{ type: 'produce', res: 'fish', perMin: 6, byproducts: { bones: 0.25 } }],
    cost: { tiers: [{ logs: 30, food: 20 }, { bronze: 6, cloth: 5 }, { iron: 6, coins: 3 }] },
  },
  {
    // Runde 3, Phase 4 (PK Epoche 2): Saatgut-Rücklage und Wasser. Ein Gang sät 1 Getreide mit 1 Wasser und erntet 3.
    // Die Rücklage (10 Getreide, `reserve` in resources.ts) rührt nur das Feld an; zum Anlegen gibt es 10 Saatkörner.
    id: 'field', category: 'food', name: 'Feld', icon: 'wheat', hireLabel: 'Anlegen', ring: 2,
    desc: 'Sät ein Korn mit einem Krug Wasser und erntet drei. Zehn Körner bleiben immer als Saatgut liegen – die isst niemand.',
    unlock: { stat: 'made:food', gte: 150 },
    hint: 'Wer sesshaft wird, könnte selbst etwas anbauen. (Jungsteinzeit)',
    discoverText: 'Die Sammler haben Körner gefunden, die man aussäen kann. Das erste Feld!',
    grant: { grain: 10 },
    // Runde 3, Phase 5: Anschluss für Ochsen – der Pflug bringt +50 % Ernte
    energy: { ox: 0.5 },
    // 6 Gänge/min = netto 12 Getreide und 6 Wasser je Minute
    effects: [{ type: 'convert', input: { grain: 1, water: 1 }, output: { grain: 3 }, perMin: 6 }],
    cost: { tiers: [{ planks: 25, food: 30 }, { sickle: 6, leather: 4 }, { iron: 6, leather: 8, plow: 4 }] },
  },
  {
    // Runde 3, Phase 4 (PK Epoche 2): Brunnen – Wasser für Feld, Förster, Lehmgrube, Gerberei, Steinofen und Pferch
    id: 'well', category: 'food', name: 'Brunnen', icon: 'wave', hireLabel: 'Graben', ring: 2, after: 'field',
    desc: 'Ein gemauerter Schacht bis zum Grundwasser: Wasser für Felder, Gerberei, Lehmgrube, Ofen und Förster. Schöpfen erledigt jeder nebenbei – der Brunnen braucht keinen eigenen Arbeiter.',
    unlock: { any: [{ visible: 'field' }, { visible: 'forester' }] },
    hint: 'Das Feld braucht Wasser. (Jungsteinzeit)',
    discoverText: 'Wer gräbt, findet Wasser: ein Brunnen fürs Dorf.',
    // Ohne Beruf (keine Arbeitskraft nötig): läuft immer mit voller Leistung, 20 Wasser je Minute auf Level 1
    // Runde 3, Phase 5: Ein Ochse am Göpel schöpft +40 %
    energy: { ox: 0.4 },
    effects: [{ type: 'produce', res: 'water', perMin: 20 }],
    // Runde 3, Phase 6: Stufe III (Eisenzeit) ist die Wasserleitung aus Bleirohren
    tierNames: ['Brunnen', 'Ziehbrunnen', 'Wasserleitung'],
    cost: { tiers: [{ stone: 30, logs: 20 }, { bricks: 20, bronze: 4 }, { leadpipe: 10, blocks: 20 }] },
  },
  {
    // Runde 3, Phase 4 (PK Epoche 2): Steinofen – Fladenbrot (Nährwert 3) aus Getreide, Wasser und Holz; Asche fällt ab
    id: 'oven', category: 'food', name: 'Steinofen', icon: 'fire', hireLabel: 'Bauen', ring: 2, after: 'field',
    desc: 'Backt aus zwei Getreide, Wasser und einem Holz drei Fladenbrote. Fladenbrot macht satter als rohes Korn. Dabei fällt Asche ab.',
    unlock: { stat: 'made:grain', gte: 40 },
    hint: 'Körner allein sind karg. (Jungsteinzeit, Feld)',
    discoverText: 'Flache Steine in der Glut: Der Steinofen backt Fladenbrot.',
    effects: [{ type: 'convert', input: { grain: 2, water: 1, logs: 1 }, output: { flatbread: 3 }, byproducts: { ash: 1 }, perMin: 2 }],
    cost: { tiers: [{ stone: 40, clay: 15 }, { bricks: 20, bronze: 4 }] },
  },
  {
    // Runde 3, Phase 4 (docs/REZEPTE.md, ergänzt): Pferch mit Ziegen – Fleisch und Fell aus Getreide, entlastet den Jäger
    id: 'pen', category: 'food', name: 'Pferch', icon: 'sheep', hireLabel: 'Bauen', ring: 2, after: 'hunter',
    desc: 'Ziegen im Gatter: Mit zwei Getreide und Wasser gibt es ein Fleisch und ein Fell – ohne Jagd, ohne Wald.',
    unlock: { stat: 'made:grain', gte: 60 },
    hint: 'Man müsste die Tiere nicht jagen, wenn man sie halten könnte. (Jungsteinzeit, Feld)',
    discoverText: 'Ein paar Ziegen lassen sich einpferchen: Fleisch und Fell ohne Jagd.',
    effects: [{ type: 'convert', input: { grain: 2, water: 1 }, output: { meat: 1 }, byproducts: { fur: 1 }, perMin: 3 }],
    cost: { tiers: [{ logs: 40, ropes: 8 }, { planks: 30, bronze: 5 }] },
  },
  {
    // Runde 3, Phase 4 (PK Epoche 2): Gerberei – Fell zu Leder (Rohstoff → Rohstoff, bleibt bei den Rohstoffen)
    id: 'tannery', category: 'food', name: 'Gerberei', icon: 'hide', hireLabel: 'Bauen', ring: 2, after: 'hunter',
    desc: 'Gerbt zwei Felle mit Rinde und Wasser zu einem Leder. Leder brauchen Rüstmacher, Kaserne und später Schwert und Karren.',
    unlock: { stat: 'made:fur', gte: 40 },
    hint: 'Die Felle werden hart und brüchig. (Jungsteinzeit)',
    discoverText: 'Rinde, Wasser und Geduld: Die Gerberei macht aus Fell Leder.',
    effects: [{ type: 'convert', input: { fur: 2, bark: 1, water: 1 }, output: { leather: 1 }, perMin: 3 }],
    // Runde 3, Phase 5: Stufe II gerbt mit Salz (Salzgerbung)
    cost: { tiers: [{ logs: 30, bark: 10, stone: 10 }, { bricks: 15, bronze: 4, salt: 6 }] },
  },
  {
    // Runde 3, Phase 5 (PK Epoche 3): Salzsiederei – Sole aus dem Brunnen eindampfen. Brennstoff ist Holz oder (besser)
    // Holzkohle (Werkzeugwahl im Blatt, PK 0.2 „Brennstoff als roter Faden“); Holzkohle braucht auch die Schmelze.
    id: 'saltworks', category: 'food', name: 'Salzsiederei', icon: 'fire', hireLabel: 'Bauen', ring: 3, after: 'well',
    desc: 'Kocht zwei Krüge Sole zu einem Salz. Unter der Pfanne brennt Holz – oder besser Holzkohle, die hält länger und gibt mehr Hitze. Salz macht Fleisch haltbar.',
    unlock: { all: [{ flag: 'research:salting' }, { node: 'well' }] },
    tease: { age: 3 },
    hint: 'Fleisch verdirbt schnell. Erforsche „Einsalzen“ (Wissen › Gesellschaft).',
    discoverText: 'Salzige Quellen am Hang: Die Salzsiederei kocht Salz.',
    effects: [{ type: 'convert', input: { water: 2 }, output: { salt: 1 }, perMin: 4 }],
    cost: { tiers: [{ stone: 50, bricks: 20, copper: 10 }, { blocks: 30, bronze: 8 }] },
  },
  {
    // Runde 3, Phase 5 (PK Epoche 3): Pökelei – das erste Gegenmittel gegen den Verderb
    id: 'pickling', category: 'food', name: 'Pökelei', icon: 'meat', hireLabel: 'Bauen', ring: 3, after: 'saltworks',
    desc: 'Legt zwei Fleisch mit einem Salz in ein Tongefäß: zwei Pökelfleisch, das fast nicht verdirbt (Nährwert 3).',
    unlock: { stat: 'made:salt', gte: 5 },
    hint: 'Salz und Fleisch in einem Topf … (Salzsiederei)',
    discoverText: 'Gepökeltes Fleisch hält den ganzen Winter: Die Pökelei.',
    effects: [{ type: 'convert', input: { meat: 2, salt: 1, pots: 1 }, output: { saltmeat: 2 }, perMin: 2 }],
    cost: { tiers: [{ planks: 40, pots: 10, salt: 10 }, { bricks: 30, bronze: 8 }] },
  },
  {
    // Runde 3, Phase 6 (PK Epoche 4): Mühle – Getreide zu Mehl, Spreu fällt ab (blockiert ab der Eisenzeit: Ochsen
    // fressen sie, sonst auf die Halde). Ein Wasserrad verdoppelt das Tempo, ein Ochse am Göpel +50 %.
    id: 'mill', category: 'food', name: 'Mühle', icon: 'gear', hireLabel: 'Bauen', ring: 4, after: 'field',
    desc: 'Mahlt drei Getreide zu zwei Mehl; die Spelzen bleiben als Spreu zurück. Mit Wasserrad doppelt so schnell, mit Ochse am Göpel +50 %. Spreu fressen die Ochsen statt Getreide.',
    unlock: { all: [{ age: 4 }, { node: 'field', level: 3 }] },
    tease: { age: 4 },
    hint: 'Körner zwischen zwei Steinen … (Eisenzeit, Feld Level 3)',
    discoverText: 'Ein Mahlstein dreht sich: Die Mühle macht Mehl.',
    energy: { ox: 0.5, water: 1, wind: 1 },
    effects: [{ type: 'convert', input: { grain: 3 }, output: { flour: 2 }, byproducts: { chaff: 1 }, perMin: 2 }],
    cost: { tiers: [{ blocks: 40, planks: 40, ropes: 20 }, { iron: 15, nails: 40 }] },
  },
  {
    // Runde 3, Phase 6 (PK Epoche 4): Bäckerei – Brot (Nährwert 4) für alle, Soldaten ab der Eisenzeit verlangen Brot
    id: 'bakery', category: 'food', name: 'Bäckerei', icon: 'fire', hireLabel: 'Bauen', ring: 4, after: 'mill',
    desc: 'Backt aus zwei Mehl, Wasser und einer Holzkohle vier Brote (Nährwert 4). Soldaten der Eisenzeit wollen Brot. Asche bleibt zurück.',
    unlock: { stat: 'made:flour', gte: 10 },
    hint: 'Aus Mehl und Wasser wird ein Teig … (Mühle)',
    discoverText: 'Es duftet: Die Bäckerei backt das erste Brot.',
    effects: [{ type: 'convert', input: { flour: 2, water: 1, coal: 1 }, output: { bread: 4 }, byproducts: { ash: 1 }, perMin: 1.5 }],
    cost: { tiers: [{ bricks: 40, planks: 30, pots: 10 }, { iron: 15, coins: 8 }] },
  },
  {
    // Runde 3, Phase 6 (PK Epoche 4): Räucherei – zweites Gegenmittel gegen den Verderb, ohne Tongefäß
    id: 'smokehouse', category: 'food', name: 'Räucherei', icon: 'meat', hireLabel: 'Bauen', ring: 4, after: 'pickling',
    desc: 'Hängt drei Fleisch mit Salz in den Rauch eines Holzfeuers: drei Räucherfleisch, das kaum verdirbt (Nährwert 4).',
    unlock: { all: [{ age: 4 }, { stat: 'made:saltmeat', gte: 20 }] },
    tease: { age: 4 },
    hint: 'Rauch hält Fleisch noch länger als Salz. (Eisenzeit, Pökelei)',
    discoverText: 'Schinken im Rauch: Die Räucherei.',
    effects: [{ type: 'convert', input: { meat: 3, logs: 1, salt: 1 }, output: { smokedmeat: 3 }, perMin: 2 }],
    cost: { tiers: [{ planks: 40, bricks: 20, salt: 15 }, { iron: 10, coins: 8 }] },
  },
  {
    // Runde 3, Phase 2: in der Urzeit die Vorratsgrube (Forschung „Vorratsgruben“), später Speicher und Nahrungslager
    // Runde 3, Phase 2.9: im Dorf-Ast Lagerung
    id: 'granary', category: 'st_food', name: 'Vorratsgrube', icon: 'warehouse', hireLabel: 'Graben',
    tierNames: ['Vorratsgrube', 'Speicher', 'Nahrungslager'],
    desc: 'Mit Rinde ausgekleidet, mit Steinen abgedeckt: Platz für alle Nahrungssorten.',
    unlock: { flag: 'research:storagepits' },
    tease: { visible: 'hunter' },
    hint: 'Wohin mit den Vorräten? Erforsche „Vorratsgruben“.',
    discoverText: 'Eine Grube, mit Rinde ausgelegt: Hier halten sich Beeren und Fleisch länger.',
    // Runde 3, Phase 5: Die Vorratsgrube hält Nahrung kühl – −4 % Verderb je Level (höchstens −50 %); Stufe III
    // (Nahrungslager, Bronzezeit) mit Salzkammer
    effects: [{ type: 'storage', group: 'granary', amount: 40 }, { type: 'stat', key: 'spoil%:granary', amount: -0.04, growth: 1, cap: 0.5 }],
    cost: { tiers: [{ logs: 20, stone: 10 }, { blocks: 6, pots: 4 }, { salt: 8, blocks: 10 }] },
  },
];

/**
 * Weide (Bronzezeit, Epoche 3): Tiere liefern Fleisch, Milch und Eier (Nahrungssorten) und Materialien, die es nur von Tieren gibt.
 *   Schafhirte   10 Wolle/min
 *   Weberei       8 Wolle/min → 4 Stoff/min   (15 s je Stück) – Schafhirte liefert 125 %
 *   Hühnerhof     5 Federn/min + 5 Nahrung/min (Eier)
 *   Viehweide     Schweine und Kühe: 3 Leder/min + 10 Nahrung/min (Fleisch, Milch)
 *   Scheune       Lager für Wolle, Stoff, Federn und Leder
 * Nebel: Weberei und Hühnerhof hängen am Schafhirten, die Viehweide am Hühnerhof.
 */
export const herdingNodes: NodeDef[] = [
  {
    id: 'shepherd', category: 'herding', name: 'Schafhirte', icon: 'sheep', hireLabel: 'Einstellen',
    desc: 'Hütet eine Schafherde. Schafe geben Wolle – und ab und zu etwas Milch.',
    // Nebenprodukt Milch: 1 je 7 Wolle (Runde 3: als Sorte „Milch und Eier“)
    effects: [{ type: 'produce', res: 'wool', perMin: 14, byproducts: { dairy: 1 / 7 } }],
    cost: { tiers: [{ food: 60, logs: 40 }, { shears: 5, blocks: 6 }, { iron: 6, coins: 3 }] },
  },
  {
    id: 'weaver', category: 'herding', name: 'Weberei', icon: 'cloth', hireLabel: 'Bauen',
    desc: 'Spinnt und webt: zwei Wolle werden zu einem Stoff (11 s je Stück).',
    unlock: { stat: 'made:wool', gte: 20 },
    hint: 'Aus Wolle ließe sich etwas weben.',
    discoverText: 'Die Wolle stapelt sich. In der Weberei wird daraus Stoff.',
    effects: [{ type: 'convert', input: { wool: 2 }, output: { cloth: 1 }, perMin: 5.5 }],
    cost: { tiers: [{ logs: 40, wool: 30 }, { shears: 6, blocks: 8 }, { iron: 8, coins: 4 }] },
  },
  {
    id: 'chickens', category: 'herding', name: 'Hühnerhof', icon: 'feather', hireLabel: 'Bauen', after: 'shepherd',
    desc: 'Hühner legen Eier (Nahrung) und liefern Federn für Pfeile.',
    unlock: { stat: 'made:wool', gte: 40 },
    hint: 'Ein paar Hühner würden gut auf die Weide passen.',
    discoverText: 'Hühner laufen über die Weide – Eier für die Küche, Federn für die Pfeile.',
    // Nebenprodukt Eier: 1 je Feder (Runde 3: als Sorte „Milch und Eier“)
    effects: [{ type: 'produce', res: 'feathers', perMin: 5, byproducts: { dairy: 1 } }],
    cost: { tiers: [{ wool: 30, food: 50 }, { diggingstick: 6, blocks: 6 }, { iron: 6, coins: 3 }] },
  },
  {
    id: 'cattle', category: 'herding', name: 'Viehweide', icon: 'hide', hireLabel: 'Anlegen', after: 'chickens',
    desc: 'Schweine und Kühe: Fleisch und Milch für das Dorf, Häute für Leder, Knochen für Werkzeug und Ahnenfeuer.',
    unlock: { stat: 'made:feathers', gte: 20 },
    hint: 'Größere Tiere bräuchten mehr Platz.',
    discoverText: 'Die Weide ist groß genug für Schweine und Kühe – Fleisch, Milch und Leder!',
    // Nebenprodukt Fleisch (Nährwert 2): 5 je 3 Leder (= 10 Nahrung, früher eigene Rate 10/min)
    // Runde 3, Phase 5: dazu 1 Knochen je Leder – zweiter Knochen-Lieferant neben dem Jäger (das Ahnenfeuer frisst Knochen)
    effects: [{ type: 'produce', res: 'leather', perMin: 3, byproducts: { meat: 5 / 3, bones: 1 } }],
    cost: { tiers: [{ wool: 40, food: 80, bronze: 6 }, { scraper: 8, blocks: 8 }, { iron: 8, coins: 4, plow: 3 }] },
  },
  {
    // Runde 3, Phase 5 (PK Epoche 3): Ochsenzucht – Ochsen sind die erste Energie (Wirtschaft › Energie)
    id: 'oxpasture', category: 'herding', name: 'Ochsenzucht', icon: 'horse', hireLabel: 'Anlegen', after: 'shepherd',
    desc: 'Zieht aus vier Getreide und zwei Wasser einen Ochsen auf (vier Minuten je Tier). Ochsen ziehen Pflug und Göpel: Teile sie unter Wirtschaft › Energie Gebäuden zu. Jeder eingesetzte Ochse frisst 1 Getreide je Minute.',
    unlock: { flag: 'research:yoke' },
    tease: { age: 3 },
    hint: 'Ein Ochse zieht mehr als zehn Leute. Erforsche „Joch und Pflug“ (Wissen › Handwerk).',
    discoverText: 'Kräftige Kälber auf der Weide: Die Ochsenzucht beginnt.',
    effects: [{ type: 'convert', input: { grain: 4, water: 2 }, output: { oxen: 1 }, perMin: 0.25 }],
    cost: { tiers: [{ planks: 40, grain: 40, ropes: 10 }, { blocks: 20, bronze: 8 }] },
  },
  {
    // Runde 3, Phase 2.9: im Dorf-Ast Lagerung, freigeschaltet durch die Forschung „Heuboden“
    id: 'barn', category: 'st_food', name: 'Scheune', icon: 'warehouse', hireLabel: 'Bauen', ring: 3,
    desc: 'Trockener Platz für Wolle, Stoff, Federn und Leder.',
    unlock: { all: [{ flag: 'research:store_barn' }, { stat: 'made:wool', gte: 30 }] },
    tease: { visible: 'shepherd' },
    hint: 'Wolle wird nass, wenn sie draußen liegt. Erforsche „Heuboden“ (Wissen › Lagerung).',
    discoverText: 'Eine Scheune hält Wolle, Stoff, Federn und Leder trocken.',
    effects: [{ type: 'storage', group: 'barn', amount: 60, growth: 1 }],
    cost: { tiers: [{ wool: 20, stone: 40 }, { blocks: 8, plates: 8 }, { iron: 6, blocks: 10 }] },
  },
];
