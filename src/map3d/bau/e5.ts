// Neue Gebäude der Epoche 5 (Mittelalter) in der Karten-Tabelle: Gebäude → Platz.
import type { BauProbeSpec } from './buildings';
import { buildGestuet, GESTUET_WORK } from './gestuet';
import { buildHaferfeld, HAFERFELD_WORK } from './haferfeld';
import { buildSchaeferei, SCHAEFEREI_WORK } from './schaeferei';
import { buildStahlschmiede, STAHLSCHMIEDE_WORK } from './stahlschmiede';
import { buildBogner, BOGNER_WORK } from './bogner';
import { buildLeimsiederei, LEIMSIEDEREI_WORK } from './leimsiederei';
import { buildPechsiederei, PECHSIEDEREI_WORK } from './pechsiederei';
import { buildZimmerei, ZIMMEREI_WORK } from './zimmerei';
import { buildHammerwerk, HAMMERWERK_WORK } from './hammerwerk';
import { buildPlattnerei, PLATTNEREI_WORK } from './plattnerei';
import { buildStahllager, STAHLLAGER_WORK } from './stahllager';
import { buildGlockengiesserei, GLOCKENGIESSEREI_WORK } from './glockengiesserei';
import { buildSandgrube, SANDGRUBE_WORK } from './sandgrube';
import { buildKalkofen, KALKOFEN_WORK } from './kalkofen';
import { buildFaerberei, FAERBEREI_WORK } from './faerberei';
import { buildFaerbergarten, FAERBERGARTEN_WORK } from './faerbergarten';
import { buildMoertelmischer, MOERTELMISCHER_WORK } from './moertelmischer';
import { buildWalkmuehle, WALKMUEHLE_WORK } from './walkmuehle';

export const E5_BAU_SPECS: Record<string, BauProbeSpec> = {
  r_stud: { id: 'gestuet', slotId: 'r_stud', age: 5, build: buildGestuet, meadow: true, work: GESTUET_WORK },
  r_sheep: { id: 'schaeferei', slotId: 'r_sheep', age: 5, build: buildSchaeferei, meadow: true, work: SCHAEFEREI_WORK },
  r_oats: { id: 'haferfeld', slotId: 'r_oats', age: 5, build: buildHaferfeld, meadow: true, work: HAFERFELD_WORK },
  s_steelworks: { id: 'stahlschmiede', slotId: 's_steelworks', age: 5, build: buildStahlschmiede, earthYard: true, work: STAHLSCHMIEDE_WORK },
  s_hammer: { id: 'hammerwerk', slotId: 's_hammer', age: 5, build: buildHammerwerk, earthYard: true, work: HAMMERWERK_WORK },
  s_plater: { id: 'plattnerei', slotId: 's_plater', age: 5, build: buildPlattnerei, earthYard: true, work: PLATTNEREI_WORK },
  s_steelstore: { id: 'stahllager', slotId: 's_steelstore', age: 5, build: buildStahllager, earthYard: true, ownStock: true, work: STAHLLAGER_WORK },
  s_bellfoundry: { id: 'glockengiesserei', slotId: 's_bellfoundry', age: 5, build: buildGlockengiesserei, earthYard: true, work: GLOCKENGIESSEREI_WORK },
  s_longbow: { id: 'bogner', slotId: 's_longbow', age: 5, build: buildBogner, earthYard: true, work: BOGNER_WORK },
  s_glue: { id: 'leimsiederei', slotId: 's_glue', age: 5, build: buildLeimsiederei, earthYard: true, work: LEIMSIEDEREI_WORK },
  s_pitch: { id: 'pechsiederei', slotId: 's_pitch', age: 5, build: buildPechsiederei, earthYard: true, work: PECHSIEDEREI_WORK },
  s_carpentry: { id: 'zimmerei', slotId: 's_carpentry', age: 5, build: buildZimmerei, earthYard: true, work: ZIMMEREI_WORK },
  r_sand: { id: 'sandgrube', slotId: 'r_sand', age: 5, build: buildSandgrube, earthYard: true, work: SANDGRUBE_WORK },
  s_limekiln: { id: 'kalkofen', slotId: 's_limekiln', age: 5, build: buildKalkofen, earthYard: true, work: KALKOFEN_WORK },
  s_mortar: { id: 'moertelmischer', slotId: 's_mortar', age: 5, build: buildMoertelmischer, earthYard: true, work: MOERTELMISCHER_WORK },
  s_fulling: { id: 'walkmuehle', slotId: 's_fulling', age: 5, build: buildWalkmuehle, earthYard: true, work: WALKMUEHLE_WORK },
  s_dyeworks: { id: 'faerberei', slotId: 's_dyeworks', age: 5, build: buildFaerberei, earthYard: true, work: FAERBEREI_WORK },
  r_dyegarden: { id: 'faerbergarten', slotId: 'r_dyegarden', age: 5, build: buildFaerbergarten, meadow: true, work: FAERBERGARTEN_WORK },
};
