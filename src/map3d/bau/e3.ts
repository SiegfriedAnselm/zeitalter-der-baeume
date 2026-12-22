// Epoche 3 (Bronzezeit): Tabelle der Gebäude im Code. Gemeinsame Teile stehen in `bronze.ts` (Putzwände mit Öffnungen, Sockel, Säulen,
// Spiralfries, Ziegeldach, Tafeln, Krüge, Türen, Räder), der Rahmen mit Wimpeln und Feuerbecken in `bronzehof.ts`.
// Hauptgebäude Stufe 3 = `palast.ts` (über `buildHalle`), sein Baum = `ahnenbaum.ts`; die Bibliothek steht noch in `buildings.ts`.
import type { BauProbeSpec } from './buildings';
import { buildScheune } from './scheune';
import { buildSchreiber } from './schreiber';
import { buildStall } from './stall';

export const E3_BAU_SPECS: Record<string, BauProbeSpec> = {
  s_scribe: { id: 'schreiber', slotId: 's_scribe', age: 3, build: buildSchreiber, earthYard: true },
  k_stable: { id: 'stall', slotId: 'k_stable', age: 3, build: buildStall, earthYard: true },
  s_barn: { id: 'scheune', slotId: 's_barn', age: 3, build: buildScheune, ownStock: true, earthYard: true },
};
