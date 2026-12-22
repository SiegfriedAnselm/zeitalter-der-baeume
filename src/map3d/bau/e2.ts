// Epoche 2 (Jungsteinzeit): Tabelle der Gebäude im Code. Gemeinsame Teile stehen in `jungstein.ts` (Lehmputz, gestuftes Strohdach,
// Flechtzaun, bemalte Gefäße) und `landbau.ts` (Getreide, Furchen, Heu, Tröge); Hauptgebäude Stufe 2 = `langhaus.ts` (über `buildHalle`), sein Baum = `ahnenbaum.ts`.
import { buildAhnenfeuer } from './ahnenfeuer';
import type { BauProbeSpec } from './buildings';
import { buildFeld } from './feld';
import { buildForsthaus } from './forsthaus';
import { buildHeilerhuette } from './heilerhuette';
import { buildLagerhaus } from './lagerhaus';
import { buildPferch } from './pferch';

export const E2_BAU_SPECS: Record<string, BauProbeSpec> = {
  k_ancestor: { id: 'ahnenfeuer', slotId: 'k_ancestor', age: 2, build: buildAhnenfeuer, earthYard: true },
  k_hospital: { id: 'heilerhuette', slotId: 'k_hospital', age: 2, build: buildHeilerhuette, earthYard: true },
  s_warehouse: { id: 'lagerhaus', slotId: 's_warehouse', age: 2, build: buildLagerhaus, ownStock: true, earthYard: true },
  r_forest: { id: 'forsthaus', slotId: 'r_forest', age: 2, build: buildForsthaus, earthYard: true },
  r_field: { id: 'feld', slotId: 'r_field', age: 2, build: buildFeld, earthYard: true },
  r_pen: { id: 'pferch', slotId: 'r_pen', age: 2, build: buildPferch, earthYard: true },
};
