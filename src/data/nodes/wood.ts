import type { NodeDef } from '../../engine/types';

/** Holz-Kette (Referenzkette). */
export const woodNodes: NodeDef[] = [
  {
    id: 'forester', category: 'wood', name: 'Förster', icon: 'tree', firstFree: true, hireLabel: 'Einstellen',
    desc: 'Pflanzt Bäume am Waldrand.',
    effects: [{ type: 'produce', res: 'trees', perMin: 10 }],
    cost: { tiers: [{ trees: 8 }, { logs: 40 }] },
  },
];
