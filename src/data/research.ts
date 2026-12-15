import type { ResearchDef } from '../engine/types';

/**
 * Forschung (Reich Wissen). Kostet Wissen und Zeit; Heureka halbiert die Zeit.
 * Wissenskosten wachsen grob ×4 je Zeitalter, Zeiten von Minuten zu Stunden.
 */
export const research: ResearchDef[] = [
  // ---------------------------------------------------------------- Steinzeit: Urwissen (Wissen aus dem Lagerfeuer)
  // Schlüssel (VERFLECHTUNG.md 3.1): Jede Forschung gibt Level-5-Hürden frei; Heureka kommt immer aus einem anderen Baum.
  // Runde 3, Phase 2 (PK Epoche 1): Feuer machen, Werkzeugbau, Vorratsgruben, Fallen sind die Urzeit-Forschungen.
  {
    id: 'firemaking', category: 'r_stone', ring: 1, name: 'Feuer machen', icon: 'fire', knowledge: 6, time: 60,
    desc: 'Funken schlagen statt Glut hüten: +25 % Lagerfeuer. Schlüssel für Lagerfeuer L2.',
    eureka: { cond: { stat: 'made:flint', gte: 4 }, text: '4 Feuersteine gefunden' },
    effects: [{ type: 'stat', key: 'node%:campfire', amount: 0.25 }],
  },
  {
    id: 'toolmaking', category: 'r_stone', ring: 1, name: 'Werkzeugbau', icon: 'hammer', knowledge: 10, time: 90,
    desc: 'Stein, Stiel und Seil: Der Werkplatz öffnet sich – Steinaxt, Steinhammer, Grabstock, Schaber, Jagd- und Knochenspeer und Pfeilspitzen.',
    eureka: { cond: { stat: 'made:ropes', gte: 3 }, text: '3 Seile gedreht' },
    effects: [],
  },
  {
    id: 'knots', category: 'r_stone', ring: 1, name: 'Knotenkunde', icon: 'resources', knowledge: 15, time: 180,
    desc: '+10 % Seile. Schlüssel für Seilerei L5, Sägewerk L5, Palisade L4, Fischer L4.',
    eureka: { cond: { stat: 'made:ropes', gte: 50 }, text: '50 Seile gedreht' },
    effects: [{ type: 'stat', key: 'prod%:ropes', amount: 0.1 }],
  },
  {
    id: 'stoneshaping', category: 'r_stone', ring: 2, name: 'Steinschliff', icon: 'wall', knowledge: 15, time: 180,
    desc: '+10 % Quader. Schlüssel für Steinmetz L5, Spitzenmacher L5, Steinbruch L5.',
    eureka: { cond: { node: 'mason', level: 3 }, text: 'Steinmetz auf Level 3' },
    effects: [{ type: 'stat', key: 'prod%:blocks', amount: 0.1 }],
  },
  {
    id: 'wickerwork', category: 'r_stone', ring: 1, name: 'Flechtwerk', icon: 'wheat', knowledge: 20, time: 240,
    desc: '+5 % Lieferung. Schlüssel für Tragekörbe L5, Fischer L5, Schilfschuppen L5, Sammler L5.',
    eureka: { cond: { stat: 'made:reed', gte: 300 }, text: '300 Schilf geschnitten' },
    effects: [{ type: 'stat', key: 'x:delivery', amount: 0.05 }],
  },
  {
    // Runde 3, Phase 2.9: in den Forschungszweig „Lagerung“ umgezogen (Kennung bleibt)
    id: 'storagepits', category: 'r_storage', ring: 1, name: 'Vorratsgruben 1', icon: 'warehouse', knowledge: 12, time: 120,
    desc: 'Gruben, mit Rinde ausgelegt: Die Vorratsgrube öffnet sich (Lager für alle Nahrungssorten), +10 % Platz darin. Schlüssel für Nahrungs-, Holz-, Stein- und Schilflager L5.',
    eureka: { cond: { stat: 'made:bark', gte: 15 }, text: '15 Rinde gesammelt' },
    effects: [{ type: 'stat', key: 'storage%:granary', amount: 0.1 }],
  },
  {
    id: 'forestcare', category: 'r_stone', ring: 2, name: 'Waldpflege', icon: 'sapling', knowledge: 35, time: 420, requires: ['knots'],
    desc: '+10 % Bäume. Schlüssel für Förster L5 und Holzfäller L5.',
    eureka: { cond: { stat: 'made:trees', gte: 1000 }, text: '1000 Bäume gepflanzt' },
    effects: [{ type: 'stat', key: 'prod%:trees', amount: 0.1 }],
  },
  {
    id: 'trapping', category: 'r_stone', ring: 1, name: 'Fallen', icon: 'trap', knowledge: 20, time: 240,
    desc: 'Schlingen mit Beeren als Köder: Jäger +25 %, solange mindestens 5 Beeren im Vorrat liegen. Dazu +10 % Fallenschaden. Schlüssel für Jäger L5, Gruben L4 und Fußangeln L4.',
    eureka: { cond: { stat: 'made:meat', gte: 40 }, text: '40 Fleisch erjagt' },
    effects: [
      { type: 'stat', key: 'node%:hunter', amount: 0.25, when: { res: 'berries', gte: 5 } },
      { type: 'stat', key: 'trap%', amount: 0.1 },
    ],
  },
  {
    id: 'glueboiling', category: 'r_stone', ring: 3, name: 'Leimsieden', icon: 'plate', knowledge: 50, time: 600, requires: ['trapping'],
    desc: '+10 % Platten. Schlüssel für Plattenwerk L5 und Rathaus L5.',
    eureka: { cond: { node: 'hunter', level: 4 }, text: 'Jäger auf Level 4' },
    effects: [{ type: 'stat', key: 'prod%:plates', amount: 0.1 }],
  },
  {
    id: 'firehardening', category: 'r_stone', ring: 1, name: 'Feuerhärtung', icon: 'fire', knowledge: 45, time: 540,
    desc: '+10 % Mauer-Leben. Schlüssel für Palisade L5 und Holzturm L4.',
    eureka: { cond: { wave: 20 }, text: 'Welle 20 abgewehrt' },
    effects: [{ type: 'stat', key: 'wall.hp%', amount: 0.1 }],
  },
  {
    id: 'mooncalendar', category: 'r_stone', ring: 2, name: 'Mondkalender', icon: 'moon', knowledge: 40, time: 480,
    desc: '+10 % Nahrung aus Feldern. Schlüssel für Feld L5 und Schafhirte L5.',
    eureka: { cond: { node: 'field', level: 3 }, text: 'Feld auf Level 3' },
    effects: [{ type: 'stat', key: 'node%:field', amount: 0.1 }],
  },
  {
    id: 'orelore', category: 'r_stone', ring: 2, name: 'Erzkunde', icon: 'ore', knowledge: 80, time: 900, requires: ['stoneshaping', 'firehardening'],
    desc: 'Grünliche Adern im Fels: Nötig für den Aufstieg in die Bronzezeit und für die Kupfermine.',
    eureka: { cond: { stat: 'made:stone', gte: 2000 }, text: '2000 Steine gesammelt' },
    effects: [],
  },
  // ---------------------------------------------------------------- Bronzezeit
  {
    id: 'writing', category: 'r_society', ring: 3, name: 'Schrift', icon: 'scroll', knowledge: 60, time: 900,
    desc: 'Wissen bleibt erhalten: +10 % Wissen. Schlüssel für Schreiber L5 und Gelehrsamkeit Stufe II.',
    eureka: { cond: { node: 'scribe' }, text: 'Der erste Schreiber ist eingestellt' },
    effects: [{ type: 'stat', key: 'prod%:knowledge', amount: 0.1 }],
  },
  {
    // Runde 3, Phase 4: öffnet die Töpferei (Wirtschaft) – Gefäße sind ein Schlüssel der Jungsteinzeit
    id: 'pottery', category: 'r_craft', ring: 2, name: 'Töpfern', icon: 'food', knowledge: 60, time: 900,
    desc: 'Krüge und Vorratsgefäße: Die Töpferei öffnet sich (Wirtschaft), +10 % Platz im Nahrungslager. Schlüssel für Speicher und Sammler II.',
    eureka: { cond: { stat: 'made:clay', gte: 20 }, text: '20 Lehm gestochen' },
    effects: [{ type: 'stat', key: 'storage%:granary', amount: 0.1 }],
  },
  {
    id: 'bronzecasting', category: 'r_craft', ring: 3, name: 'Bronzeguss', icon: 'bronze', knowledge: 120, time: 1500, requires: ['orelore'],
    desc: '+10 % Bronze und Werkzeuge. Schlüssel für Schmelze L5 und Gießerei L5.',
    eureka: { cond: { stat: 'made:bronze', gte: 50 }, text: '50 Bronze gegossen' },
    effects: [
      { type: 'stat', key: 'prod%:bronze', amount: 0.1 },
      { type: 'stat', key: 'node%:foundry', amount: 0.1 },
    ],
  },
  {
    id: 'archery', category: 'r_war', ring: 3, name: 'Bogenschießen', icon: 'bow', knowledge: 100, time: 1200, requires: ['trapping'],
    desc: '+10 % Schaden aller Türme. Schlüssel für Waffenkammer Stufe II, Bogenbauer L5 und Holzturm II.',
    eureka: { cond: { stat: 'kills', gte: 100 }, text: '100 Gegner besiegt' },
    effects: [{ type: 'stat', key: 'tower%', amount: 0.1 }],
  },
  {
    id: 'masonry', category: 'r_war', ring: 3, name: 'Mauerbau', icon: 'wall', knowledge: 120, time: 1500, requires: ['stoneshaping'],
    desc: '+10 % Mauer-Leben. Schlüssel für Stein Stufe II und die Steinmauer.',
    eureka: { cond: { node: 'd_wall', level: 5 }, text: 'Palisade auf Level 5' },
    effects: [{ type: 'stat', key: 'wall.hp%', amount: 0.1 }],
  },
  {
    id: 'wheel', category: 'r_craft', ring: 3, name: 'Rad', icon: 'gear', knowledge: 160, time: 1800, requires: ['pottery'],
    desc: 'Karren statt Körbe: +8 % Produktion überall. Schlüssel für Logistik Stufe II, Ochsenkarren L5, Steinsammler II.',
    eureka: { cond: { stat: 'made:logs', gte: 1000 }, text: '1000 Holz geschlagen' },
    effects: [{ type: 'stat', key: 'prod%:*', amount: 0.08 }],
  },
  {
    // Runde 3, Phase 5: Verderb – Salzsiederei und Pökelei
    id: 'salting', category: 'r_society', ring: 3, name: 'Einsalzen', icon: 'meat', knowledge: 150, time: 1500, requires: ['pottery'],
    desc: 'Salz hält Fleisch frisch: −10 % Verderb im Nahrungslager. Öffnet Salzsiederei und Pökelei.',
    eureka: { cond: { stat: 'spoiled:meat', gte: 30 }, text: '30 Fleisch verdorben' },
    effects: [{ type: 'stat', key: 'spoil%:granary', amount: -0.1 }],
  },
  {
    // Runde 3, Phase 5: Energie – Ochsenzucht und Wirtschaft › Energie
    id: 'yoke', category: 'r_craft', ring: 3, name: 'Joch und Pflug', icon: 'horse', knowledge: 150, time: 1500, requires: ['wheel'],
    desc: 'Ochsen ziehen Pflug und Göpel: Öffnet die Ochsenzucht und die Energie (Wirtschaft). +10 % Bonus je eingesetztem Ochsen.',
    eureka: { cond: { node: 'cattle' }, text: 'Die erste Viehweide' },
    effects: [{ type: 'stat', key: 'energy%:ox', amount: 0.1 }],
  },
  {
    id: 'calendar', category: 'r_society', ring: 3, name: 'Kalender', icon: 'sun', knowledge: 180, time: 1800, requires: ['writing'],
    desc: 'Säen zur rechten Zeit: +10 % Nahrung. Schlüssel für Nahrung Stufe II.',
    eureka: { cond: { node: 'field', level: 5 }, text: 'Feld auf Level 5' },
    effects: [{ type: 'stat', key: 'prod%:food', amount: 0.1 }],
  },
  {
    id: 'carpentry', category: 'r_craft', ring: 3, name: 'Zimmerei', icon: 'saw', knowledge: 150, time: 1800, requires: ['forestcare'],
    desc: '+10 % Bretter. Schlüssel für Holz Stufe II.',
    eureka: { cond: { node: 'b_townhall', level: 4 }, text: 'Rathaus auf Level 4' },
    effects: [{ type: 'stat', key: 'prod%:planks', amount: 0.1 }],
  },
  {
    id: 'weaving', category: 'r_craft', ring: 2, name: 'Flechtkunst', icon: 'wheat', knowledge: 120, time: 1500, requires: ['wickerwork'],
    desc: '+10 % Schilf. Schlüssel für Schilf Stufe II.',
    eureka: { cond: { node: 'baskets', level: 5 }, text: 'Tragekörbe auf Level 5' },
    effects: [{ type: 'stat', key: 'prod%:reed', amount: 0.1 }],
  },
  {
    id: 'mining', category: 'r_craft', ring: 3, name: 'Grubenbau', icon: 'ore', knowledge: 160, time: 2100, requires: ['orelore'],
    desc: '+10 % Kupfer und Zinn. Schlüssel für Kupfer- und Zinnmine L5.',
    eureka: { cond: { node: 'coppermine', level: 3 }, text: 'Kupfermine auf Level 3' },
    effects: [
      { type: 'stat', key: 'prod%:copper', amount: 0.1 },
      { type: 'stat', key: 'prod%:tin', amount: 0.1 },
    ],
  },
  {
    id: 'tanning', category: 'r_craft', ring: 2, name: 'Gerben', icon: 'hide', knowledge: 120, time: 1500,
    desc: '+10 % Leder. Schlüssel für Rüstmacher L5 und Viehweide L5.',
    eureka: { cond: { stat: 'made:leather', gte: 30 }, text: '30 Leder gegerbt' },
    effects: [{ type: 'stat', key: 'prod%:leather', amount: 0.1 }],
  },
  {
    id: 'loom', category: 'r_craft', ring: 3, name: 'Webstuhl', icon: 'cloth', knowledge: 120, time: 1500,
    desc: '+10 % Stoff. Schlüssel für Weberei L5.',
    eureka: { cond: { stat: 'made:cloth', gte: 50 }, text: '50 Stoff gewebt' },
    effects: [{ type: 'stat', key: 'prod%:cloth', amount: 0.1 }],
  },
  {
    id: 'herbalism', category: 'r_society', ring: 2, name: 'Kräuterkunde', icon: 'heart', knowledge: 100, time: 1200, requires: ['pottery'],
    desc: '+10 % Heiltempo. Schlüssel für Krankenhaus II.',
    eureka: { cond: { node: 'b_hospital', level: 2 }, text: 'Heilerhütte auf Level 2' },
    effects: [{ type: 'stat', key: 'heal%', amount: 0.1 }],
  },
  {
    id: 'metallurgy', category: 'r_craft', ring: 3, name: 'Metallurgie', icon: 'anvil', knowledge: 300, time: 2700, requires: ['bronzecasting', 'mining'],
    desc: 'Erz verstehen: Nötig für den Aufstieg in die Eisenzeit.',
    eureka: { cond: { stat: 'made:tools', gte: 100 }, text: '100 Werkzeuge gegossen' },
    effects: [],
  },
  // ---------------------------------------------------------------- Eisenzeit
  {
    id: 'ironworking', category: 'r_craft', ring: 4, name: 'Eisenverhüttung', icon: 'iron', knowledge: 250, time: 2700, requires: ['metallurgy'],
    desc: '+10 % Eisenbarren. Schlüssel für Rennofen L5 und Eisenmine L5.',
    eureka: { cond: { stat: 'made:pigIron', gte: 100 }, text: '100 Roheisen geschmolzen' },
    effects: [{ type: 'stat', key: 'prod%:iron', amount: 0.1 }],
  },
  {
    id: 'alloys', category: 'r_craft', ring: 3, name: 'Legierungen', icon: 'bronze', knowledge: 300, time: 3600, requires: ['bronzecasting'],
    desc: '+10 % Bronze. Schlüssel für Bronze Stufe II.',
    eureka: { cond: { node: 'smelter', level: 5 }, text: 'Schmelze auf Level 5' },
    effects: [{ type: 'stat', key: 'prod%:bronze', amount: 0.1 }],
  },
  {
    id: 'husbandry', category: 'r_society', ring: 3, name: 'Viehzucht', icon: 'sheep', knowledge: 300, time: 3600, requires: ['tanning'],
    desc: '+10 % Wolle. Schlüssel für Weide Stufe II, Bogenbauer II und den Stall.',
    eureka: { cond: { node: 'cattle', level: 4 }, text: 'Viehweide auf Level 4' },
    effects: [{ type: 'stat', key: 'prod%:wool', amount: 0.1 }],
  },
  {
    id: 'forestry', category: 'r_craft', ring: 4, name: 'Forstwirtschaft', icon: 'tree', knowledge: 350, time: 4200, requires: ['carpentry'],
    desc: '+10 % Holz. Schlüssel für Holz Stufe III.',
    eureka: { cond: { node: 'charcoal', level: 3 }, text: 'Köhlerei auf Level 3' },
    effects: [{ type: 'stat', key: 'prod%:logs', amount: 0.1 }],
  },
  {
    id: 'ironplow', category: 'r_society', ring: 4, name: 'Eisenpflug', icon: 'wheat', knowledge: 400, time: 4800, requires: ['calendar', 'ironworking'],
    desc: '+10 % Nahrung. Schlüssel für Nahrung Stufe III.',
    eureka: { cond: { stat: 'worn:tools', gte: 30 }, text: '30 Werkzeuge verschlissen' },
    effects: [{ type: 'stat', key: 'prod%:food', amount: 0.1 }],
  },
  {
    id: 'ropecraft', category: 'r_craft', ring: 4, name: 'Seilerkunst', icon: 'resources', knowledge: 300, time: 3600, requires: ['weaving'],
    desc: '+10 % Seile. Schlüssel für Schilf Stufe III.',
    eureka: { cond: { stat: 'made:ropes', gte: 500 }, text: '500 Seile gedreht' },
    effects: [{ type: 'stat', key: 'prod%:ropes', amount: 0.1 }],
  },
  {
    id: 'bladehardening', category: 'r_war', ring: 4, name: 'Klingenhärtung', icon: 'sword', knowledge: 400, time: 4800, requires: ['ironworking'],
    desc: '+10 % Schwerter. Schlüssel für Waffenschmied L5 und Waffenkammer Stufe III.',
    eureka: { cond: { stat: 'made:swords', gte: 20 }, text: '20 Schwerter geschmiedet' },
    effects: [{ type: 'stat', key: 'prod%:swords', amount: 0.1 }],
  },
  {
    // Runde 3, Phase 6 (UMBAU-PLAN 2.4): Logistik 1 – Träger für die Gebäude der Eisenzeit
    id: 'logistics1', category: 'r_society', ring: 4, name: 'Logistik', icon: 'resources', knowledge: 300, time: 2400, requires: ['wheel'],
    desc: 'Wer trägt was wohin? Öffnet das Fuhrwesen (Wirtschaft) mit dem Trägerdienst. +10 % Tragkraft der Träger.',
    eureka: { cond: { node: 'mill' }, text: 'Die erste Mühle' },
    effects: [{ type: 'stat', key: 'carry%', amount: 0.1 }],
  },
  {
    // Runde 3, Phase 6 (PK 0.2a): Wasserräder auf den Fluss-Plätzen
    id: 'waterwheel', category: 'r_craft', ring: 4, name: 'Wasserrad', icon: 'wave', knowledge: 400, time: 3000, requires: ['wheel'],
    desc: 'Der Fluss dreht ein Rad: Öffnet die Wasserkraft (Wirtschaft). Je Rad zwei Antriebe für Mühle, Blasebalg oder Säge. +10 % Wasserkraft.',
    eureka: { cond: { stat: 'made:nails', gte: 40 }, text: '40 Nägel geschmiedet' },
    effects: [{ type: 'stat', key: 'energy%:water', amount: 0.1 }],
  },
  {
    id: 'roads', category: 'r_craft', ring: 4, name: 'Straßenbau', icon: 'gear', knowledge: 450, time: 5400, requires: ['wheel', 'mathematics'],
    desc: '+5 % Lieferung. Öffnet den Wegebau (Fuhrwesen). Schlüssel für Logistik Stufe III.',
    eureka: { cond: { node: 'carts', level: 3 }, text: 'Ochsenkarren auf Level 3' },
    effects: [{ type: 'stat', key: 'x:delivery', amount: 0.05 }],
  },
  {
    id: 'mathematics', category: 'r_science', ring: 4, name: 'Mathematik', icon: 'target', knowledge: 300, time: 480, requires: ['writing'],
    desc: 'Genauer planen: −6 % Kosten aller Knoten.',
    eureka: { cond: { node: 'library', level: 3 }, text: 'Bibliothek auf Level 3' },
    effects: [{ type: 'stat', key: 'cost%:*', amount: -0.06 }],
  },
  {
    id: 'currency', category: 'r_society', ring: 4, name: 'Währung', icon: 'coin', knowledge: 300, time: 480,
    desc: '+10 % Münzen. Schlüssel für Münzprägung L5 und Schatzkammer L5.',
    requires: ['mathematics'],
    eureka: { cond: { stat: 'made:coins', gte: 100 }, text: '100 Münzen geprägt' },
    effects: [{ type: 'stat', key: 'prod%:coins', amount: 0.1 }],
  },
  {
    id: 'tactics', category: 'r_war', ring: 4, name: 'Taktik', icon: 'military', knowledge: 400, time: 600, requires: ['archery'],
    desc: '+10 % Kampfkraft der Einheiten.',
    eureka: { cond: { stat: 'kills:armored', gte: 30 }, text: '30 gepanzerte Gegner besiegt' },
    effects: [{ type: 'stat', key: 'army%', amount: 0.1 }],
  },
  {
    id: 'philosophy', category: 'r_science', ring: 4, name: 'Philosophie', icon: 'book', knowledge: 800, time: 900, requires: ['mathematics'],
    desc: 'Denken über das Denken: +10 % Forschungstempo. Nötig für die Antike.',
    eureka: { cond: { node: 'university' }, text: 'Lyzeum gegründet' },
    effects: [{ type: 'stat', key: 'research%', amount: 0.1 }],
  },
  {
    id: 'engineering', category: 'r_science', ring: 4, name: 'Ingenieurwesen', icon: 'hammer', knowledge: 1000, time: 1200, requires: ['mathematics'],
    desc: '+10 % Turmschaden, +10 % Mauer-Leben.',
    eureka: { cond: { stat: 'waves.won', gte: 25 }, text: '25 Wellen abgewehrt' },
    effects: [
      { type: 'stat', key: 'tower%', amount: 0.1 },
      { type: 'stat', key: 'wall.hp%', amount: 0.1 },
    ],
  },
  // ---------------------------------------------------------------- Antike
  // Kettenforschungen für Stufe II der Eisenzeit-Ketten (VERFLECHTUNG.md 3.4)
  {
    id: 'blastfurnacebuild', category: 'r_craft', ring: 6, name: 'Hochofenbau', icon: 'tower', knowledge: 3000, time: 1800, requires: ['ironworking'],
    desc: '+10 % Eisen. Schlüssel für Eisen Stufe II.',
    eureka: { cond: { node: 'blastfurnace', level: 5 }, text: 'Hochofen auf Level 5' },
    effects: [{ type: 'stat', key: 'prod%:iron', amount: 0.1 }],
  },
  {
    id: 'banking', category: 'r_society', ring: 4, name: 'Bankwesen', icon: 'coin', knowledge: 3500, time: 2100, requires: ['currency'],
    desc: '+10 % Gold. Schlüssel für Gold Stufe II.',
    eureka: { cond: { node: 'treasury', level: 5 }, text: 'Schatzkammer auf Level 5' },
    effects: [{ type: 'stat', key: 'prod%:gold', amount: 0.1 }],
  },
  {
    id: 'damascus', category: 'r_war', ring: 4, name: 'Damaszener', icon: 'sword', knowledge: 3500, time: 2100, requires: ['bladehardening'],
    desc: '+10 % Schwerter. Schlüssel für Waffenschmied Stufe II.',
    eureka: { cond: { stat: 'made:swords', gte: 200 }, text: '200 Schwerter geschmiedet' },
    effects: [{ type: 'stat', key: 'prod%:swords', amount: 0.1 }],
  },
  {
    id: 'mysticism', category: 'r_society', ring: 4, name: 'Mystik', icon: 'temple', knowledge: 3000, time: 1500,
    desc: '+10 % Glaube.',
    eureka: { cond: { node: 'shrine', level: 3 }, text: 'Schrein auf Level 3' },
    effects: [{ type: 'stat', key: 'prod%:faith', amount: 0.1 }],
  },
  {
    id: 'construction', category: 'r_craft', ring: 4, name: 'Baukunst', icon: 'wall', knowledge: 3500, time: 1800,
    desc: '+10 % Marmor, −5 % Kosten.',
    eureka: { cond: { stat: 'made:marble', gte: 300 }, text: '300 Marmor gebrochen' },
    effects: [
      { type: 'stat', key: 'prod%:marble', amount: 0.1 },
      { type: 'stat', key: 'cost%:*', amount: -0.05 },
    ],
  },
  {
    id: 'mechanics', category: 'r_science', ring: 4, name: 'Mechanik', icon: 'gear', knowledge: 4000, time: 2100, requires: ['engineering'],
    desc: '+10 % Turmschaden. Nötig fürs Mittelalter.',
    eureka: { cond: { node: 'tw_ballista' }, text: 'Ballista gebaut' },
    effects: [{ type: 'stat', key: 'tower%', amount: 0.1 }],
  },
  // ---------------------------------------------------------------- Mittelalter
  {
    id: 'theology', category: 'r_society', ring: 5, name: 'Theologie', icon: 'temple', knowledge: 1.2e4, time: 2700, requires: ['mysticism'],
    desc: '+10 % Glaube und Kultur.',
    eureka: { cond: { node: 'w_pyramid' }, text: 'Ein Wunder steht' },
    effects: [
      { type: 'stat', key: 'prod%:faith', amount: 0.1 },
      { type: 'stat', key: 'prod%:culture', amount: 0.1 },
    ],
  },
  {
    id: 'chivalry', category: 'r_war', ring: 5, name: 'Rittertum', icon: 'horse', knowledge: 1.5e4, time: 3000, requires: ['tactics'],
    desc: '+10 % Kampfkraft der Einheiten.',
    eureka: { cond: { node: 'u_knight' }, text: 'Ritter ausgebildet' },
    effects: [{ type: 'stat', key: 'army%', amount: 0.1 }],
  },
  {
    id: 'education', category: 'r_science', ring: 5, name: 'Bildung', icon: 'book', knowledge: 2e4, time: 3600, requires: ['philosophy'],
    desc: '+10 % Forschungstempo. Nötig für die Renaissance.',
    eureka: { cond: { node: 'library', tier: 3 }, text: 'Bibliothek auf Stufe III' },
    effects: [{ type: 'stat', key: 'research%', amount: 0.1 }],
  },
  // Runde 3, Phase 10: Windmühle, Hammerwerk, Pferdezucht (Heureka aus anderen Bäumen)
  {
    id: 'windmills', category: 'r_craft', ring: 5, name: 'Windmühlen', icon: 'sun', knowledge: 1e4, time: 2400, requires: ['waterwheel'],
    desc: 'Öffnet die Windkraft (Wirtschaft) und die Windmühle.',
    eureka: { cond: { node: 'fullingmill', level: 3 }, text: 'Walkmühle auf Level 3' },
    effects: [{ type: 'stat', key: 'energy%:wind', amount: 0.1 }],
  },
  {
    id: 'hammermill', category: 'r_craft', ring: 5, name: 'Hammerwerk', icon: 'anvil', knowledge: 1.2e4, time: 2700, requires: ['waterwheel'],
    desc: 'Öffnet das Hammerwerk (Wirtschaft): schwere Hämmer am Wasserrad für die Schmieden.',
    eureka: { cond: { stat: 'made:steel', gte: 100 }, text: '100 Stahl geschmiedet' },
    effects: [{ type: 'stat', key: 'energy%:hammer', amount: 0.1 }],
  },
  {
    id: 'horsebreeding', category: 'r_society', ring: 5, name: 'Pferdezucht', icon: 'horse', knowledge: 1e4, time: 2400,
    desc: '+10 % Hafer und Pferde.',
    eureka: { cond: { node: 'b_stable', level: 5 }, text: 'Stall auf Level 5' },
    effects: [
      { type: 'stat', key: 'prod%:oats', amount: 0.1 },
      { type: 'stat', key: 'prod%:horse', amount: 0.1 },
    ],
  },
  // ---------------------------------------------------------------- Renaissance
  // Runde 3, Phase 10: Optik (Linsen) und Pumpwerke
  {
    id: 'optics', category: 'r_science', ring: 6, name: 'Optik', icon: 'target', knowledge: 5e4, time: 3600, requires: ['education'],
    desc: 'Öffnet die Linsenschleiferei: Fernrohr, Wachturm, Lesebrillen.',
    eureka: { cond: { stat: 'made:glass', gte: 50 }, text: '50 Glas geblasen' },
    effects: [{ type: 'stat', key: 'prod%:glass', amount: 0.1 }],
  },
  {
    id: 'pumps', category: 'r_craft', ring: 6, name: 'Pumpwerke', icon: 'wave', knowledge: 5e4, time: 3600, requires: ['waterwheel'],
    desc: 'Öffnet die Pumpwerke (Wirtschaft): trockene Gruben, schnellere Bergwerke.',
    eureka: { cond: { node: 'coalpit', level: 3 }, text: 'Kohlemine auf Level 3' },
    effects: [{ type: 'stat', key: 'energy%:pump', amount: 0.1 }],
  },
  {
    id: 'printingpress', category: 'r_science', ring: 6, name: 'Buchdruck', icon: 'book', knowledge: 6e4, time: 4500, requires: ['education'],
    desc: '+10 % Wissen.',
    eureka: { cond: { stat: 'made:books', gte: 100 }, text: '100 Bücher gedruckt' },
    effects: [{ type: 'stat', key: 'prod%:knowledge', amount: 0.1 }],
  },
  {
    id: 'gunpowder', category: 'r_war', ring: 6, name: 'Schießpulver', icon: 'fire', knowledge: 7e4, time: 5400, requires: ['chivalry'],
    desc: '+15 % Turmschaden. Nötig für die Industrie.',
    eureka: { cond: { stat: 'made:gunpowder', gte: 100 }, text: '100 Fässer Pulver' },
    effects: [{ type: 'stat', key: 'tower%', amount: 0.15 }],
  },
  {
    id: 'astronomy', category: 'r_science', ring: 6, name: 'Astronomie', icon: 'star', knowledge: 8e4, time: 6000, requires: ['printingpress'],
    desc: '+10 % Forschungstempo.',
    eureka: { cond: { node: 'w_cathedral' }, text: 'Kathedrale vollendet' },
    effects: [{ type: 'stat', key: 'research%', amount: 0.1 }],
  },
  // ---------------------------------------------------------------- Industrie
  {
    id: 'steampower', category: 'r_craft', ring: 7, name: 'Dampfkraft', icon: 'wave', knowledge: 2.5e5, time: 7200,
    desc: '+10 % Dampf und Waren.',
    eureka: { cond: { stat: 'made:steam', gte: 500 }, text: '500 Dampf erzeugt' },
    effects: [
      { type: 'stat', key: 'prod%:steam', amount: 0.1 },
      { type: 'stat', key: 'prod%:goods', amount: 0.1 },
    ],
  },
  {
    id: 'railroad', category: 'r_craft', ring: 7, name: 'Eisenbahn', icon: 'gear', knowledge: 3e5, time: 9000, requires: ['steampower'],
    desc: '+15 % Produktion überall. Nötig für die Moderne.',
    eureka: { cond: { node: 'conveyor', level: 3 }, text: 'Förderbänder Level 3' },
    effects: [{ type: 'stat', key: 'prod%:*', amount: 0.15 }],
  },
  // ---------------------------------------------------------------- Moderne
  {
    id: 'electricity', category: 'r_science', ring: 8, name: 'Elektrizität', icon: 'bolt', knowledge: 1e6, time: 1.2e4, requires: ['astronomy'],
    desc: '+10 % Strom, +10 % Forschungstempo.',
    eureka: { cond: { stat: 'made:power', gte: 1000 }, text: '1000 Strom erzeugt' },
    effects: [
      { type: 'stat', key: 'prod%:power', amount: 0.1 },
      { type: 'stat', key: 'research%', amount: 0.1 },
    ],
  },
  {
    id: 'combustion', category: 'r_war', ring: 8, name: 'Verbrennungsmotor', icon: 'fire', knowledge: 1.2e6, time: 1.4e4, requires: ['gunpowder'],
    desc: '+15 % Kampfkraft der Einheiten. Nötig für die Zukunft.',
    eureka: { cond: { node: 'u_tank' }, text: 'Panzer gebaut' },
    effects: [{ type: 'stat', key: 'army%', amount: 0.15 }],
  },
  // ---------------------------------------------------------------- Zukunft
  {
    id: 'computers', category: 'r_science', ring: 9, name: 'Computer', icon: 'gear', knowledge: 4e6, time: 1.8e4, requires: ['electricity'],
    desc: '+15 % Forschungstempo.',
    eureka: { cond: { stat: 'made:chips', gte: 100 }, text: '100 Chips gefertigt' },
    effects: [{ type: 'stat', key: 'research%', amount: 0.15 }],
  },
  {
    id: 'robotics', category: 'r_craft', ring: 9, name: 'Robotik', icon: 'military', knowledge: 6e6, time: 2.2e4, requires: ['computers'],
    desc: '+10 % Produktion überall.',
    eureka: { cond: { node: 'u_mech' }, text: 'Mechs gebaut' },
    effects: [{ type: 'stat', key: 'prod%:*', amount: 0.1 }],
  },
  // ---------------------------------------------------------------- Lagerung (Runde 3, Phase 2.9, UMBAU-PLAN 2.8)
  // Ein Punkt je Material: Er schaltet das Lager im Dorf-Ast „Lagerung“ frei. Die Urzeit-Punkte sind billig und kurz,
  // damit sie den Aufbau nicht bremsen (Stillstand-Regel) – sie sind eher eine kleine Neuigkeit je Minute.
  ...storageResearch(),
];

/** Lager-Forschung: Kennung, Epoche, Name, Lager, Wissen, Zeit, Voraussetzung, Heureka. */
function storageResearch(): ResearchDef[] {
  const list: Array<[string, number, string, string, number, number, string[], ResearchDef['eureka']]> = [
    ['store_wood', 1, 'Holz stapeln', 'Holzlager', 1, 30, [], { cond: { stat: 'made:logs', gte: 60 }, text: '60 Holz gefällt' }],
    ['store_stone', 1, 'Steinhaufen', 'Steinlager', 1, 30, [], { cond: { stat: 'made:stone', gte: 30 }, text: '30 Steine gesammelt' }],
    ['store_reed', 1, 'Trockenboden', 'Schilfschuppen', 1, 30, [], { cond: { stat: 'made:reed', gte: 20 }, text: '20 Schilf geschnitten' }],
    ['store_tools', 1, 'Werkzeughaken', 'Werkzeugkammer', 1, 45, ['toolmaking'], { cond: { stat: 'made:tools', gte: 3 }, text: '3 Werkzeuge hergestellt' }],
    ['store_arms', 1, 'Waffengestelle', 'Zeughaus', 1, 60, ['toolmaking'], { cond: { stat: 'made:arrowheads', gte: 15 }, text: '15 Pfeilspitzen geschlagen' }],
    ['store_metal', 3, 'Erzkisten', 'Metalllager', 40, 600, [], { cond: { stat: 'made:copper', gte: 30 }, text: '30 Kupfer gefördert' }],
    ['store_barn', 3, 'Heuboden', 'Scheune', 40, 600, [], { cond: { stat: 'made:wool', gte: 20 }, text: '20 Wolle geschoren' }],
    ['store_gold', 4, 'Tresorbau', 'Schatzkammer', 300, 1200, [], { cond: { stat: 'made:gold', gte: 15 }, text: '15 Gold gewaschen' }],
    ['store_marble', 4, 'Steinhof', 'Marmorlager', 300, 1200, [], { cond: { stat: 'made:marble', gte: 30 }, text: '30 Marmor gebrochen' }],
    ['store_steel', 5, 'Stahlhalle', 'Stahllager', 6000, 1800, [], { cond: { stat: 'made:steel', gte: 20 }, text: '20 Stahl gekocht' }],
    ['store_magazine', 6, 'Pulvermagazin', 'Magazin', 2e4, 2400, [], { cond: { stat: 'made:paper', gte: 20 }, text: '20 Papier geschöpft' }],
    ['store_depot', 7, 'Fabriklager', 'Fabriklager', 8e4, 3000, [], { cond: { stat: 'made:steam', gte: 30 }, text: '30 Dampf erzeugt' }],
    ['store_tanks', 8, 'Tanklager', 'Tanklager', 3e5, 3600, [], { cond: { stat: 'made:oil', gte: 30 }, text: '30 Öl gefördert' }],
    ['store_clean', 9, 'Reinraumtechnik', 'Reinraum', 1.2e6, 4200, [], { cond: { stat: 'made:sand', gte: 50 }, text: '50 Sand gegraben' }],
  ];
  return list.map(([id, ring, name, store, knowledge, time, requires, eureka]) => ({
    id, category: 'r_storage', ring, name, icon: 'warehouse', knowledge, time,
    ...(requires.length ? { requires } : {}),
    desc: `Schaltet im Dorf unter Lagerung das ${store} frei.`,
    eureka,
    effects: [],
  }));
}

