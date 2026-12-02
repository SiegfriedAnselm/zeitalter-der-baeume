import type { CategoryDef } from '../engine/types';

export const categories: CategoryDef[] = [
  // Rohstoffe
  { id: 'wood', realm: 'resources', name: 'Holz', desc: 'Vom Setzling bis zur Platte', icon: 'tree', ring: 1, layout: 'chain' },
  // Wirtschaft
  { id: 'logistics', realm: 'economy', name: 'Logistik', desc: 'Globale Boni für alle Ketten', icon: 'economy', ring: 1, layout: 'list' },
];
