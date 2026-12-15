import type { NodeDef } from '../../engine/types';
import { bootstrap, tiered } from '../costs';

/**
 * Rohstoff-Ketten der Zeitalter 4–9 (grob, aber spielbar). Jede Kette:
 * Gewinnung → Verarbeitung → Lager. Erste Gebäude kosten Rohstoffe des Vorzeitalters.
 */
// Runde 3, Phase 2.9: Lager stehen im Dorf-Ast Lagerung und werden von einem Punkt im Forschungszweig Lagerung freigeschaltet
const store = (id: string, category: string, name: string, group: string, ring: number, amount: number, firstNode: string, research: string): NodeDef => ({
  id, category, name, icon: 'warehouse', hireLabel: 'Bauen', ring,
  desc: `+${amount} Platz im ${name} je Level.`,
  unlock: { flag: 'research:' + research },
  tease: { node: firstNode },
  hint: `Erforsche im Wissen unter Lagerung das ${name}.`,
  effects: [{ type: 'storage', group, amount }],
  cost: bootstrap(ring, 2),
});

export const laterNodes: NodeDef[] = [
  // ---------------------------------------------------------------- Eisenzeit (Antike): Marmor
  {
    id: 'marblequarry', category: 'marble', name: 'Marmorbruch', icon: 'stone', hireLabel: 'Aufschlagen', ring: 4,
    desc: 'Weißer Stein für Tempel und Säulen.',
    effects: [{ type: 'produce', res: 'marble', perMin: 8 }],
    cost: bootstrap(4, 2),
  },
  {
    id: 'polisher', category: 'marble', name: 'Steinschleiferei', icon: 'gear', hireLabel: 'Bauen', ring: 4,
    desc: 'Poliert Quader mit Marmorstaub: aus 2 Quadern werden 3 Marmor.',
    unlock: { stat: 'made:marble', gte: 50 },
    hint: 'Marmorstaub fällt überall an …',
    effects: [{ type: 'convert', input: { blocks: 2 }, output: { marble: 3 }, perMin: 3 }],
    cost: tiered(4, 1.5),
  },
  store('marblestore', 'st_raw', 'Marmorlager', 'marbleyard', 4, 200, 'marblequarry', 'store_marble'),
  // Runde 3, Phase 10: Stahl, Kohle, Papier, Druck und Pulver stehen jetzt in nodes/medieval.ts (volle Ketten der Epochen 5–6)
  store('steelstore', 'st_goods', 'Stahllager', 'steelyard', 5, 200, 'steelworks', 'store_steel'),
  store('magazinestore', 'st_late', 'Magazin', 'magazine', 6, 200, 'papermill', 'store_magazine'),
  // ---------------------------------------------------------------- Industrie: Dampf und Waren
  {
    id: 'steamengine', category: 'industry', name: 'Dampfmaschine', icon: 'wave', hireLabel: 'Bauen', ring: 7,
    desc: '3 Kohle → 3 Dampf.',
    effects: [{ type: 'convert', input: { coal: 3 }, output: { steam: 3 }, perMin: 8 }],
    cost: bootstrap(7, 2),
  },
  {
    id: 'factory', category: 'industry', name: 'Fabrik', icon: 'gear', hireLabel: 'Bauen', ring: 7,
    desc: '1 Stahl + 2 Dampf → 1 Ware.',
    unlock: { stat: 'made:steam', gte: 30 },
    hint: 'Dampf könnte Maschinen antreiben …',
    effects: [{ type: 'convert', input: { steel: 1, steam: 2 }, output: { goods: 1 }, perMin: 5 }],
    cost: bootstrap(7, 2.5),
  },
  {
    id: 'conveyor', category: 'industry', name: 'Förderbänder', icon: 'bolt', hireLabel: 'Verlegen', ring: 7,
    desc: '+10 % Produktion aller Ketten je Level.',
    unlock: { node: 'factory' },
    effects: [{ type: 'stat', key: 'prod%:*', amount: 0.1, growth: 1 }],
    cost: tiered(7, 2),
  },
  store('depotstore', 'st_late', 'Fabriklager', 'depot', 7, 300, 'steamengine', 'store_depot'),
  // ---------------------------------------------------------------- Moderne: Öl und Strom
  {
    id: 'oilrig', category: 'oil', name: 'Bohrturm', icon: 'tower', hireLabel: 'Bohren', ring: 8,
    desc: 'Fördert Öl.',
    effects: [{ type: 'produce', res: 'oil', perMin: 12 }],
    cost: bootstrap(8, 2),
  },
  {
    id: 'refinery', category: 'oil', name: 'Raffinerie', icon: 'fire', hireLabel: 'Bauen', ring: 8,
    desc: '2 Öl → 1 Treibstoff.',
    unlock: { stat: 'made:oil', gte: 30 },
    hint: 'Rohöl lässt sich veredeln.',
    effects: [{ type: 'convert', input: { oil: 2 }, output: { fuel: 1 }, perMin: 4.5 }],
    cost: bootstrap(8, 2.5),
  },
  {
    id: 'powerplant', category: 'oil', name: 'Kraftwerk', icon: 'bolt', hireLabel: 'Bauen', ring: 8,
    desc: '1 Treibstoff → 4 Strom.',
    unlock: { stat: 'made:fuel', gte: 20 },
    hint: 'Treibstoff könnte Turbinen drehen.',
    effects: [{ type: 'convert', input: { fuel: 1 }, output: { power: 4 }, perMin: 3 }],
    cost: tiered(8, 1.5),
  },
  store('tankstore', 'st_late', 'Tanklager', 'tanks', 8, 400, 'oilrig', 'store_tanks'),
  // ---------------------------------------------------------------- Zukunft: Silizium und Fusion
  {
    id: 'siliconworks', category: 'future', name: 'Siliziumwerk', icon: 'ore', hireLabel: 'Bauen', ring: 9,
    desc: '3 Sand + 1 Strom → 1 Silizium.',
    // Runde 3, Phase 10: Sand gibt es schon ab dem Mittelalter – das Siliziumwerk ist jetzt das erste Glied der Zukunft
    unlock: { age: 9 },
    hint: 'Sand schmilzt bei großer Hitze … (Zukunft)',
    effects: [{ type: 'convert', input: { sand: 3, power: 1 }, output: { silicon: 1 }, perMin: 5 }],
    cost: bootstrap(9, 2.5),
  },
  {
    id: 'chipfab', category: 'future', name: 'Chipfabrik', icon: 'gear', hireLabel: 'Bauen', ring: 9,
    desc: '1 Silizium + 2 Strom → 1 Chip.',
    unlock: { stat: 'made:silicon', gte: 20 },
    hint: 'Silizium – daraus lassen sich Schaltkreise ätzen.',
    effects: [{ type: 'convert', input: { silicon: 1, power: 2 }, output: { chips: 1 }, perMin: 4 }],
    cost: bootstrap(9, 3),
  },
  {
    id: 'fusion', category: 'future', name: 'Fusionsreaktor', icon: 'sun', hireLabel: 'Zünden', ring: 9,
    desc: 'Eine kleine Sonne: sehr viel Strom.',
    unlock: { node: 'chipfab' },
    effects: [{ type: 'produce', res: 'power', perMin: 40 }],
    cost: tiered(9, 2),
  },
  store('cleanstore', 'st_late', 'Reinraum', 'cleanroom', 9, 500, 'sandpit', 'store_clean'),
];
