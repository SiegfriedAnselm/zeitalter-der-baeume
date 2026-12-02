import type { CategoryDef } from '../engine/types';

export const categories: CategoryDef[] = [
  // Rohstoffe (Reihenfolge = Platz im Kreis)
  { id: 'wood', realm: 'resources', name: 'Holz', desc: 'Vom Setzling bis zur Platte', icon: 'tree', ring: 1, layout: 'chain' },
  {
    id: 'food', realm: 'resources', name: 'Nahrung', desc: 'Sammeln, jagen, anbauen, backen', icon: 'food', ring: 1, layout: 'chain',
    unlock: { any: [{ node: 'woodstore' }, { stat: 'made:planks', gte: 10 }] },
    hint: 'Wer schwer arbeitet, bekommt Hunger.',
    discoverText: 'Die Arbeiter murren: Wer den ganzen Tag sägt, braucht etwas zu essen. Nahrung wird wichtig.',
  },
  {
    id: 'stone', realm: 'resources', name: 'Stein', desc: 'Lose Steine, Fels und Quader', icon: 'stone', ring: 1, layout: 'chain',
    unlock: { stat: 'made:food', gte: 25 },
    hint: 'Holz brennt. Etwas Festeres wäre gut.',
    discoverText: 'Satte Arbeiter haben Ideen: Mit Steinen ließe sich fester bauen.',
  },
  { id: 'bronze', realm: 'resources', name: 'Bronze', desc: 'Kupfer und Zinn werden Bronze', icon: 'bronze', ring: 2, layout: 'chain' },
  { id: 'lore', realm: 'resources', name: 'Gelehrsamkeit', desc: 'Geschichten, Schrift, Bibliotheken', icon: 'book', ring: 2, layout: 'chain' },
  { id: 'iron', realm: 'resources', name: 'Eisen', desc: 'Erz, Kohle und heiße Öfen', icon: 'iron', ring: 3, layout: 'chain' },
  { id: 'gold', realm: 'resources', name: 'Gold', desc: 'Waschen, graben, prägen', icon: 'gold', ring: 3, layout: 'chain' },
  // Wirtschaft
  { id: 'logistics', realm: 'economy', name: 'Logistik', desc: 'Globale Boni für alle Ketten', icon: 'economy', ring: 1, layout: 'list' },
];
