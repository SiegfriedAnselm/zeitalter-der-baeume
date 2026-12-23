// Neue Gebäude der Epoche 6 (Renaissance) in der Karten-Tabelle: Gebäude → Platz.
import type { BauProbeSpec } from './buildings';
import { buildDruckerei, DRUCKEREI_WORK } from './druckerei';
import { buildGlashuette, GLASHUETTE_WORK } from './glashuette';
import { buildPapiermuehle, PAPIERMUEHLE_WORK } from './papiermuehle';
import { buildPumpwerk, PUMPWERK_WORK } from './pumpwerk';
import { buildSchleiferei, SCHLEIFEREI_WORK } from './schleiferei';
import { buildTintenkueche, TINTENKUECHE_WORK } from './tintenkueche';

export const E6_BAU_SPECS: Record<string, BauProbeSpec> = {
  s_papermill: { id: 'papiermuehle', slotId: 's_papermill', age: 6, build: buildPapiermuehle, earthYard: true, work: PAPIERMUEHLE_WORK },
  s_printer: { id: 'druckerei', slotId: 's_printer', age: 6, build: buildDruckerei, earthYard: true, work: DRUCKEREI_WORK },
  s_ink: { id: 'tintenkueche', slotId: 's_ink', age: 6, build: buildTintenkueche, earthYard: true, work: TINTENKUECHE_WORK },
  s_glass: { id: 'glashuette', slotId: 's_glass', age: 6, build: buildGlashuette, earthYard: true, work: GLASHUETTE_WORK },
  s_lens: { id: 'schleiferei', slotId: 's_lens', age: 6, build: buildSchleiferei, earthYard: true, work: SCHLEIFEREI_WORK },
  s_pumpworks: { id: 'pumpwerk', slotId: 's_pumpworks', age: 6, build: buildPumpwerk, earthYard: true, work: PUMPWERK_WORK },
};
