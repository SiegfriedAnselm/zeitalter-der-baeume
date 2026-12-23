// Neue Gebäude der Epoche 6 (Renaissance) in der Karten-Tabelle: Gebäude → Platz.
import type { BauProbeSpec } from './buildings';
import { buildDruckerei, DRUCKEREI_WORK } from './druckerei';
import { buildGlashuette, GLASHUETTE_WORK } from './glashuette';
import { buildHochofen, HOCHOFEN_WORK } from './hochofen';
import { buildKohlemine, KOHLEMINE_WORK } from './kohlemine';
import { buildPapiermuehle, PAPIERMUEHLE_WORK } from './papiermuehle';
import { buildPumpwerk, PUMPWERK_WORK } from './pumpwerk';
import { buildSchleiferei, SCHLEIFEREI_WORK } from './schleiferei';
import { buildSchwefelgrube, SCHWEFELGRUBE_WORK } from './schwefelgrube';
import { buildTintenkueche, TINTENKUECHE_WORK } from './tintenkueche';

export const E6_BAU_SPECS: Record<string, BauProbeSpec> = {
  s_papermill: { id: 'papiermuehle', slotId: 's_papermill', age: 6, build: buildPapiermuehle, earthYard: true, work: PAPIERMUEHLE_WORK },
  s_printer: { id: 'druckerei', slotId: 's_printer', age: 6, build: buildDruckerei, earthYard: true, work: DRUCKEREI_WORK },
  s_ink: { id: 'tintenkueche', slotId: 's_ink', age: 6, build: buildTintenkueche, earthYard: true, work: TINTENKUECHE_WORK },
  s_glass: { id: 'glashuette', slotId: 's_glass', age: 6, build: buildGlashuette, earthYard: true, work: GLASHUETTE_WORK },
  s_lens: { id: 'schleiferei', slotId: 's_lens', age: 6, build: buildSchleiferei, earthYard: true, work: SCHLEIFEREI_WORK },
  s_pumpworks: { id: 'pumpwerk', slotId: 's_pumpworks', age: 6, build: buildPumpwerk, earthYard: true, work: PUMPWERK_WORK },
  r_coal: { id: 'kohlemine', slotId: 'r_coal', age: 6, build: buildKohlemine, earthYard: true, work: KOHLEMINE_WORK },
  r_sulfur: { id: 'schwefelgrube', slotId: 'r_sulfur', age: 6, build: buildSchwefelgrube, earthYard: true, work: SCHWEFELGRUBE_WORK },
  s_blastfurnace: { id: 'hochofen', slotId: 's_blastfurnace', age: 6, build: buildHochofen, earthYard: true, work: HOCHOFEN_WORK },
};
