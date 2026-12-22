// Epoche 3 (Bronzezeit): Tabelle der Gebäude im Code. Gemeinsame Teile stehen in `bronze.ts` (Putzwände mit Öffnungen, Sockel, Säulen,
// Spiralfries, Ziegeldach, Tafeln, Krüge, Türen, Räder), der Rahmen mit Wimpeln und Feuerbecken in `bronzehof.ts`.
// Hauptgebäude Stufe 3 = `palast.ts` (über `buildHalle`), sein Baum = `ahnenbaum.ts`; die Bibliothek steht noch in `buildings.ts`.
import type { BauProbeSpec } from './buildings';
import { buildFlachsfeld } from './flachsfeld';
import { buildHuehnerhof } from './huehnerhof';
import { buildOchsenzucht } from './ochsenzucht';
import { buildSchafhirte } from './schafhirte';
import { buildScheune } from './scheune';
import { buildSchreiber } from './schreiber';
import { buildStall } from './stall';
import { buildViehweide } from './viehweide';

export const E3_BAU_SPECS: Record<string, BauProbeSpec> = {
  s_scribe: { id: 'schreiber', slotId: 's_scribe', age: 3, build: buildSchreiber, earthYard: true },
  k_stable: { id: 'stall', slotId: 'k_stable', age: 3, build: buildStall, earthYard: true },
  s_barn: { id: 'scheune', slotId: 's_barn', age: 3, build: buildScheune, ownStock: true, earthYard: true },
  r_pasture: { id: 'schafhirte', slotId: 'r_pasture', age: 3, build: buildSchafhirte, meadow: true },
  r_cattle: { id: 'viehweide', slotId: 'r_cattle', age: 3, build: buildViehweide, meadow: true },
  r_oxen: { id: 'ochsenzucht', slotId: 'r_oxen', age: 3, build: buildOchsenzucht, meadow: true },
  r_chickens: { id: 'huehnerhof', slotId: 'r_chickens', age: 3, build: buildHuehnerhof, meadow: true },
  r_flax: { id: 'flachsfeld', slotId: 'r_flax', age: 3, build: buildFlachsfeld, meadow: true },
};
