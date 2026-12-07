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
    desc: 'Fängt mit Reusen und Netzen Fische im Fluss.',
    unlock: { stat: 'made:food', gte: 90 },
    hint: 'Im Fluss springt etwas … (Jungsteinzeit)',
    discoverText: 'Im Fluss wimmelt es von Fischen. Ein Fischer könnte Reusen auslegen.',
    // 12 Nahrung/min = 6 Fisch (Nährwert 2)
    effects: [{ type: 'produce', res: 'fish', perMin: 6 }],
    cost: { tiers: [{ logs: 30, food: 20 }, { bronze: 6, cloth: 5 }, { iron: 6, coins: 3 }] },
  },
  {
    // Runde 3: Jungsteinzeit (Saatgut-Rücklage und Wasser kommen in Phase 4)
    id: 'field', category: 'food', name: 'Feld', icon: 'wheat', hireLabel: 'Anlegen', ring: 2,
    desc: 'Getreide wächst langsam, aber verlässlich.',
    unlock: { stat: 'made:food', gte: 150 },
    hint: 'Wer sesshaft wird, könnte selbst etwas anbauen. (Jungsteinzeit)',
    discoverText: 'Die Sammler haben Körner gefunden, die man aussäen kann. Das erste Feld!',
    effects: [{ type: 'produce', res: 'grain', perMin: 16 }],
    cost: { tiers: [{ planks: 25, food: 30 }, { sickle: 6, leather: 4 }, { iron: 6, leather: 8, plow: 4 }] },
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
    effects: [{ type: 'storage', group: 'granary', amount: 40 }],
    cost: { tiers: [{ logs: 20, stone: 10 }, { blocks: 6, plates: 6 }, { iron: 6, blocks: 10 }] },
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
    desc: 'Schweine und Kühe: Fleisch und Milch für das Dorf, Häute für Leder.',
    unlock: { stat: 'made:feathers', gte: 20 },
    hint: 'Größere Tiere bräuchten mehr Platz.',
    discoverText: 'Die Weide ist groß genug für Schweine und Kühe – Fleisch, Milch und Leder!',
    // Nebenprodukt Fleisch (Nährwert 2): 5 je 3 Leder (= 10 Nahrung, früher eigene Rate 10/min)
    effects: [{ type: 'produce', res: 'leather', perMin: 3, byproducts: { meat: 5 / 3 } }],
    cost: { tiers: [{ wool: 40, food: 80, bronze: 6 }, { scraper: 8, blocks: 8 }, { iron: 8, coins: 4, plow: 3 }] },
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
