import type { NodeDef } from '../../engine/types';

/**
 * Schilf (Runde 3, Phase 2): Schilf am Ufer ist in der Urzeit die zweite Faserquelle (Sammler-Tätigkeit). Seile dreht
 * in der Urzeit das Lagerfeuer (3 Fasern oder 2 Schilf + 1 Faser); die Seilerei kommt in der Jungsteinzeit und ist schneller.
 *   Schilfsammler  6 Schilf/min (Urzeit)
 *   Seilerei       8 Schilf/min → 4 Seile/min (Jungsteinzeit)
 * Lager: Schilfschuppen (Schilf, Fasern, Seile).
 */
export const reedNodes: NodeDef[] = [
  {
    id: 'reedcutter', category: 'reed', name: 'Schilfsammler', icon: 'wheat', hireLabel: 'Einstellen',
    desc: 'Schneidet Schilf am Ufer. Am Lagerfeuer werden aus zwei Schilf und einer Faser Seile gedreht – die zweite Faserquelle neben dem Sammelplatz.',
    // Runde 3: 8 → 10, damit der Schilfsammler die Seilerei (4/min = 8 Schilf) mit 120 % versorgt
    effects: [{ type: 'produce', res: 'reed', perMin: 10 }],
    cost: { tiers: [{ logs: 15 }, { sickle: 4, food: 15 }, { iron: 4 }] },
  },
  {
    // Runde 3, Phase 2: Jungsteinzeit (UMBAU-PLAN 2.3) – in der Urzeit dreht das Lagerfeuer die Seile
    id: 'ropery', category: 'reed', name: 'Seilerei', icon: 'resources', hireLabel: 'Bauen', ring: 2,
    desc: 'Dreht zwei Bündel Schilf zu einem Seil (15 s je Stück) – viel schneller als das Lagerfeuer. Seile binden Balken und spannen Bögen.',
    unlock: { stat: 'made:reed', gte: 10 },
    hint: 'Aus Schilf ließe sich schneller etwas drehen. (Jungsteinzeit)',
    discoverText: 'Schilf liegt bereit. In der Seilerei wird daraus Seil.',
    // Runde 3: Seile stecken durch „Level n = n“ in viel mehr Kosten – 3 → 4 Seile je Minute (Sim: Seile fehlten 78 % der Bronzezeit)
    effects: [{ type: 'convert', input: { reed: 2 }, output: { ropes: 1 }, perMin: 4 }],
    // Bewusst günstig: Seile brauchen schon das Sägewerk Level 2 (Zeitalter 2 soll nicht später kommen).
    cost: { tiers: [{ reed: 12, logs: 10 }, { scraper: 5, cloth: 6 }, { iron: 6, coins: 3 }] },
  },
  {
    // Runde 3, Phase 5 (PK Epoche 3): Flachsfeld – mit Ochsen vor dem Pflug +50 %
    id: 'flaxfield', category: 'reed', name: 'Flachsfeld', icon: 'wheat', hireLabel: 'Anlegen', ring: 3, after: 'ropery',
    desc: 'Blauer Flachs auf feuchtem Boden: acht Bündel je Minute. Mit einem Ochsen vor dem Pflug wächst mehr. Aus Flachs webt die Webstube Leinen.',
    unlock: { all: [{ age: 3 }, { node: 'ropery' }] },
    hint: 'Blaue Blüten am Ufer … (Bronzezeit)',
    discoverText: 'Am feuchten Ufer blüht Flachs: Aus seinen Fasern wird Leinen.',
    energy: { ox: 0.5 },
    effects: [{ type: 'produce', res: 'flax', perMin: 8 }],
    cost: { tiers: [{ planks: 30, ropes: 10, stone: 20 }, { blocks: 20, bronze: 6 }] },
  },
  {
    id: 'linenweaver', category: 'reed', name: 'Webstube', icon: 'cloth', hireLabel: 'Bauen', ring: 3, after: 'flaxfield',
    desc: 'Hechelt, spinnt und webt drei Bündel Flachs zu einem Leinen. Leinen spannt Bogensehnen, wickelt Verbände und trägt die Schrift.',
    unlock: { all: [{ flag: 'research:loom' }, { stat: 'made:flax', gte: 10 }] },
    hint: 'Flachs liegt bereit. Erforsche „Webstuhl“ (Wissen › Handwerk).',
    discoverText: 'Der Webstuhl klappert: Aus Flachs wird Leinen.',
    effects: [{ type: 'convert', input: { flax: 3 }, output: { linen: 1 }, perMin: 2 }],
    cost: { tiers: [{ planks: 40, flax: 20, ropes: 10 }, { blocks: 20, bronze: 6 }] },
  },
  {
    // Runde 3, Phase 2.9: im Dorf-Ast Lagerung, freigeschaltet durch die Forschung „Trockenboden“
    id: 'reedstore', category: 'st_raw', name: 'Schilfschuppen', icon: 'warehouse', hireLabel: 'Bauen',
    desc: 'Ein luftiger Schuppen für Schilf, Fasern und Seile.',
    unlock: { all: [{ flag: 'research:store_reed' }, { any: [{ stat: 'made:reed', gte: 30 }, { stat: 'made:fibers', gte: 40 }] }] },
    tease: { any: [{ visible: 'reedcutter' }, { visible: 'campfire' }] },
    hint: 'Feuchtes Schilf fault. Erforsche „Trockenboden“ (Wissen › Lagerung).',
    effects: [{ type: 'storage', group: 'reedshed', amount: 50 }],
    cost: { tiers: [{ reed: 20, logs: 20 }, { blocks: 5, plates: 5 }, { iron: 5, blocks: 10 }] },
  },
];

/**
 * Waffenkammer: Gegenstände sind echte Güter. Lager: Zeughaus.
 *   Spitzenmacher (Z2)  4 Steine/min → 12 Pfeilspitzen/min   (Urzeit: Werkplatz aus Feuerstein)
 *   Pfeilmacher   (Z1)  4 Bretter + 8 Spitzen/min → 16 Pfeile/min, ab Stufe II zusätzlich 8 Federn
 *   Bogenbauer    (Z2)  Bretter + Seile (Sehne) → Bögen
 *   Rüstmacher    (Z2)  Fell → Rüstungen (Leder ab der Gerberei, Phase 4)
 *   Waffenschmied (Z3)  Eisen + Bretter → Schwerter (nicht „Schmiede“: so heißt das Militärgebäude)
 * Werkzeuge bleiben in der Bronze-Kette.
 */
export const armoryNodes: NodeDef[] = [
  {
    // Runde 3, Phase 2: Jungsteinzeit – in der Urzeit schlägt der Werkplatz die Spitzen aus Feuerstein
    id: 'tipmaker', category: 'armory', name: 'Spitzenmacher', icon: 'target', hireLabel: 'Einstellen', ring: 2,
    desc: 'Schlägt aus jedem Stein drei scharfe Pfeilspitzen – schneller als der Werkplatz und ohne Feuerstein.',
    effects: [{ type: 'convert', input: { stone: 1 }, output: { arrowheads: 3 }, perMin: 4 }],
    cost: { tiers: [{ stone: 20, logs: 15 }, { chisel: 5, blocks: 5 }, { iron: 5, coins: 3 }] },
  },
  {
    // Runde 3: Pfeile erst mit dem Bogen (Bronzezeit)
    id: 'fletcher', category: 'armory', name: 'Pfeilmacher', icon: 'bow', hireLabel: 'Einstellen', ring: 3,
    desc: 'Schnitzt aus einem Brett vier Schäfte und setzt zwei Spitzen darauf: vier Pfeile je Gang. Ab Stufe II mit Federn – die fliegen gerader.',
    unlock: { stat: 'made:arrowheads', gte: 10 },
    hint: 'Spitzen allein fliegen nicht.',
    discoverText: 'Die ersten Spitzen sind fertig. Ein Pfeilmacher setzt sie auf Schäfte.',
    effects: [{ type: 'convert', input: { planks: 1, arrowheads: 2 }, output: { arrows: 4 }, perMin: 4, tierInputs: { 2: { feathers: 2 } } }],
    cost: { tiers: [{ planks: 15, stone: 10 }, { bronze: 5, feathers: 6 }, { iron: 6, coins: 3 }] },
  },
  {
    id: 'bowyer', category: 'armory', name: 'Bogenbauer', icon: 'bow', hireLabel: 'Einstellen', ring: 3,
    desc: 'Biegt zwei Bretter zu einem Bogen und spannt ein Seil als Sehne. Ab Stufe II mit Leinen umwickelt – die Bögen halten länger.',
    unlock: { age: 3 },
    hint: 'Ab der Bronzezeit.',
    discoverText: 'Ein Bogenbauer zieht ins Dorf – Bretter und Seile werden zu Bögen.',
    // Runde 3, Phase 5 (PK: Bogen = Holz + Seil + Leinen): Leinen ab Stufe II
    effects: [{ type: 'convert', input: { planks: 2, ropes: 1 }, output: { bows: 1 }, perMin: 2, tierInputs: { 2: { linen: 1 } } }],
    cost: { tiers: [{ bronze: 6, ropes: 10, planks: 20 }, { iron: 6, ropes: 20 }, { iron: 15, coins: 6 }] },
  },
  {
    // Runde 3, Phase 2: bis zur Gerberei (Phase 4) aus Fell – so braucht der Rüstmacher der Jungsteinzeit kein Leder der Bronzezeit
    id: 'armorer', category: 'armory', name: 'Rüstmacher', icon: 'shield', hireLabel: 'Einstellen', ring: 2,
    desc: 'Näht und härtet zwei Felle zu einer Rüstung.',
    unlock: { all: [{ age: 2 }, { stat: 'made:fur', gte: 10 }] },
    hint: 'Ab der Jungsteinzeit, wenn der Jäger Felle bringt.',
    discoverText: 'Felle sind da – ein Rüstmacher fertigt Schutz für Held und Truppen.',
    effects: [{ type: 'convert', input: { fur: 2 }, output: { armor: 1 }, perMin: 1.5 }],
    cost: { tiers: [{ fur: 10, logs: 30 }, { bronze: 8, leather: 10 }, { iron: 15, coins: 6 }] },
  },
  {
    id: 'weaponsmith', category: 'armory', name: 'Waffenschmied', icon: 'sword', hireLabel: 'Einstellen', ring: 4,
    desc: 'Schmiedet aus zwei Eisenbarren eine Klinge, setzt einen Holzgriff an und wickelt ihn mit Leder. Ab dem Mittelalter auch Piken aus Holz und Stahl. Mit Hammerwerk doppelt so schnell.',
    unlock: { all: [{ age: 4 }, { stat: 'made:iron', gte: 10 }] },
    hint: 'Ab der Eisenzeit, wenn das erste Eisen geschmolzen ist.',
    discoverText: 'Ein Waffenschmied baut seine Esse auf – die ersten Schwerter!',
    // Runde 3, Phase 6 (PK Epoche 4): 2 Eisenbarren + 1 Leder + 1 Holz
    energy: { hammer: 1 },
    // Runde 3, Phase 10 (PK Epoche 5): Piken aus Holz und Stahl für die Pikeniere
    effects: [
      { type: 'convert', input: { iron: 2, leather: 1, logs: 1 }, output: { swords: 1 }, perMin: 1 },
      { type: 'convert', input: { logs: 2, steel: 1 }, output: { pikes: 2 }, perMin: 1 },
    ],
    cost: { tiers: [{ iron: 15, coal: 15, planks: 30 }, { iron: 30, coins: 10 }, { iron: 60, coins: 25 }] },
  },
  {
    // Runde 3, Phase 2.9: im Dorf-Ast Lagerung, freigeschaltet durch die Forschung „Waffengestelle“
    id: 'armory_store', category: 'st_goods', name: 'Zeughaus', icon: 'warehouse', hireLabel: 'Bauen',
    desc: 'Gestelle und Truhen für Speere, Spitzen, Pfeile, Bögen, Rüstungen und Schwerter.',
    unlock: { all: [{ flag: 'research:store_arms' }, { stat: 'made:arrowheads', gte: 30 }] },
    tease: { visible: 'workbench' },
    hint: 'Spitzen liegen überall herum. Erforsche „Waffengestelle“ (Wissen › Lagerung).',
    effects: [{ type: 'storage', group: 'armory', amount: 40 }],
    cost: { tiers: [{ logs: 30, stone: 20 }, { blocks: 8, bronze: 4 }, { iron: 8, blocks: 12 }] },
  },
];
