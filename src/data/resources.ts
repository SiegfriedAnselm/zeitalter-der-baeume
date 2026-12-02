import type { ResourceDef, StorageGroupDef } from '../engine/types';

export const storageGroups: StorageGroupDef[] = [
  { id: 'forest', name: 'Wald' },
  { id: 'wood', name: 'Holzlager' },
];

export const resources: ResourceDef[] = [
  // Holz-Kette
  { id: 'trees', name: 'Bäume', icon: 'tree', color: '#4f8a3c', baseCap: 40, storage: 'forest' },
  { id: 'logs', name: 'Stämme', icon: 'log', color: '#9a6a3a', baseCap: 50, storage: 'wood' },
  { id: 'planks', name: 'Bretter', icon: 'plank', color: '#c08a4a', baseCap: 50, storage: 'wood' },
  { id: 'plates', name: 'Platten', icon: 'plate', color: '#d9a866', baseCap: 50, storage: 'wood' },
];
