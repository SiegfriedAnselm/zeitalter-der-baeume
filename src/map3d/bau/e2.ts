// Epoche 2 (Jungsteinzeit): Tabelle der Gebäude im Code. Gemeinsame Teile stehen in `jungstein.ts` (Lehmputz, gestuftes Strohdach,
// Flechtzaun, bemalte Gefäße); Hauptgebäude Stufe 2 = `langhaus.ts` (über `buildHalle`), sein Baum = `ahnenbaum.ts`.
import { buildAhnenfeuer } from './ahnenfeuer';
import type { BauProbeSpec } from './buildings';
import { buildHeilerhuette } from './heilerhuette';
import { buildLagerhaus } from './lagerhaus';

export const E2_BAU_SPECS: Record<string, BauProbeSpec> = {
  k_ancestor: { id: 'ahnenfeuer', slotId: 'k_ancestor', age: 2, build: buildAhnenfeuer, earthYard: true },
  k_hospital: { id: 'heilerhuette', slotId: 'k_hospital', age: 2, build: buildHeilerhuette, earthYard: true },
  s_warehouse: { id: 'lagerhaus', slotId: 's_warehouse', age: 2, build: buildLagerhaus, ownStock: true, earthYard: true },
};
