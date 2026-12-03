import type { ResourceDef, StorageGroupDef } from '../engine/types';

export const storageGroups: StorageGroupDef[] = [
  { id: 'forest', name: 'Wald' },
  { id: 'wood', name: 'Holzlager' },
  { id: 'granary', name: 'Nahrungslager' },
  { id: 'barn', name: 'Scheune' },
  { id: 'reedshed', name: 'Schilfschuppen' },
  { id: 'armory', name: 'Zeughaus' },
  { id: 'stone', name: 'Steinlager' },
  { id: 'metal', name: 'Metalllager' },
  { id: 'treasury', name: 'Schatzkammer' },
  { id: 'marbleyard', name: 'Marmorlager' },
  { id: 'steelyard', name: 'Stahllager' },
  { id: 'magazine', name: 'Magazin' },
  { id: 'depot', name: 'Fabriklager' },
  { id: 'tanks', name: 'Tanklager' },
  { id: 'cleanroom', name: 'Reinraum' },
];

export const resources: ResourceDef[] = [
  // Holz
  { id: 'trees', name: 'Bäume', icon: 'tree', color: '#4f8a3c', baseCap: 40, storage: 'forest', reserve: 10 },
  { id: 'logs', name: 'Stämme', icon: 'log', color: '#9a6a3a', baseCap: 70, storage: 'wood', raw: true },
  { id: 'planks', name: 'Bretter', icon: 'plank', color: '#c08a4a', baseCap: 50, storage: 'wood' },
  { id: 'plates', name: 'Platten', icon: 'plate', color: '#d9a866', baseCap: 50, storage: 'wood' },
  // Schilf (Epoche 1)
  { id: 'reed', name: 'Schilf', icon: 'wheat', color: '#a8b45a', baseCap: 60, storage: 'reedshed', raw: true },
  { id: 'ropes', name: 'Seile', icon: 'resources', color: '#b89a64', baseCap: 40, storage: 'reedshed' },
  // Gegenstände (Waffenkammer, Lager: Zeughaus). Ausrüstung hat Sockel für Edelsteine (befüllt ab Phase 6).
  { id: 'arrowheads', item: true, name: 'Pfeilspitzen', icon: 'target', color: '#9a9a9a', baseCap: 60, storage: 'armory' },
  { id: 'arrows', item: true, name: 'Pfeile', icon: 'bow', color: '#b07a4a', baseCap: 60, storage: 'armory' },
  { id: 'bows', item: true, name: 'Bögen', icon: 'bow', color: '#8a5a2a', baseCap: 30, storage: 'armory', sockets: 1 },
  { id: 'armor', item: true, name: 'Rüstungen', icon: 'shield', color: '#7a6a5a', baseCap: 30, storage: 'armory', sockets: 2 },
  { id: 'swords', item: true, name: 'Schwerter', icon: 'sword', color: '#a0aab4', baseCap: 30, storage: 'armory', sockets: 2 },
  // Nahrung
  { id: 'food', name: 'Nahrung', icon: 'food', color: '#c9a227', baseCap: 80, storage: 'granary', raw: true },
  // Tiere (Weide, ab Bronzezeit) – Wolle, Stoff, Federn und Leder kommen nur von Tieren
  { id: 'wool', name: 'Wolle', icon: 'sheep', color: '#e8e0cf', baseCap: 60, storage: 'barn', raw: true, reserve: 10 },
  { id: 'cloth', name: 'Stoff', icon: 'cloth', color: '#7a8fb0', baseCap: 60, storage: 'barn' },
  { id: 'feathers', name: 'Federn', icon: 'feather', color: '#d6d2c4', baseCap: 60, storage: 'barn', raw: true },
  { id: 'leather', name: 'Leder', icon: 'hide', color: '#8a5a32', baseCap: 60, storage: 'barn', raw: true },
  // Stein
  { id: 'stone', name: 'Steine', icon: 'stone', color: '#8f8f8f', baseCap: 80, storage: 'stone', raw: true },
  { id: 'blocks', name: 'Quader', icon: 'wall', color: '#b0aca2', baseCap: 80, storage: 'stone' },
  // Bronze
  { id: 'copper', name: 'Kupfer', icon: 'copper', color: '#c46a3a', baseCap: 100, storage: 'metal', raw: true },
  { id: 'tin', name: 'Zinn', icon: 'tin', color: '#a7b0b5', baseCap: 100, storage: 'metal', raw: true },
  { id: 'bronze', name: 'Bronze', icon: 'bronze', color: '#b08d3c', baseCap: 100, storage: 'metal' },
  { id: 'tools', name: 'Werkzeuge', icon: 'hammer', color: '#9c8a6a', baseCap: 100, storage: 'metal' },
  // Eisen
  { id: 'ironOre', name: 'Eisenerz', icon: 'ore', color: '#8a5a4a', baseCap: 100, storage: 'metal', raw: true },
  { id: 'coal', name: 'Kohle', icon: 'coal', color: '#555555', baseCap: 100, storage: 'metal' },
  { id: 'iron', name: 'Eisen', icon: 'iron', color: '#7d8a96', baseCap: 100, storage: 'metal' },
  // Gold
  { id: 'gold', name: 'Gold', icon: 'gold', color: '#e0b43a', baseCap: 100, storage: 'treasury', raw: true },
  { id: 'coins', name: 'Münzen', icon: 'coin', color: '#d4a017', baseCap: 200, storage: 'treasury' },
  // Antike
  { id: 'marble', name: 'Marmor', icon: 'stone', color: '#e8e4dc', baseCap: 300, storage: 'marbleyard', raw: true },
  // Mittelalter
  { id: 'steel', name: 'Stahl', icon: 'iron', color: '#9fb1c2', baseCap: 300, storage: 'steelyard' },
  // Renaissance
  { id: 'paper', name: 'Papier', icon: 'scroll', color: '#efe6cf', baseCap: 300, storage: 'magazine' },
  { id: 'books', name: 'Bücher', icon: 'book', color: '#8a4f3a', baseCap: 300, storage: 'magazine' },
  { id: 'saltpeter', name: 'Salpeter', icon: 'ore', color: '#d8d8c8', baseCap: 300, storage: 'magazine' },
  { id: 'gunpowder', name: 'Schießpulver', icon: 'fire', color: '#4a4a4a', baseCap: 300, storage: 'magazine' },
  // Industrie
  { id: 'steam', name: 'Dampf', icon: 'wave', color: '#c9d3da', baseCap: 400, storage: 'depot' },
  { id: 'goods', name: 'Waren', icon: 'gear', color: '#a0785a', baseCap: 400, storage: 'depot' },
  // Moderne
  { id: 'oil', name: 'Öl', icon: 'coal', color: '#2b2b2b', baseCap: 500, storage: 'tanks', raw: true },
  { id: 'fuel', name: 'Treibstoff', icon: 'fire', color: '#d98c2b', baseCap: 500, storage: 'tanks' },
  { id: 'power', name: 'Strom', icon: 'bolt', color: '#f2d43a', baseCap: 500, storage: 'tanks' },
  // Zukunft
  { id: 'sand', name: 'Sand', icon: 'stone', color: '#e2c58f', baseCap: 500, storage: 'cleanroom', raw: true },
  { id: 'silicon', name: 'Silizium', icon: 'ore', color: '#6c7a89', baseCap: 500, storage: 'cleanroom' },
  { id: 'chips', name: 'Chips', icon: 'gear', color: '#3aa88a', baseCap: 500, storage: 'cleanroom' },
  // Glaube & Kultur (unbegrenzt)
  { id: 'faith', name: 'Glaube', icon: 'temple', color: '#d9b44a' },
  { id: 'culture', name: 'Kultur', icon: 'star', color: '#c25b8a' },
  // Wissen (unbegrenzt)
  { id: 'knowledge', name: 'Wissen', icon: 'book', color: '#3a78c6' },
  // Vermächtnis (Prestige, unbegrenzt, bleibt erhalten)
  { id: 'legacy', name: 'Vermächtnis', icon: 'legacy', color: '#e0a640' },
  // Ruhm aus Wellen (unbegrenzt) – bezahlt die Knoten des Helden
  { id: 'fame', name: 'Ruhm', icon: 'star', color: '#8b5bcb' },
];
