import type { BarGroupDef } from '../engine/types';

/**
 * Runde 3, Phase 2.6 (Plan 2.8): Rohstoff-Leiste mit festen Gruppen. Eine Gruppe erscheint mit ihrem ersten bekannten
 * Gut, leuchtet, wenn darin etwas voll oder leer ist, und klappt beim Antippen ihre Güter auf. Jedes Gut der Leiste
 * (außer den Nahrungs-Sorten, die im Blatt „Nahrung“ stehen) gehört zu genau einer Gruppe (validate.ts).
 * Reihenfolge = Reihenfolge in der Leiste.
 */
export const barGroups: BarGroupDef[] = [
  { id: 'wood', name: 'Holz', icon: 'log', color: '#9b6a3c', res: ['trees', 'logs', 'bark', 'planks', 'plates', 'ash', 'potash', 'glue', 'beams', 'pitch'] },
  { id: 'food', name: 'Nahrung', icon: 'food', color: '#c9a227', res: ['food', 'water', 'salt', 'flour', 'spoiled', 'fur', 'bones'] },
  { id: 'stone', name: 'Stein & Erden', icon: 'stone', color: '#8b8f96', res: ['stone', 'flint', 'blocks', 'clay', 'bricks', 'marble', 'lime', 'sand', 'mortar', 'glass'] },
  { id: 'reed', name: 'Schilf', icon: 'wheat', color: '#7a9a4a', res: ['reed', 'fibers', 'ropes'] },
  {
    id: 'workshop', name: 'Werkstatt', icon: 'hammer', color: '#a88b62',
    res: ['stonehammer', 'huntspear', 'stoneaxe', 'diggingstick', 'scraper', 'chisel', 'sickle', 'shears', 'bellows', 'saw', 'pickaxe', 'tongs', 'plow', 'cart', 'pots', 'bonespear', 'bronzespear', 'arrowheads', 'arrows', 'bows', 'armor', 'swords', 'steeltool', 'lens', 'chainmail', 'longbow', 'crossbow', 'pikes', 'musket', 'musketballs', 'halberd', 'cuirass', 'cannons', 'cannonballs'],
  },
  { id: 'textile', name: 'Tiere & Stoffe', icon: 'cloth', color: '#b58fc4', res: ['oxen', 'horse', 'manure', 'chaff', 'wool', 'cloth', 'fulledcloth', 'dyeplants', 'dyedcloth', 'flax', 'linen', 'feathers', 'leather'] },
  { id: 'metal', name: 'Erze & Metall', icon: 'ore', color: '#c27a3a', res: ['copper', 'tin', 'bronze', 'slag', 'ironOre', 'coal', 'pigIron', 'iron', 'nails', 'leadOre', 'lead', 'leadpipe', 'road', 'steel', 'hardcoal', 'castiron', 'bell', 'gold', 'coins'] },
  { id: 'print', name: 'Papier & Pulver', icon: 'book', color: '#9a8a6a', res: ['paper', 'ink', 'books', 'saltpeter', 'sulfur', 'gunpowder'] },
  { id: 'industry', name: 'Industrie', icon: 'gear', color: '#6a7a8a', res: ['steam', 'goods', 'oil', 'fuel', 'power', 'silicon', 'chips'] },
  { id: 'lore', name: 'Wissen & Ruhm', icon: 'book', color: '#4a7ac0', small: true, res: ['knowledge', 'fame', 'faith', 'culture', 'legacy'] },
];
