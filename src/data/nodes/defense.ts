import type { ChoiceDef, Cond, CostDef, NodeDef } from '../../engine/types';
import { combat } from '../combat';
import { tiered } from '../costs';
import { mapTowerRows, towerMapAngles } from '../map';
import { resources } from '../resources';

/**
 * Turmtypen (Runde 3, Phase 8: AS B.4): Der Typ-Knoten schaltet den Typ für die Turmplätze frei; seine Level und Stufen
 * heben die Werte aller Türme dieses Typs. Grundschaden je Zeitalter, Kosten aus den Rohstoffen ihres Zeitalters.
 */
const towerData: Record<string, { dps?: number; icon: string; desc: string; cost: CostDef; effects?: NodeDef['effects'] }> = {
  wood: { dps: 4, icon: 'tower', desc: 'Spitze Pfähle und Speerträger hinter der Palisade. Reiter laufen in die Spieße.', cost: { tiers: [{ logs: 20, stone: 10 }, { stonehammer: 6, blocks: 6 }, { bronze: 6, arrows: 12 }] } },
  sling: { dps: 6, icon: 'stone', desc: 'Schleuderer auf einem Holzgerüst – Steine prallen nicht ab.', cost: { tiers: [{ stone: 40, ropes: 6 }, { blocks: 10, bronze: 4 }, { iron: 8, blocks: 20 }] } },
  bow: { dps: 10, icon: 'bow', desc: 'Mehrere Schützen, große Reichweite.', cost: { tiers: [{ bronze: 20, planks: 30, arrows: 20 }, { iron: 8, coins: 4 }, { steel: 10, longbow: 10 }] } },
  stone: { icon: 'wall', desc: 'Ein Mauerturm aus Stein: macht keinen Schaden, aber die Mauer seiner Reihe hält länger.', cost: { tiers: [{ blocks: 30, stone: 60 }, { iron: 10, blocks: 40 }, { steel: 10, marble: 20 }] }, effects: [{ type: 'stat', key: 'tw.stone.wallHp', amount: 60 }] },
  ballista: { dps: 45, icon: 'bow', desc: 'Riesige Armbrust, durchschlägt Rüstung.', cost: tiered(4, 3), effects: [{ type: 'stat', key: 'tw.ballista.dps', amount: 45 }, { type: 'stat', key: 'tw.ballista.armorPen', amount: 0.3, growth: 0, tierFactor: 1 }] },
  // Runde 3, Phase 10: Torwache Stufe II mit Piken und Armbrüsten, Stufe III mit Hellebarden und Kürassen (REZEPTE)
  gate: { dps: 30, icon: 'sword', desc: 'Wachen mit Schwertern am Tor: halten die Gegner auf, die durchkommen wollen.', cost: { tiers: [tiered(4, 3).tiers[0], { ...tiered(5, 3).tiers[0], pikes: 10, crossbow: 6 }, { ...tiered(6, 3).tiers[0], halberd: 6, cuirass: 4 }] } },
  fire: { dps: 16, icon: 'fire', desc: 'Gießt brennendes Pech auf zwei Gegner zugleich.', cost: { tiers: [{ iron: 30, pitch: 20 }, { steel: 10, coins: 15 }] } },
  // Runde 3, Phase 10 (REZEPTE Epoche 5–6): Trebuchet aus Balken, Kanonenturm aus Kanonen, Wachturm mit Linsen
  trebuchet: { dps: 70, icon: 'stone', desc: 'Wirft Felsbrocken weit über das Feld. Trifft keine Fliegenden.', cost: { tiers: [{ beams: 30, ropes: 30, blocks: 30, iron: 10 }, { steel: 40, castiron: 20 }] } },
  cannon: { dps: 180, icon: 'bolt', desc: 'Donnernde Kanonen gegen Gruppen. Trifft keine Fliegenden.', cost: { tiers: [{ cannons: 3, blocks: 60, mortar: 30 }, { books: 30, castiron: 60 }] } },
  watch: { icon: 'target', desc: 'Ein hoher Turm mit Fernrohr: Getarnte Gegner werden für alle sichtbar.', cost: { tiers: [{ lens: 4, beams: 20, blocks: 30, bell: 2 }, { books: 20, glass: 30 }] }, effects: [{ type: 'stat', key: 'tw.watch.detect', amount: 10 }] },
  mg: { dps: 300, icon: 'target', desc: 'Dauerfeuer gegen ganze Linien. Flieger trifft es nur schlecht.', cost: tiered(7, 3) },
  mortar: { dps: 350, icon: 'target', desc: 'Steilfeuer auf viele Gegner. Trifft keine Fliegenden.', cost: { tiers: tiered(7, 3).tiers.map((t, i) => (i === 0 ? { ...t, cannons: 2 } : t)) } },
  breaker: { icon: 'shield', desc: 'Säure und Thermit fressen die Rüstung aller Gegner im Umkreis.', cost: tiered(7, 2), effects: [{ type: 'stat', key: 'tw.breaker.shred', amount: 0.03, growth: 0.5, tierFactor: 1.2 }] },
  flak: { dps: 700, icon: 'bolt', desc: 'Schießt nur in die Luft – dort aber verheerend.', cost: tiered(8, 3) },
  tesla: { dps: 900, icon: 'bolt', desc: 'Blitze springen von Gegner zu Gegner.', cost: tiered(8, 3) },
  frost: { icon: 'clock', desc: 'Kalter Nebel: Alle Gegner im Umkreis werden langsamer.', cost: tiered(8, 2), effects: [{ type: 'stat', key: 'tw.frost.slow', amount: 0.03, growth: 0.5, tierFactor: 1.2 }] },
  radar: { icon: 'target', desc: 'Sieht Getarnte im weiten Umkreis.', cost: tiered(8, 2), effects: [{ type: 'stat', key: 'tw.radar.detect', amount: 20 }] },
  laser: { dps: 3500, icon: 'star', desc: 'Ein Strahl, der alles durchschneidet.', cost: tiered(9, 3) },
  drone: { dps: 2500, icon: 'bolt', desc: 'Kampfdrohnen starten vom Turm und jagen alles, was kommt.', cost: tiered(9, 3) },
};

const ammoText = (t: (typeof combat.towers)[number]) =>
  t.ammo ? ` Munition je Turm und Welle: ${Object.entries(t.ammo).map(([r, v]) => `${v} ${resources.find((x) => x.id === r)?.name ?? r}`).join(', ')}.` : '';

const towerNodes: NodeDef[] = combat.towers.map((def) => {
  const t = towerData[def.id];
  const ring = def.ring ?? 1;
  return {
    id: def.node,
    category: 'def_towers',
    ring,
    name: def.name,
    icon: t.icon,
    hireLabel: 'Freischalten',
    desc:
      `${t.desc}${def.strong ? ` Stark gegen: ${def.strong}.` : ''}${def.weak ? ` Schwach gegen: ${def.weak}.` : ''}` +
      `${def.range > 0 ? ` Reichweite ${def.range} m.` : ''}${ammoText(def)} Gebaut wird er auf den Turmplätzen (Kern, Stadt, Ring).`,
    // Die Palisade mit Speerstellung gibt es von Anfang an (Startknoten, Level 1)
    unlock: def.id === 'wood' ? undefined : { age: ring },
    hint: `Neuer Turmtyp in Epoche ${ring}.`,
    discoverText: def.id === 'wood' ? undefined : `Ein neuer Turmtyp ist möglich: ${def.name}. Rüste Turmplätze um oder baue neue.`,
    effects: t.effects ?? [{ type: 'stat', key: `tw.${def.id}.dps`, amount: t.dps! }],
    cost: t.cost,
  };
});

/** Runde 3, Phase 8 (Spieler, Phase 0b): Langbögen – Upgrade des Bogenturms ab Epoche 5. */
const longbow: NodeDef = {
  id: 'tw_bow_long', category: 'def_towers', ring: 5, name: 'Langbögen', icon: 'bow', maxTier: 1, after: 'tw_bow',
  desc: 'Eibenholz und lange Sehnen: Alle Bogentürme schießen weiter und härter.',
  unlock: { node: 'tw_bow' },
  hint: 'Erst Bogentürme, dann Langbögen (Mittelalter).',
  discoverText: 'Langbögen machen die Bogentürme wieder stark.',
  effects: [
    { type: 'stat', key: 'tw.bow.range', amount: 15, growth: 0, tierFactor: 1 },
    { type: 'stat', key: 'tw.bow.dps%', amount: 0.15, growth: 1, tierFactor: 1 },
  ],
  cost: { tiers: [{ longbow: 20, planks: 100, steel: 10 }] },
};

// ---------------------------------------------------------------- Festung: Mauern und Turmplätze (Runde 3, Phase 8)
// Epoche je Turmplatz (PROJEKTWISSEN B.8): E1 Türme 1–3, E2 4–6, E3 7–8 und die mittlere Mauer, E4 Stadt 1–6, E5 Stadt
// 7–12, E6 äußere Mauer und Ring 1–8, E7 Ring 9–16. Die Plätze stehen in Bau-Reihenfolge (Wellenseite, gegenüber,
// Seiten, Diagonalen; `towerAngles`), stehen aber neben den Toren (`towerMapAngles`, Phase 6.5.5).
const slotEpochs: Record<string, number[]> = {
  kern: [1, 1, 1, 2, 2, 2, 3, 3],
  stadt: [4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5],
  ring: [6, 6, 6, 6, 6, 6, 6, 6, 7, 7, 7, 7, 7, 7, 7, 7],
};
const slotBase: Record<number, Record<string, number>> = {
  1: { logs: 30, stone: 15 },
  2: { planks: 20, stone: 30 },
  3: { blocks: 20, bronze: 6 },
  4: { blocks: 40, iron: 10 },
  5: { marble: 30, steel: 8 },
  6: { steel: 20, blocks: 80 },
  7: { steel: 35, goods: 8 },
};
const rowName: Record<string, string> = { kern: 'Kern', stadt: 'Stadt', ring: 'Ring' };
const rowWall: Record<string, string> = { kern: 'd_wall', stadt: 'd_wall2', ring: 'd_wall3' };
const SIDES = ['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'];
const sideOf = (a: number) => SIDES[Math.round((((a % 360) + 360) % 360) / 45) % 8];

const slotNodes: NodeDef[] = mapTowerRows.flatMap((row) => {
  const angles = towerMapAngles(row);
  return angles.map((a, i): NodeDef => {
    const n = i + 1;
    const id = `tp_${row.ring}_${n}`;
    const ring = slotEpochs[row.ring][i];
    const k = slotEpochs[row.ring].slice(0, i).filter((e) => e === ring).length;
    const base = Object.fromEntries(Object.entries(slotBase[ring]).map(([r, v]) => [r, Math.round(v * (1 + 0.3 * k))]));
    const prev = n > 1 ? `tp_${row.ring}_${n - 1}` : undefined;
    // Turm 1 jeder Reihe braucht die Mauer seiner Reihe; jeder weitere Turm den vorigen auf Level 2 (erst ausbauen,
    // dann verbreitern – sonst frisst die Festung in der Urzeit das Holz für die Lager)
    const unlock: Cond = prev ? { node: prev, level: 2 } : row.ring === 'kern' ? { node: 'd_wall' } : { node: rowWall[row.ring] };
    return {
      id,
      category: `def_${row.ring}`,
      ring,
      name: `Turm ${n}`,
      icon: 'tower',
      hireLabel: 'Bauen',
      maxTier: 1,
      after: prev ?? (row.ring === 'kern' ? undefined : rowWall[row.ring]),
      towerSlot: { row: row.ring, index: n },
      desc: `Turmplatz ${n} im ${rowName[row.ring]}, Richtung ${sideOf(a)}. Jeder Turm wird einzeln gebaut und gelevelt; Typ und Spezialisierung (ab Level 3) wählst du hier.`,
      unlock,
      hint: prev ? `Erst Turm ${n - 1} im ${rowName[row.ring]} auf Level 2 bringen.` : row.ring === 'kern' ? 'Erst eine Palisade errichten.' : `Erst die Mauer der Reihe „${rowName[row.ring]}“ bauen.`,
      discoverText: `Ein neuer Turmplatz: Turm ${n} im ${rowName[row.ring]} (${sideOf(a)}).`,
      // Stärke des Turms je Level (×0,6 … ×2,6 der Werte seines Typs)
      effects: [{ type: 'stat', key: `slot.${id}`, amount: 0.6, growth: 0.5, tierFactor: 1 }],
      cost: { tiers: [base] },
    };
  });
});

const wallTiers = ['Palisade', 'Erdwall', 'Steinmauer', 'Burgmauer', 'Festungsmauer', 'Bastion', 'Sternschanze', 'Bunker', 'Kraftfeld', 'Bannkreis'];

export const defenseChoices: ChoiceDef[] = [];

/**
 * Runde 3, Phase 9 (DE „Aufklärung“): Stufen 1–10, je Stufe ein levelbarer Knoten mit laufender Versorgung (Menge je
 * Minute). Stufe k braucht Stufe k−1 auf Level 2. Seit Phase 10 brauchen die Reiter Hafer (Pferd + Linse stecken in
 * den Baukosten, `scoutCost`); Gas und Akkus kommen erst mit späteren Phasen – bis dahin stehen dort vorhandene Güter
 * (ENTSCHEIDUNGEN.md, Phase 9/10).
 */
const scoutStages: Array<[number, string, string, number, Record<string, number>, string, string]> = [
  [1, 'sc_post', 'Wachposten', 1, { food: 0.3 }, 'Ein Posten am Waldrand zählt grob, wie viele kommen.', '„15–30 Gegner“'],
  [2, 'sc_scouts', 'Späher', 3, { saltmeat: 0.3 }, 'Späher mit Pökelfleisch im Gepäck schleichen näher heran.', '„15–25 Gegner“'],
  [3, 'sc_signal', 'Signalfeuer', 4, { logs: 1 }, 'Eine Kette von Signalfeuern meldet die Gegner früh.', '„18 ± 3 Gegner“'],
  [4, 'sc_riders', 'Berittene Kundschafter', 5, { oats: 0.5 }, 'Reiter folgen dem Heer tagelang.', 'dazu, welche Gegner vor allem kommen'],
  [5, 'sc_spyglass', 'Wachturm mit Fernrohr', 6, { books: 0.1 }, 'Ein Fernrohr zeigt die Gegner von Weitem.', 'Anteile je Gegnerklasse'],
  [6, 'sc_balloon', 'Ballon und Telegraf', 7, { coal: 0.5 }, 'Aus dem Ballon sieht man das ganze Heer, der Telegraf meldet es sofort.', 'geschätzte Zahl je Gegnertyp'],
  [7, 'sc_radar', 'Radar', 8, { power: 1 }, 'Radar zeigt die Welle genau, auch Getarnte.', 'genaue Zusammensetzung, Werte, Boss, Prognose'],
  [8, 'sc_drones', 'Aufklärungsdrohnen', 9, { power: 2, chips: 0.05 }, 'Drohnen folgen jeder Gruppe.', 'Richtung und Ankunft je Gruppe'],
  [9, 'sc_satellite', 'Satellit', 9, { fuel: 0.5 }, 'Aus dem All sieht man schon die nächsten Heere.', 'die nächsten drei Wellen'],
  [10, 'sc_orb', 'Seherkugel', 9, { faith: 0.5 }, 'Die Seherkugel zeigt, was kein Auge sieht.', 'magische Gegner, Trugbilder'],
];
/** Runde 3, Phase 10: Pferde für die Kundschafter (Stufe 4), Linsen für das Fernrohr (Stufe 5) – nur auf Stufe I. */
const scoutExtra: Record<number, Record<string, number>> = { 4: { horse: 4 }, 5: { lens: 4 } };
const scoutCost = (stage: number, ring: number): CostDef => {
  const c = tiered(ring, 0.4 + 0.1 * stage);
  const x = scoutExtra[stage];
  return x ? { tiers: c.tiers.map((t, i) => (i === 0 ? { ...t, ...x } : t)) } : c;
};
const scoutNodes: NodeDef[] = scoutStages.map(([stage, id, name, ring, upkeep, flavor, shows], i): NodeDef => {
  const prev = i > 0 ? scoutStages[i - 1] : undefined;
  return {
    id, category: 'def_scout', ring, name, icon: stage >= 7 ? 'bolt' : stage >= 4 ? 'target' : 'bow', hireLabel: 'Einrichten',
    maxTier: 1,
    scout: { stage, upkeep },
    desc: `Aufklärung Stufe ${stage}: ${shows}. ${flavor} ${stage < 7 ? 'Bis Stufe 6 sind alle Angaben Schätzungen – höhere Level machen die Spanne enger.' : 'Genaue Angaben.'}`,
    ...(prev ? { unlock: { node: prev[1], level: 2 }, hint: `Erst ${prev[2]} auf Level 2.`, discoverText: `Neue Aufklärungsstufe ${stage}: ${name}.` } : {}),
    effects: [],
    cost: scoutCost(stage, ring),
  };
});

export const defenseNodes: NodeDef[] = [
  // ---------------------------------------------------------------- Mauern
  {
    id: 'd_wall', category: 'def_kern', name: 'Mauer', icon: 'wall', hireLabel: 'Errichten', fortWall: { row: 'kern' },
    desc: 'Die innere Mauer um den Kern. Hält die Gegner auf; fällt die letzte Mauer, wird geplündert.',
    tierNames: wallTiers,
    effects: [{ type: 'stat', key: 'wall.hp', amount: 150 }],
    // Ab Level 2 Seile zum Binden der Pfähle – Level 1 geht vor der ersten Welle ohne Seile.
    cost: { tiers: [{ logs: 25, ropes: 2 }, { blocks: 10, planks: 10 }, { bronze: 10, blocks: 15 }] },
  },
  // Runde 3, Phase 8: mittlere Mauer (erst, wenn alle 8 inneren Türme stehen) und äußere Mauer (alle 12 Türme der Stadt)
  {
    id: 'd_wall2', category: 'def_stadt', ring: 3, name: 'Mittlere Mauer', icon: 'wall', hireLabel: 'Errichten', fortWall: { row: 'stadt' },
    desc: 'Schützt die Stadt mit Werkstätten und Lagern. Gegner müssen erst diese Mauer brechen, bevor sie zur inneren kommen.',
    tierNames: ['Palisade', 'Steinmauer', 'Burgmauer', 'Festungsmauer', 'Bastion', 'Bunker', 'Kraftfeld'],
    unlock: { node: 'tp_kern_8' },
    hint: 'Erst alle 8 Türme im Kern bauen.',
    discoverText: 'Alle Türme im Kern stehen – jetzt kann eine zweite Mauer um die Stadt entstehen.',
    effects: [{ type: 'stat', key: 'wall2.hp', amount: 14000 }],
    cost: { tiers: [{ logs: 300, blocks: 40 }, { blocks: 120, iron: 20 }, { marble: 60, steel: 20 }] },
  },
  {
    id: 'd_wall3', category: 'def_ring', ring: 6, name: 'Äußere Mauer', icon: 'wall', hireLabel: 'Errichten', fortWall: { row: 'ring' },
    desc: 'Umschließt auch die Felder, Minen und Wälder des äußeren Rings – sie liegen dann nicht mehr ungeschützt draußen.',
    tierNames: ['Festungsmauer', 'Sternschanze', 'Bunker', 'Kraftfeld'],
    unlock: { node: 'tp_stadt_12' },
    hint: 'Erst alle 12 Türme der Stadt bauen.',
    discoverText: 'Die Stadt ist voll befestigt – jetzt kann eine Mauer um den äußeren Ring entstehen.',
    effects: [{ type: 'stat', key: 'wall3.hp', amount: 3.7e7 }],
    cost: tiered(6, 4),
  },
  {
    id: 'd_repair', category: 'def_walls', name: 'Ausbesserung', icon: 'hammer',
    desc: 'Flickt die Mauern während des Kampfes und bessert sie zwischen den Wellen langsam aus.',
    unlock: { node: 'd_wall' },
    effects: [{ type: 'stat', key: 'wall.repair', amount: 3 }],
    cost: { tiers: [{ logs: 20, food: 20 }, { stonehammer: 5, food: 40 }, { iron: 8, food: 90 }] },
  },
  {
    id: 'd_crenel', category: 'def_walls', name: 'Zinnen', icon: 'tower',
    desc: '+10 % Schaden aller Türme je Level.',
    unlock: { node: 'tp_kern_1', level: 2 },
    hint: 'Erst Turm 1 auf Level 2 bringen.',
    effects: [{ type: 'stat', key: 'tower%', amount: 0.1, growth: 1 }],
    cost: { tiers: [{ stone: 40, logs: 20 }, { blocks: 15, planks: 10 }, { bronze: 12, chisel: 5 }] },
  },
  {
    id: 'd_bell', category: 'def_walls', name: 'Wachglocke', icon: 'wave', hireLabel: 'Aufhängen', maxLevel: 1, maxTier: 1,
    desc: 'Läutet, sobald die nächste Welle naht: Wellen starten automatisch nach der Pause. Nach einer Niederlage hält sie an.',
    unlock: { stat: 'waves.won', gte: 5 },
    hint: 'Nach fünf gewonnenen Wellen weiß das Dorf, wann der Feind kommt.',
    discoverText: 'Ein Wächter schlägt eine Glocke vor: Dann muss niemand mehr Wellen ausrufen.',
    effects: [{ type: 'stat', key: 'waves.auto', amount: 1, growth: 0, tierFactor: 1 }],
    cost: { tiers: [{ logs: 60, stone: 40 }] },
  },
  {
    id: 'd_feast', category: 'def_walls', name: 'Siegesfeier', icon: 'star',
    desc: '+10 % Ruhm aus Wellen je Level.',
    unlock: { stat: 'waves.won', gte: 10 },
    hint: 'Wer oft siegt, sollte feiern.',
    effects: [{ type: 'stat', key: 'fame%', amount: 0.1, growth: 1 }],
    cost: { tiers: [{ food: 80, logs: 40 }, { food: 120, planks: 30 }, { food: 240, sickle: 8, cloth: 6 }] },
  },
  // ---------------------------------------------------------------- Turmtypen und Turmplätze (Runde 3, Phase 8)
  ...towerNodes,
  longbow,
  ...slotNodes,
  // ---------------------------------------------------------------- Aufklärung (Runde 3, Phase 9: Stufen nach DE)
  ...scoutNodes,
  // ---------------------------------------------------------------- Fallen
  {
    id: 'trap_pits', category: 'def_traps', name: 'Gruben', icon: 'trap',
    desc: 'Verdeckte Gruben vor der Mauer: Gegner am Boden werden langsamer.',
    effects: [{ type: 'stat', key: 'trap.slow%', amount: 0.1, growth: 0.5, tierFactor: 1.25 }],
    cost: { tiers: [{ logs: 15, food: 10 }, { diggingstick: 5, logs: 40 }, { iron: 6 }] },
  },
  {
    id: 'trap_spikes', category: 'def_traps', name: 'Fußangeln', icon: 'trap',
    desc: 'Spitze Hölzer verletzen alle Gegner am Boden, die näher als 25 m kommen.',
    unlock: { node: 'trap_pits' },
    effects: [{ type: 'stat', key: 'trap.dps', amount: 1.5 }],
    cost: { tiers: [{ logs: 20, stone: 20 }, { planks: 15, blocks: 6 }, { bronze: 8, coal: 8 }] },
  },
  {
    id: 'trap_pitch', category: 'def_traps', name: 'Pech', icon: 'fire', ring: 2,
    desc: 'Brennendes Pech auf dem Boden – viel Schaden auf nahe Gegner.',
    unlock: { age: 2 },
    hint: 'Aus Holzkohle lässt sich Pech kochen (Jungsteinzeit).',
    effects: [{ type: 'stat', key: 'trap.dps', amount: 6 }],
    cost: { tiers: [{ coal: 15, logs: 40 }, { bronze: 10, coal: 20 }, { iron: 25, coins: 10 }] },
  },
  {
    id: 'trap_mines', category: 'def_traps', name: 'Minen', icon: 'bolt', ring: 7,
    desc: 'Sprengsätze im Boden.',
    unlock: { age: 7 },
    hint: 'Erst in der Industrialisierung.',
    effects: [{ type: 'stat', key: 'trap.dps', amount: 400 }],
    cost: tiered(7, 2),
  },
];
