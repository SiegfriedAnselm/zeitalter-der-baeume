import type { ResourceDef, StorageGroupDef } from '../engine/types';

export const storageGroups: StorageGroupDef[] = [
  { id: 'forest', name: 'Wald' },
  { id: 'wood', name: 'Holzlager' },
  { id: 'granary', name: 'Kornspeicher' },
  { id: 'stone', name: 'Steinlager' },
  { id: 'metal', name: 'Metalllager' },
  { id: 'treasury', name: 'Schatzkammer' },
];

export const resources: ResourceDef[] = [
  // Holz
  { id: 'trees', name: 'Bäume', icon: 'tree', color: '#4f8a3c', baseCap: 40, storage: 'forest' },
  { id: 'logs', name: 'Stämme', icon: 'log', color: '#9a6a3a', baseCap: 50, storage: 'wood' },
  { id: 'planks', name: 'Bretter', icon: 'plank', color: '#c08a4a', baseCap: 50, storage: 'wood' },
  { id: 'plates', name: 'Platten', icon: 'plate', color: '#d9a866', baseCap: 50, storage: 'wood' },
  // Nahrung
  { id: 'food', name: 'Nahrung', icon: 'food', color: '#c9a227', baseCap: 80, storage: 'granary' },
  { id: 'grain', name: 'Getreide', icon: 'wheat', color: '#d8b552', baseCap: 80, storage: 'granary' },
  { id: 'flour', name: 'Mehl', icon: 'wheat', color: '#e6dcc0', baseCap: 80, storage: 'granary' },
  { id: 'bread', name: 'Brot', icon: 'food', color: '#b5793a', baseCap: 80, storage: 'granary' },
  // Stein
  { id: 'stone', name: 'Steine', icon: 'stone', color: '#8f8f8f', baseCap: 80, storage: 'stone' },
  { id: 'blocks', name: 'Quader', icon: 'wall', color: '#b0aca2', baseCap: 80, storage: 'stone' },
  // Bronze
  { id: 'copper', name: 'Kupfer', icon: 'copper', color: '#c46a3a', baseCap: 100, storage: 'metal' },
  { id: 'tin', name: 'Zinn', icon: 'tin', color: '#a7b0b5', baseCap: 100, storage: 'metal' },
  { id: 'bronze', name: 'Bronze', icon: 'bronze', color: '#b08d3c', baseCap: 100, storage: 'metal' },
  { id: 'tools', name: 'Werkzeuge', icon: 'hammer', color: '#9c8a6a', baseCap: 100, storage: 'metal' },
  // Eisen
  { id: 'ironOre', name: 'Eisenerz', icon: 'ore', color: '#8a5a4a', baseCap: 100, storage: 'metal' },
  { id: 'coal', name: 'Kohle', icon: 'coal', color: '#555555', baseCap: 100, storage: 'metal' },
  { id: 'iron', name: 'Eisen', icon: 'iron', color: '#7d8a96', baseCap: 100, storage: 'metal' },
  // Gold
  { id: 'gold', name: 'Gold', icon: 'gold', color: '#e0b43a', baseCap: 100, storage: 'treasury' },
  { id: 'coins', name: 'Münzen', icon: 'coin', color: '#d4a017', baseCap: 200, storage: 'treasury' },
  // Wissen (unbegrenzt)
  { id: 'knowledge', name: 'Wissen', icon: 'book', color: '#3a78c6' },
  // Ruhm aus Wellen (unbegrenzt) – bezahlt die Knoten des Helden
  { id: 'fame', name: 'Ruhm', icon: 'star', color: '#8b5bcb' },
];
