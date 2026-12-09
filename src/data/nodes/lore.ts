import type { NodeDef } from '../../engine/types';

/**
 * Lagerfeuer und Wissen: Lagerfeuer (Urzeit) → Schreiber → Bibliothek (Bronzezeit) → Lyzeum (Eisenzeit/Antike).
 * Runde 3, Phase 2: Das Lagerfeuer ist das Herz der Urzeit – es dreht Seile (der Engpass der Urzeit), brät Fleisch und
 * erzeugt Wissen, immer eines nach dem anderen.
 */
export const loreNodes: NodeDef[] = [
  {
    id: 'campfire', category: 'lore', name: 'Lagerfeuer', icon: 'campfire', hireLabel: 'Entzünden',
    desc: 'Am Feuer drehen die Leute Seile aus Fasern (oder aus Schilf und einer Faser), braten Fleisch und erzählen sich, was sie gelernt haben – eines nach dem anderen. Wähle, was am Feuer geschieht, oder lass es das Knappste machen.',
    hint: 'Mit einem Feuerstein ließe sich Feuer schlagen.',
    discoverText: 'Ein Funke aus dem Feuerstein: Das erste Lagerfeuer brennt!',
    effects: [
      { type: 'convert', input: { fibers: 3 }, output: { ropes: 1 }, perMin: 2 },
      { type: 'convert', input: { reed: 2, fibers: 1 }, output: { ropes: 1 }, perMin: 2 },
      { type: 'convert', input: { meat: 2, logs: 1 }, output: { roastmeat: 2 }, perMin: 2 },
      { type: 'convert', input: { logs: 1 }, output: { knowledge: 1 }, perMin: 2 },
    ],
    cost: { tiers: [{ flint: 2, logs: 20, stone: 15 }, { planks: 20, blocks: 6 }, { iron: 10, coins: 5 }] },
  },
  {
    // Runde 3, Phase 4 (docs/REZEPTE.md, ergänzt): Ahnenfeuer des Schamanen – zweite Wissensquelle der Jungsteinzeit
    id: 'ancestorfire', category: 'lore', name: 'Ahnenfeuer', icon: 'moon', hireLabel: 'Entzünden', ring: 2, after: 'campfire',
    desc: 'Der Schamane verbrennt Knochen und Holz und erzählt von den Ahnen: ein Holz und ein Knochen werden zu zwei Wissen.',
    unlock: { stat: 'made:knowledge', gte: 60 },
    hint: 'Die Alten wissen mehr, als sie erzählen. (Jungsteinzeit)',
    discoverText: 'Ein Feuer für die Ahnen: Der Schamane bringt neues Wissen.',
    effects: [{ type: 'convert', input: { logs: 1, bones: 1 }, output: { knowledge: 2 }, perMin: 2 }],
    cost: { tiers: [{ logs: 30, bones: 15 }, { bricks: 20, bronze: 5 }] },
  },
  {
    id: 'scribe', category: 'lore', name: 'Schreiber', icon: 'scroll', hireLabel: 'Einstellen',
    desc: 'Ritzt Wissen in Tontafeln. Verbraucht Nahrung, um bei Kräften zu bleiben.',
    ring: 3,
    unlock: { all: [{ age: 3 }, { stat: 'made:knowledge', gte: 20 }] },
    hint: 'Geschichten gehen verloren, wenn niemand sie festhält. (Bronzezeit)',
    discoverText: 'Jemand beginnt, Zeichen in Ton zu ritzen. Die Schrift ist erfunden!',
    effects: [{ type: 'convert', input: { food: 2 }, output: { knowledge: 3 }, perMin: 3 }],
    cost: { tiers: [{ bronze: 15, planks: 30 }, { iron: 6, coins: 3 }, { iron: 15, coins: 8 }] },
  },
  {
    id: 'library', category: 'lore', name: 'Bibliothek', icon: 'book', hireLabel: 'Bauen',
    desc: 'Gesammeltes Wissen vermehrt sich: +15 % Wissen je Level.',
    ring: 3,
    unlock: { all: [{ age: 3 }, { stat: 'made:knowledge', gte: 100 }] },
    hint: 'So viele Tafeln – sie bräuchten einen eigenen Raum. (Bronzezeit)',
    discoverText: 'Die Tafeln brauchen einen eigenen Raum: die erste Bibliothek.',
    effects: [{ type: 'stat', key: 'prod%:knowledge', amount: 0.15, growth: 1 }],
    cost: { tiers: [{ blocks: 40, plates: 20 }, { iron: 8, coins: 5 }, { iron: 20, coins: 12 }] },
  },
  {
    // Runde 3, Phase 6: heißt Lyzeum (der Name Universität ist für Epoche 9 frei); Kennung bleibt
    id: 'university', category: 'lore', ring: 4, name: 'Lyzeum', icon: 'crown', hireLabel: 'Gründen',
    desc: 'Gelehrte forschen gemeinsam. Wandelt Münzen und Nahrung in viel Wissen.',
    unlock: { all: [{ age: 4 }, { node: 'library', level: 3 }] },
    hint: 'Wenn Gelehrte zusammenkämen … (Eisenzeit, Bibliothek Level 3)',
    discoverText: 'Gelehrte schließen sich zusammen: das Lyzeum.',
    effects: [{ type: 'convert', input: { coins: 1, food: 3 }, output: { knowledge: 8 }, perMin: 3 }],
    cost: { tiers: [{ iron: 60, coins: 40 }, { iron: 60, coins: 40 }] },
  },
];
