// Epoche 3 (Bronzezeit): Tabelle der Gebäude im Code. Gemeinsame Teile stehen in `bronze.ts` (Putzwände mit Öffnungen, Sockel, Säulen,
// Spiralfries, Ziegeldach, Tafeln, Krüge, Türen, Räder), der Rahmen mit Wimpeln und Feuerbecken in `bronzehof.ts`.
// Hauptgebäude Stufe 3 = `palast.ts` (über `buildHalle`), sein Baum = `ahnenbaum.ts`; die Bibliothek steht noch in `buildings.ts`.
import type { BauProbeSpec } from './buildings';
import { buildBogenbauer } from './bogenbauer';
import { buildFlachsfeld } from './flachsfeld';
import { buildGiesserei } from './giesserei';
import { buildHuehnerhof } from './huehnerhof';
import { buildKupfermine } from './kupfermine';
import { buildMetalllager } from './metalllager';
import { buildOchsenzucht } from './ochsenzucht';
import { buildPfeilmacher } from './pfeilmacher';
import { buildPlattenwerk } from './plattenwerk';
import { buildPoekelei } from './poekelei';
import { buildSalzsiederei } from './salzsiederei';
import { buildSchafhirte } from './schafhirte';
import { buildScheune } from './scheune';
import { buildSchmelze } from './schmelze';
import { buildSchreiber } from './schreiber';
import { buildStall } from './stall';
import { buildViehweide } from './viehweide';
import { buildWeberei } from './weberei';
import { buildWebstube } from './webstube';
import { buildZinnmine } from './zinnmine';

export const E3_BAU_SPECS: Record<string, BauProbeSpec> = {
  s_scribe: { id: 'schreiber', slotId: 's_scribe', age: 3, build: buildSchreiber, earthYard: true },
  k_stable: { id: 'stall', slotId: 'k_stable', age: 3, build: buildStall, earthYard: true },
  s_barn: { id: 'scheune', slotId: 's_barn', age: 3, build: buildScheune, ownStock: true, earthYard: true },
  r_pasture: { id: 'schafhirte', slotId: 'r_pasture', age: 3, build: buildSchafhirte, meadow: true },
  r_cattle: { id: 'viehweide', slotId: 'r_cattle', age: 3, build: buildViehweide, meadow: true },
  r_oxen: { id: 'ochsenzucht', slotId: 'r_oxen', age: 3, build: buildOchsenzucht, meadow: true },
  r_chickens: { id: 'huehnerhof', slotId: 'r_chickens', age: 3, build: buildHuehnerhof, meadow: true },
  r_flax: { id: 'flachsfeld', slotId: 'r_flax', age: 3, build: buildFlachsfeld, meadow: true },
  r_copper: { id: 'kupfermine', slotId: 'r_copper', age: 3, build: buildKupfermine, earthYard: true },
  r_tin: { id: 'zinnmine', slotId: 'r_tin', age: 3, build: buildZinnmine, earthYard: true },
  s_metalstore: { id: 'metalllager', slotId: 's_metalstore', age: 3, build: buildMetalllager, ownStock: true, earthYard: true },
  s_smelter: { id: 'schmelze', slotId: 's_smelter', age: 3, build: buildSchmelze, earthYard: true },
  s_foundry: { id: 'giesserei', slotId: 's_foundry', age: 3, build: buildGiesserei, earthYard: true },
  s_weaver: { id: 'weberei', slotId: 's_weaver', age: 3, build: buildWeberei, earthYard: true },
  s_linen: { id: 'webstube', slotId: 's_linen', age: 3, build: buildWebstube, earthYard: true },
  s_bowyer: { id: 'bogenbauer', slotId: 's_bowyer', age: 3, build: buildBogenbauer, earthYard: true },
  s_fletcher: { id: 'pfeilmacher', slotId: 's_fletcher', age: 3, build: buildPfeilmacher, earthYard: true },
  s_platemill: { id: 'plattenwerk', slotId: 's_platemill', age: 3, build: buildPlattenwerk, earthYard: true },
  s_pickling: { id: 'poekelei', slotId: 's_pickling', age: 3, build: buildPoekelei, earthYard: true },
  s_saltworks: { id: 'salzsiederei', slotId: 's_saltworks', age: 3, build: buildSalzsiederei, earthYard: true },
};
