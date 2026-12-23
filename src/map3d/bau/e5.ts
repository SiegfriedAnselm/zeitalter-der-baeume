// Neue Gebäude der Epoche 5 (Mittelalter) in der Karten-Tabelle: Gebäude → Platz.
import type { BauProbeSpec } from './buildings';
import { buildGestuet, GESTUET_WORK } from './gestuet';
import { buildHaferfeld, HAFERFELD_WORK } from './haferfeld';
import { buildSchaeferei, SCHAEFEREI_WORK } from './schaeferei';

export const E5_BAU_SPECS: Record<string, BauProbeSpec> = {
  r_stud: { id: 'gestuet', slotId: 'r_stud', age: 5, build: buildGestuet, meadow: true, work: GESTUET_WORK },
  r_sheep: { id: 'schaeferei', slotId: 'r_sheep', age: 5, build: buildSchaeferei, meadow: true, work: SCHAEFEREI_WORK },
  r_oats: { id: 'haferfeld', slotId: 'r_oats', age: 5, build: buildHaferfeld, meadow: true, work: HAFERFELD_WORK },
};
