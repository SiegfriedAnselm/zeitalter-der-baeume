import type { NodeDef } from '../../engine/types';

/**
 * Nahrung: ein einziger Rohstoff, keine Sorten (kein Getreide, Mehl oder Brot mehr).
 * Steinzeit: Sammler → Jäger → Fischer → Feld, Lager: Nahrungslager (früher Kornspeicher, Kennung bleibt `granary`).
 * Alle Glieder liefern Nahrung; Felder (Getreide, Mais, Kartoffeln), Fleisch und Milch zählen als Nahrung.
 */
export const foodNodes: NodeDef[] = [
  {
    id: 'gatherer', category: 'food', name: 'Sammler', icon: 'food', hireLabel: 'Einstellen', firstFree: true,
    desc: 'Sammelt Beeren, Pilze und Wurzeln.',
    effects: [{ type: 'produce', res: 'food', perMin: 8 }],
    cost: { tiers: [{ logs: 10 }, { sickle: 4, cloth: 4 }, { iron: 4, cloth: 8 }] },
  },
  {
    id: 'hunter', category: 'food', name: 'Jäger', icon: 'bow', hireLabel: 'Einstellen',
    desc: 'Jagt im Wald. Bringt viel Fleisch, braucht aber Bretter für Bögen und Fallen.',
    unlock: { stat: 'made:food', gte: 30 },
    hint: 'Im Wald gibt es mehr als Beeren …',
    discoverText: 'Spuren im Wald! Ein Jäger könnte mehr Nahrung bringen.',
    effects: [{ type: 'produce', res: 'food', perMin: 14 }],
    cost: { tiers: [{ logs: 20, food: 15 }, { bronze: 5, arrows: 10 }, { iron: 5, coins: 3 }] },
  },
  {
    // Runde 3: Jungsteinzeit
    id: 'fisher', category: 'food', name: 'Fischer', icon: 'fish', hireLabel: 'Einstellen', ring: 2,
    desc: 'Fängt mit Reusen und Netzen Fische im Fluss.',
    unlock: { stat: 'made:food', gte: 90 },
    hint: 'Im Fluss springt etwas …',
    discoverText: 'Im Fluss wimmelt es von Fischen. Ein Fischer könnte Reusen auslegen.',
    effects: [{ type: 'produce', res: 'food', perMin: 12 }],
    cost: { tiers: [{ logs: 30, food: 20 }, { bronze: 6, cloth: 5 }, { iron: 6, coins: 3 }] },
  },
  {
    // Runde 3: Jungsteinzeit (Saatgut-Rücklage und Wasser kommen in Phase 4)
    id: 'field', category: 'food', name: 'Feld', icon: 'wheat', hireLabel: 'Anlegen', ring: 2,
    desc: 'Getreide, Mais und Kartoffeln wachsen langsam, aber verlässlich – alles zählt als Nahrung.',
    unlock: { stat: 'made:food', gte: 150 },
    hint: 'Wer sesshaft wird, könnte selbst etwas anbauen.',
    discoverText: 'Die Sammler haben Körner gefunden, die man aussäen kann. Das erste Feld!',
    effects: [{ type: 'produce', res: 'food', perMin: 16 }],
    cost: { tiers: [{ planks: 25, food: 30 }, { sickle: 6, leather: 4 }, { iron: 6, leather: 8, plow: 4 }] },
  },
  {
    id: 'granary', category: 'food', name: 'Nahrungslager', icon: 'warehouse', hireLabel: 'Bauen',
    desc: 'Trocken, kühl und mäusesicher: Platz für Nahrung.',
    unlock: { stat: 'made:food', gte: 50 },
    tease: { visible: 'hunter' },
    hint: 'Nahrung verdirbt, wenn sie herumliegt.',
    effects: [{ type: 'storage', group: 'granary', amount: 60 }],
    cost: { tiers: [{ logs: 25, stone: 10 }, { blocks: 6, plates: 6 }, { iron: 6, blocks: 10 }] },
  },
];

/**
 * Weide (Bronzezeit, Epoche 3): Tiere liefern Fleisch und Milch (= Nahrung) und Materialien, die es nur von Tieren gibt.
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
    // Nebenprodukt Milch (Nahrung): 1 je 7 Wolle (früher eigene Rate 2/min neben 14 Wolle/min)
    effects: [{ type: 'produce', res: 'wool', perMin: 14, byproducts: { food: 1 / 7 } }],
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
    // Nebenprodukt Eier (Nahrung): 1 je Feder (früher eigene Rate 5/min)
    effects: [{ type: 'produce', res: 'feathers', perMin: 5, byproducts: { food: 1 } }],
    cost: { tiers: [{ wool: 30, food: 50 }, { diggingstick: 6, blocks: 6 }, { iron: 6, coins: 3 }] },
  },
  {
    id: 'cattle', category: 'herding', name: 'Viehweide', icon: 'hide', hireLabel: 'Anlegen', after: 'chickens',
    desc: 'Schweine und Kühe: Fleisch und Milch für das Dorf, Häute für Leder.',
    unlock: { stat: 'made:feathers', gte: 20 },
    hint: 'Größere Tiere bräuchten mehr Platz.',
    discoverText: 'Die Weide ist groß genug für Schweine und Kühe – Fleisch, Milch und Leder!',
    // Nebenprodukt Fleisch und Milch (Nahrung): 10 je 3 Leder (früher eigene Rate 10/min)
    effects: [{ type: 'produce', res: 'leather', perMin: 3, byproducts: { food: 10 / 3 } }],
    cost: { tiers: [{ wool: 40, food: 80, bronze: 6 }, { scraper: 8, blocks: 8 }, { iron: 8, coins: 4, plow: 3 }] },
  },
  {
    id: 'barn', category: 'herding', name: 'Scheune', icon: 'warehouse', hireLabel: 'Bauen',
    desc: 'Trockener Platz für Wolle, Stoff, Federn und Leder.',
    unlock: { stat: 'made:wool', gte: 30 },
    tease: { visible: 'shepherd' },
    hint: 'Wolle wird nass, wenn sie draußen liegt.',
    discoverText: 'Eine Scheune hält Wolle, Stoff, Federn und Leder trocken.',
    effects: [{ type: 'storage', group: 'barn', amount: 60, growth: 1 }],
    cost: { tiers: [{ wool: 20, stone: 40 }, { blocks: 8, plates: 8 }, { iron: 6, blocks: 10 }] },
  },
];
