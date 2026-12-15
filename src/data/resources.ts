import type { ResourceDef, StorageGroupDef } from '../engine/types';

export const storageGroups: StorageGroupDef[] = [
  { id: 'forest', name: 'Wald' },
  { id: 'wood', name: 'Holzlager' },
  { id: 'granary', name: 'Nahrungslager' },
  { id: 'barn', name: 'Scheune' },
  { id: 'reedshed', name: 'Schilfschuppen' },
  { id: 'armory', name: 'Zeughaus' },
  { id: 'toolshed', name: 'Werkzeugkammer' },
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
  { id: 'trees', name: 'Bäume', icon: 'tree', color: '#4f8a3c', baseCap: 40, storage: 'forest', reserve: 10, quietFull: true },
  // Runde 3, Phase 2: „Stämme“ heißen jetzt „Holz“ (PK); die Kennung `logs` bleibt, damit Spielstände nicht umziehen müssen
  { id: 'logs', name: 'Holz', icon: 'log', color: '#9a6a3a', baseCap: 70, storage: 'wood', raw: true },
  { id: 'bark', name: 'Rinde', icon: 'tree', color: '#7a5a3a', baseCap: 40, storage: 'wood' },
  { id: 'planks', name: 'Bretter', icon: 'plank', color: '#c08a4a', baseCap: 50, storage: 'wood' },
  { id: 'plates', name: 'Platten', icon: 'plate', color: '#d9a866', baseCap: 50, storage: 'wood' },
  // Runde 3, Phase 4: Asche – Nebenprodukt von Köhlerei, Brennofen und Steinofen (Dünger, Lauge, Glasur)
  { id: 'ash', name: 'Asche', icon: 'coal', color: '#9a9690', baseCap: 40, storage: 'wood' },
  // Runde 3, Phase 6: Pottasche aus der Siederei (Asche + Wasser) – Gerberei, Glas, Seife
  { id: 'potash', name: 'Pottasche', icon: 'coal', color: '#d8d0c0', baseCap: 40, storage: 'wood' },
  // Schilf (Epoche 1)
  { id: 'reed', name: 'Schilf', icon: 'wheat', color: '#a8b45a', baseCap: 60, storage: 'reedshed', raw: true },
  { id: 'ropes', name: 'Seile', icon: 'resources', color: '#b89a64', baseCap: 40, storage: 'reedshed' },
  // Urzeit (Runde 3, Phase 2): Fasern vom Sammelplatz, Feuerstein selten beim Sammeln
  { id: 'fibers', name: 'Fasern', icon: 'wheat', color: '#c8b98a', baseCap: 40, storage: 'reedshed' },
  { id: 'flint', name: 'Feuerstein', icon: 'stone', color: '#5f6670', baseCap: 20, storage: 'stone' },
  // Vom Jäger: Fell und Knochen (Lager: Zeughaus bzw. Holzlager wäre falsch – sie liegen beim Werkplatz in der Werkzeugkammer)
  { id: 'fur', name: 'Fell', icon: 'hide', color: '#9a7350', baseCap: 60, storage: 'toolshed' },
  { id: 'bones', name: 'Knochen', icon: 'bone', color: '#e6dcc4', baseCap: 60, storage: 'toolshed' },
  // Gegenstände (Waffenkammer, Lager: Zeughaus). Ausrüstung hat Sockel für Edelsteine (befüllt ab Phase 6).
  { id: 'bonespear', item: true, weapon: true, name: 'Knochenspeer', icon: 'sword', color: '#d8ccb0', baseCap: 20, storage: 'armory' },
  // Runde 3, Phase 5: Bronzespeer aus der Gießerei – Speerträger, Späher, Kaserne III
  { id: 'bronzespear', item: true, weapon: true, name: 'Bronzespeer', icon: 'sword', color: '#b08d3c', baseCap: 20, storage: 'armory' },
  { id: 'arrowheads', item: true, name: 'Pfeilspitzen', icon: 'target', color: '#9a9a9a', baseCap: 60, storage: 'armory' },
  { id: 'arrows', item: true, weapon: true, name: 'Pfeile', icon: 'bow', color: '#b07a4a', baseCap: 60, storage: 'armory' },
  { id: 'bows', item: true, weapon: true, name: 'Bögen', icon: 'bow', color: '#8a5a2a', baseCap: 30, storage: 'armory', sockets: 1 },
  { id: 'armor', item: true, weapon: true, name: 'Rüstungen', icon: 'shield', color: '#7a6a5a', baseCap: 30, storage: 'armory', sockets: 2 },
  { id: 'swords', item: true, weapon: true, name: 'Schwerter', icon: 'sword', color: '#a0aab4', baseCap: 30, storage: 'armory', sockets: 2 },
  // Werkzeuge (Phase 4c): einzelne Güter je Epoche, Lager Werkzeugkammer; zählen zusammen als „Werkzeuge“ (made:tools)
  { id: 'stonehammer', group: 'tools', item: true, name: 'Steinhammer', icon: 'hammer', color: '#8f8f8f', baseCap: 30, storage: 'toolshed' },
  { id: 'huntspear', group: 'tools', item: true, name: 'Jagdspeer', icon: 'sword', color: '#a88b62', baseCap: 30, storage: 'toolshed' },
  { id: 'stoneaxe', group: 'tools', item: true, name: 'Steinaxt', icon: 'axe', color: '#9a8a72', baseCap: 30, storage: 'toolshed' },
  { id: 'diggingstick', group: 'tools', item: true, name: 'Grabstock', icon: 'sapling', color: '#9a6a3a', baseCap: 30, storage: 'toolshed' },
  // Runde 3, Phase 4: Tongefäße aus der Töpferei (Wirtschaft › Töpferei) – Krüge und Vorratsgefäße
  { id: 'pots', item: true, name: 'Tongefäße', icon: 'food', color: '#b86a3a', baseCap: 30, storage: 'toolshed' },
  { id: 'scraper', group: 'tools', item: true, name: 'Schaber', icon: 'stone', color: '#a39e93', baseCap: 30, storage: 'toolshed' },
  { id: 'chisel', group: 'tools', item: true, name: 'Bronzemeißel', icon: 'hammer', color: '#b08d3c', baseCap: 30, storage: 'toolshed' },
  { id: 'sickle', group: 'tools', item: true, name: 'Sichel', icon: 'wheat', color: '#c09a48', baseCap: 30, storage: 'toolshed' },
  { id: 'shears', group: 'tools', item: true, name: 'Schere', icon: 'sheep', color: '#b8964a', baseCap: 30, storage: 'toolshed' },
  { id: 'bellows', group: 'tools', item: true, name: 'Blasebalg', icon: 'fire', color: '#8a5a32', baseCap: 30, storage: 'toolshed' },
  { id: 'saw', group: 'tools', item: true, name: 'Säge', icon: 'saw', color: '#7d8a96', baseCap: 30, storage: 'toolshed' },
  { id: 'pickaxe', group: 'tools', item: true, name: 'Spitzhacke', icon: 'ore', color: '#6f7b86', baseCap: 30, storage: 'toolshed' },
  { id: 'tongs', group: 'tools', item: true, name: 'Zange & Amboss', icon: 'anvil', color: '#5f6a74', baseCap: 30, storage: 'toolshed' },
  { id: 'plow', group: 'tools', item: true, name: 'Pflug', icon: 'wheat', color: '#8a96a0', baseCap: 30, storage: 'toolshed' },
  // Runde 3, Phase 6 (PK Epoche 4): Karren aus der Wagnerei – verdoppeln einen Träger, verschleißen im Einsatz
  { id: 'cart', item: true, name: 'Karren', icon: 'gear', color: '#8a6a3a', baseCap: 20, storage: 'toolshed' },
  // Nahrung als Mischform (Runde 3, Phase 2, Plan 2.2): „Nahrung“ ist der Vorrat = Summe der Sorten × Nährwert.
  // Kosten auf „Nahrung“ ziehen aus den Sorten (zuerst, was am schnellsten verdirbt; Verderb selbst kommt mit Phase 5).
  { id: 'food', name: 'Nahrung', icon: 'food', color: '#c9a227', poolOf: { fallback: 'berries' } },
  // Runde 3, Phase 5: Haltbarkeit `shelfMin` = nach so vielen Minuten ist die Hälfte verdorben (ab der Bronzezeit,
  // balance.spoil): schnell 30 min, mittel 90 min, langsam 6 h, kaum 50 h
  { id: 'berries', name: 'Beeren', icon: 'berry', color: '#a33a5a', baseCap: 60, storage: 'granary', raw: true, pool: 'food', nutrition: 1, spoil: 1, shelfMin: 30 },
  { id: 'meat', name: 'Fleisch', icon: 'meat', color: '#b0503a', baseCap: 60, storage: 'granary', raw: true, pool: 'food', nutrition: 2, spoil: 1, shelfMin: 30 },
  { id: 'roastmeat', name: 'Gebratenes Fleisch', icon: 'fire', color: '#8a4a2a', baseCap: 30, storage: 'granary', pool: 'food', nutrition: 3, spoil: 2, shelfMin: 90 },
  // Jungsteinzeit (Fischer, Feld) und Bronzezeit (Weide): eigene Sorten; Saatgut, Wasser und Verderb kommen in Phase 4/5
  { id: 'fish', name: 'Fisch', icon: 'fish', color: '#5a8aa8', baseCap: 40, storage: 'granary', raw: true, pool: 'food', nutrition: 2, spoil: 1, shelfMin: 30 },
  // Runde 3, Phase 4: Getreide behält eine Saatgut-Rücklage (`reserve`), die nur das Feld selbst aussät
  { id: 'grain', name: 'Getreide', icon: 'wheat', color: '#d8b84a', baseCap: 60, storage: 'granary', raw: true, pool: 'food', nutrition: 1, spoil: 3, reserve: 10, shelfMin: 360 },
  // Runde 3, Phase 4 (PK Epoche 2): Fladenbrot aus dem Steinofen
  { id: 'flatbread', name: 'Fladenbrot', icon: 'food', color: '#d9a35a', baseCap: 40, storage: 'granary', pool: 'food', nutrition: 3, spoil: 2, shelfMin: 90 },
  // Runde 3, Phase 5 (PK Epoche 3): Pökelfleisch aus der Pökelei – hält sich fast ewig (Gruppe „preserved“ = haltbare Nahrung)
  { id: 'saltmeat', name: 'Pökelfleisch', icon: 'meat', color: '#c2665a', baseCap: 40, storage: 'granary', pool: 'food', nutrition: 3, spoil: 5, shelfMin: 3000, group: 'preserved' },
  // Runde 3, Phase 6 (PK Epoche 4): Mehl (Mühle, nicht essbar, hält lange), Brot (Bäckerei, Nährwert 4) und
  // Räucherfleisch (Räucherei, haltbar wie Pökelfleisch); Spreu fällt beim Mahlen ab (Ochsenfutter, Einstreu)
  { id: 'flour', name: 'Mehl', icon: 'wheat', color: '#ece2c6', baseCap: 60, storage: 'granary', shelfMin: 720 },
  { id: 'bread', name: 'Brot', icon: 'food', color: '#c8893a', baseCap: 60, storage: 'granary', pool: 'food', nutrition: 4, spoil: 2, shelfMin: 120 },
  { id: 'smokedmeat', name: 'Räucherfleisch', icon: 'meat', color: '#7a3a2a', baseCap: 40, storage: 'granary', pool: 'food', nutrition: 4, spoil: 5, shelfMin: 3000, group: 'preserved' },
  { id: 'chaff', name: 'Spreu', icon: 'wheat', color: '#cdbf8a', baseCap: 60, storage: 'barn' },
  // Salz aus der Salzsiederei (Pökelei, Gerberei II, Speicher III)
  { id: 'salt', name: 'Salz', icon: 'stone', color: '#e8e6e0', baseCap: 40, storage: 'granary' },
  // Verdorbenes: was verdirbt, landet hier (Grundlage für den Verfall in Epoche 10); kein „Lager voll“-Hinweis
  { id: 'spoiled', name: 'Verdorbenes', icon: 'skull', color: '#7a7a4a', baseCap: 60, storage: 'granary', quietFull: true, source: 'Verderb: Nahrung, die zu lange liegt (ab der Bronzezeit)' },
  // Wasser aus dem Brunnen (Feld, Förster, Lehmgrube, Gerberei, Steinofen, Pferch)
  { id: 'water', name: 'Wasser', icon: 'wave', color: '#4a8ac8', baseCap: 60, storage: 'granary', raw: true },
  { id: 'dairy', name: 'Milch und Eier', icon: 'food', color: '#efe6cf', baseCap: 40, storage: 'granary', pool: 'food', nutrition: 1, spoil: 1, shelfMin: 30 },
  // Tiere (Weide, ab Bronzezeit) – Wolle, Stoff, Federn und Leder kommen nur von Tieren
  { id: 'wool', name: 'Wolle', icon: 'sheep', color: '#e8e0cf', baseCap: 60, storage: 'barn', raw: true, reserve: 10 },
  { id: 'cloth', name: 'Stoff', icon: 'cloth', color: '#7a8fb0', baseCap: 60, storage: 'barn' },
  { id: 'feathers', name: 'Federn', icon: 'feather', color: '#d6d2c4', baseCap: 60, storage: 'barn', raw: true },
  { id: 'leather', name: 'Leder', icon: 'hide', color: '#8a5a32', baseCap: 60, storage: 'barn', raw: true },
  // Runde 3, Phase 5: Ochsen (Ochsenzucht) – Energie für Feld, Flachsfeld, Brunnen, Steinbruch, Lehmgrube; fressen Getreide
  { id: 'oxen', name: 'Ochsen', icon: 'horse', color: '#8a6a4a', baseCap: 6, storage: 'barn' },
  // Flachs (Flachsfeld) → Leinen (Webstube): Bogensehnen, Verbände, Schreibtuch
  { id: 'flax', name: 'Flachs', icon: 'wheat', color: '#9ab0c8', baseCap: 60, storage: 'barn', raw: true },
  { id: 'linen', name: 'Leinen', icon: 'cloth', color: '#d8d2bc', baseCap: 40, storage: 'barn' },
  // Stein
  { id: 'stone', name: 'Steine', icon: 'stone', color: '#8f8f8f', baseCap: 80, storage: 'stone', raw: true },
  { id: 'blocks', name: 'Quader', icon: 'wall', color: '#b0aca2', baseCap: 80, storage: 'stone' },
  // Runde 3, Phase 4 (PK Epoche 2): Lehm aus der Lehmgrube, Ziegel aus dem Brennofen
  { id: 'clay', name: 'Lehm', icon: 'stone', color: '#a8743a', baseCap: 60, storage: 'stone', raw: true },
  { id: 'bricks', name: 'Ziegel', icon: 'wall', color: '#b4523a', baseCap: 60, storage: 'stone' },
  // Bronze
  { id: 'copper', name: 'Kupfer', icon: 'copper', color: '#c46a3a', baseCap: 150, storage: 'metal', raw: true },
  { id: 'tin', name: 'Zinn', icon: 'tin', color: '#a7b0b5', baseCap: 150, storage: 'metal', raw: true },
  { id: 'bronze', name: 'Bronze', icon: 'bronze', color: '#b08d3c', baseCap: 150, storage: 'metal' },
  // Runde 3, Phase 5: Schlacke – Nebenprodukt der Schmelze; verfällt bis zur Eisenzeit (Straßen, PK 0.4)
  { id: 'slag', name: 'Schlacke', icon: 'ore', color: '#5a5048', baseCap: 40, storage: 'metal', quietFull: true },
  // Eisen
  { id: 'ironOre', name: 'Eisenerz', icon: 'ore', color: '#8a5a4a', baseCap: 100, storage: 'metal', raw: true },
  { id: 'coal', name: 'Holzkohle', icon: 'coal', color: '#555555', baseCap: 100, storage: 'metal' },
  // Runde 3, Phase 6 (PK Epoche 4): Der Rennofen liefert Roheisen (mit Schlacke), die Grobschmiede schmiedet es zu
  // Eisenbarren (Kennung `iron` bleibt), Nägeln und Bleirohren; Blei aus der Bleihütte
  { id: 'pigIron', name: 'Roheisen', icon: 'ore', color: '#6a5a52', baseCap: 100, storage: 'metal' },
  { id: 'iron', name: 'Eisenbarren', icon: 'iron', color: '#7d8a96', baseCap: 100, storage: 'metal' },
  { id: 'nails', name: 'Nägel', icon: 'hammer', color: '#8a929a', baseCap: 200, storage: 'metal' },
  { id: 'leadOre', name: 'Bleierz', icon: 'ore', color: '#6c7078', baseCap: 100, storage: 'metal', raw: true },
  { id: 'lead', name: 'Blei', icon: 'iron', color: '#8a909c', baseCap: 100, storage: 'metal' },
  { id: 'leadpipe', name: 'Bleirohre', icon: 'gear', color: '#9aa0aa', baseCap: 60, storage: 'metal' },
  // Straßen (Wegebau: Schlacke + Steine) – kein Lager; erhöhen die Tragkraft der Träger und verfallen langsam
  { id: 'road', name: 'Straßen', icon: 'gear', color: '#7a7064', source: 'Wegebau (Wirtschaft › Fuhrwesen): Schlacke und Steine' },
  // Gold
  { id: 'gold', name: 'Gold', icon: 'gold', color: '#e0b43a', baseCap: 100, storage: 'treasury', raw: true },
  { id: 'coins', name: 'Münzen', icon: 'coin', color: '#d4a017', baseCap: 200, storage: 'treasury' },
  // Antike
  { id: 'marble', name: 'Marmor', icon: 'stone', color: '#e8e4dc', baseCap: 300, storage: 'marbleyard', raw: true },
  // Mittelalter
  { id: 'steel', name: 'Stahl', icon: 'iron', color: '#9fb1c2', baseCap: 300, storage: 'steelyard' },
  // Runde 3, Phase 10 (PK Epoche 5): Hafer und Pferde (Gestüt), Mist als Nebenprodukt, Tuch und Färberei, Baustoffe,
  // Leim, Balken, Pech, Glocke, Stahlwerkzeug und die Waffen des Mittelalters
  { id: 'oats', name: 'Hafer', icon: 'wheat', color: '#c8b070', baseCap: 80, storage: 'granary', raw: true, pool: 'food', nutrition: 1, spoil: 3, reserve: 10, shelfMin: 360 },
  { id: 'horse', name: 'Pferde', icon: 'horse', color: '#7a5232', baseCap: 40, storage: 'barn' },
  { id: 'manure', name: 'Mist', icon: 'wheat', color: '#6a5a3a', baseCap: 60, storage: 'barn', quietFull: true },
  { id: 'dyeplants', name: 'Farbpflanzen', icon: 'berry', color: '#4a5aa8', baseCap: 60, storage: 'barn', raw: true },
  { id: 'fulledcloth', name: 'Tuch', icon: 'cloth', color: '#5a6a90', baseCap: 80, storage: 'barn' },
  { id: 'dyedcloth', name: 'Gefärbtes Tuch', icon: 'cloth', color: '#a83a4a', baseCap: 60, storage: 'barn' },
  { id: 'glue', name: 'Leim', icon: 'bone', color: '#c8a86a', baseCap: 60, storage: 'wood' },
  { id: 'beams', name: 'Balken', icon: 'plank', color: '#9a6a32', baseCap: 120, storage: 'wood' },
  { id: 'pitch', name: 'Pech', icon: 'coal', color: '#2a2420', baseCap: 60, storage: 'wood' },
  { id: 'lime', name: 'Kalk', icon: 'stone', color: '#ecebe2', baseCap: 80, storage: 'stone' },
  { id: 'mortar', name: 'Mörtel', icon: 'wall', color: '#b8b4a8', baseCap: 120, storage: 'stone' },
  { id: 'sand', name: 'Sand', icon: 'stone', color: '#e2c58f', baseCap: 120, storage: 'stone', raw: true },
  { id: 'bell', name: 'Glocken', icon: 'bronze', color: '#c0943a', baseCap: 20, storage: 'metal' },
  { id: 'steeltool', group: 'tools', item: true, name: 'Stahlwerkzeug', icon: 'hammer', color: '#9fb1c2', baseCap: 40, storage: 'toolshed' },
  { id: 'chainmail', item: true, weapon: true, name: 'Kettenhemden', icon: 'shield', color: '#8a96a0', baseCap: 30, storage: 'armory', sockets: 2 },
  { id: 'longbow', item: true, weapon: true, name: 'Langbögen', icon: 'bow', color: '#6a4a22', baseCap: 30, storage: 'armory', sockets: 1 },
  { id: 'crossbow', item: true, weapon: true, name: 'Armbrüste', icon: 'bow', color: '#5a6470', baseCap: 30, storage: 'armory', sockets: 1 },
  { id: 'pikes', item: true, weapon: true, name: 'Piken', icon: 'sword', color: '#8a7a5a', baseCap: 40, storage: 'armory' },
  // Renaissance
  { id: 'paper', name: 'Papier', icon: 'scroll', color: '#efe6cf', baseCap: 300, storage: 'magazine' },
  { id: 'books', name: 'Bücher', icon: 'book', color: '#8a4f3a', baseCap: 300, storage: 'magazine' },
  { id: 'saltpeter', name: 'Salpeter', icon: 'ore', color: '#d8d8c8', baseCap: 300, storage: 'magazine' },
  { id: 'gunpowder', name: 'Schießpulver', icon: 'fire', color: '#4a4a4a', baseCap: 300, storage: 'magazine' },
  // Runde 3, Phase 10 (PK Epoche 6): Steinkohle, Glas und Linsen, Tinte, Schwefel, Gusseisen, Kanonen und Kugeln,
  // Musketen, Hellebarden, Kürasse
  { id: 'hardcoal', name: 'Steinkohle', icon: 'coal', color: '#2e2e34', baseCap: 300, storage: 'steelyard', raw: true },
  { id: 'castiron', name: 'Gusseisen', icon: 'iron', color: '#4e5660', baseCap: 300, storage: 'steelyard' },
  { id: 'glass', name: 'Glas', icon: 'star', color: '#a8d8e0', baseCap: 120, storage: 'stone' },
  { id: 'lens', name: 'Linsen', icon: 'target', color: '#7ac0d8', baseCap: 40, storage: 'toolshed' },
  { id: 'ink', name: 'Tinte', icon: 'scroll', color: '#1a1a3a', baseCap: 120, storage: 'magazine' },
  { id: 'sulfur', name: 'Schwefel', icon: 'ore', color: '#e0d040', baseCap: 120, storage: 'magazine', raw: true },
  { id: 'cannonballs', item: true, name: 'Kanonenkugeln', icon: 'ore', color: '#3a3a3a', baseCap: 200, storage: 'armory' },
  { id: 'musketballs', item: true, name: 'Musketenkugeln', icon: 'ore', color: '#6a707a', baseCap: 400, storage: 'armory' },
  { id: 'cannons', item: true, weapon: true, name: 'Kanonen', icon: 'bolt', color: '#3e464e', baseCap: 20, storage: 'armory' },
  { id: 'musket', item: true, weapon: true, name: 'Musketen', icon: 'target', color: '#6a4a32', baseCap: 30, storage: 'armory', sockets: 1 },
  { id: 'halberd', item: true, weapon: true, name: 'Hellebarden', icon: 'sword', color: '#9aa4ae', baseCap: 30, storage: 'armory', sockets: 2 },
  { id: 'cuirass', item: true, weapon: true, name: 'Kürasse', icon: 'shield', color: '#b0bcc8', baseCap: 30, storage: 'armory', sockets: 2 },
  // Industrie
  { id: 'steam', name: 'Dampf', icon: 'wave', color: '#c9d3da', baseCap: 400, storage: 'depot' },
  { id: 'goods', name: 'Waren', icon: 'gear', color: '#a0785a', baseCap: 400, storage: 'depot' },
  // Moderne
  { id: 'oil', name: 'Öl', icon: 'coal', color: '#2b2b2b', baseCap: 500, storage: 'tanks', raw: true },
  { id: 'fuel', name: 'Treibstoff', icon: 'fire', color: '#d98c2b', baseCap: 500, storage: 'tanks' },
  { id: 'power', name: 'Strom', icon: 'bolt', color: '#f2d43a', baseCap: 500, storage: 'tanks' },
  // Zukunft (Sand steht seit Phase 10 bei den Baustoffen des Mittelalters)
  { id: 'silicon', name: 'Silizium', icon: 'ore', color: '#6c7a89', baseCap: 500, storage: 'cleanroom' },
  { id: 'chips', name: 'Chips', icon: 'gear', color: '#3aa88a', baseCap: 500, storage: 'cleanroom' },
  // Glaube & Kultur (unbegrenzt)
  // Runde 3, Phase 6 (Plan 2.6): Glaube erzeugt Glaubenspunkte (Grundlage für die göttliche Magie in Epoche 10)
  { id: 'faith', name: 'Glaubenspunkte', icon: 'temple', color: '#d9b44a' },
  { id: 'culture', name: 'Kultur', icon: 'star', color: '#c25b8a' },
  // Wissen (unbegrenzt)
  { id: 'knowledge', name: 'Wissen', icon: 'book', color: '#3a78c6' },
  // Vermächtnis (Prestige, unbegrenzt, bleibt erhalten)
  { id: 'legacy', name: 'Vermächtnis', icon: 'legacy', color: '#e0a640' },
  // Ruhm aus Wellen (unbegrenzt) – bezahlt die Knoten des Helden
  { id: 'fame', name: 'Ruhm', icon: 'star', color: '#8b5bcb' },
];
