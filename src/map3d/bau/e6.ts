// Neue Gebäude der Epoche 6 (Renaissance) in der Karten-Tabelle: Gebäude → Platz.
import type { BauProbeSpec } from './buildings';
import { buildBuechsenmacherei, BUECHSENMACHEREI_WORK } from './buechsenmacherei';
import { buildDruckerei, DRUCKEREI_WORK } from './druckerei';
import { buildGlashuette, GLASHUETTE_WORK } from './glashuette';
import { buildHochofen, HOCHOFEN_WORK } from './hochofen';
import { buildKanonengiesserei, KANONENGIESSEREI_WORK } from './kanonengiesserei';
import { buildKohlemine, KOHLEMINE_WORK } from './kohlemine';
import { buildPapiermuehle, PAPIERMUEHLE_WORK } from './papiermuehle';
import { buildPulvermagazin, PULVERMAGAZIN_WORK } from './pulvermagazin';
import { buildPulvermuehle, PULVERMUEHLE_WORK } from './pulvermuehle';
import { buildPumpwerk, PUMPWERK_WORK } from './pumpwerk';
import { buildSalpetersiederei, SALPETERSIEDEREI_WORK } from './salpetersiederei';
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
  s_saltpeter: { id: 'salpetersiederei', slotId: 's_saltpeter', age: 6, build: buildSalpetersiederei, earthYard: true, work: SALPETERSIEDEREI_WORK },
  s_powdermill: { id: 'pulvermuehle', slotId: 's_powdermill', age: 6, build: buildPulvermuehle, earthYard: true, work: PULVERMUEHLE_WORK },
  s_magazine: { id: 'pulvermagazin', slotId: 's_magazine', age: 6, build: buildPulvermagazin, earthYard: true, ownStock: true, work: PULVERMAGAZIN_WORK },
  s_cannonfoundry: { id: 'kanonengiesserei', slotId: 's_cannonfoundry', age: 6, build: buildKanonengiesserei, earthYard: true, work: KANONENGIESSEREI_WORK },
  s_gunsmith: { id: 'buechsenmacherei', slotId: 's_gunsmith', age: 6, build: buildBuechsenmacherei, earthYard: true, work: BUECHSENMACHEREI_WORK },
};
