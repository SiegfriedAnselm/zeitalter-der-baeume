// Epoche 2 (Jungsteinzeit): Tabelle der Gebäude im Code. Gemeinsame Teile stehen in `jungstein.ts` (Lehmputz, gestuftes Strohdach,
// Flechtzaun, bemalte Gefäße), `landbau.ts` (Getreide, Furchen, Heu, Tröge), `fels.ts` (Blöcke, Leitern, Reliefs) `ofen.ts` (Ofenmund, Ziegel, Holzkohle, Feuer),
// `holz.ts` (Bretter, Spaltholz), `leder.ts` (Panzer, Helme, Häute), `fasern.ts` (Seile, Zöpfe, Netze, Reusen) und `werkhof.ts` (Rahmen für Werkplätze mit Banner und Fackeln); Hauptgebäude Stufe 2 = `langhaus.ts` (über `buildHalle`), sein Baum = `ahnenbaum.ts`.
import { buildAhnenfeuer } from './ahnenfeuer';
import { buildBrennofen } from './brennofen';
import { buildBrunnen } from './brunnen';
import type { BauProbeSpec } from './buildings';
import { buildFeld } from './feld';
import { buildFischer } from './fischer';
import { buildForsthaus } from './forsthaus';
import { buildGerberei } from './gerberei';
import { buildHeilerhuette } from './heilerhuette';
import { buildKoehlerei } from './koehlerei';
import { buildLagerhaus } from './lagerhaus';
import { buildLehmgrube } from './lehmgrube';
import { buildPferch } from './pferch';
import { buildRuestmacher } from './ruestmacher';
import { buildSaegewerk } from './saegewerk';
import { buildSeilerei } from './seilerei';
import { buildSpitzenmacher } from './spitzenmacher';
import { buildSteinbruch } from './steinbruch';
import { buildSteinmetz } from './steinmetz';
import { buildSteinofen } from './steinofen';

export const E2_BAU_SPECS: Record<string, BauProbeSpec> = {
  k_ancestor: { id: 'ahnenfeuer', slotId: 'k_ancestor', age: 2, build: buildAhnenfeuer, earthYard: true },
  k_hospital: { id: 'heilerhuette', slotId: 'k_hospital', age: 2, build: buildHeilerhuette, earthYard: true },
  s_warehouse: { id: 'lagerhaus', slotId: 's_warehouse', age: 2, build: buildLagerhaus, ownStock: true, earthYard: true },
  r_forest: { id: 'forsthaus', slotId: 'r_forest', age: 2, build: buildForsthaus, earthYard: true },
  r_field: { id: 'feld', slotId: 'r_field', age: 2, build: buildFeld, earthYard: true },
  r_pen: { id: 'pferch', slotId: 'r_pen', age: 2, build: buildPferch, earthYard: true },
  r_quarry: { id: 'steinbruch', slotId: 'r_quarry', age: 2, build: buildSteinbruch, earthYard: true },
  r_clay: { id: 'lehmgrube', slotId: 'r_clay', age: 2, build: buildLehmgrube, earthYard: true },
  s_mason: { id: 'steinmetz', slotId: 's_mason', age: 2, build: buildSteinmetz, earthYard: true },
  s_well: { id: 'brunnen', slotId: 's_well', age: 2, build: buildBrunnen, earthYard: true },
  s_charcoal: { id: 'koehlerei', slotId: 's_charcoal', age: 2, build: buildKoehlerei, earthYard: true },
  s_brickkiln: { id: 'brennofen', slotId: 's_brickkiln', age: 2, build: buildBrennofen, earthYard: true },
  s_oven: { id: 'steinofen', slotId: 's_oven', age: 2, build: buildSteinofen, earthYard: true },
  s_sawmill: { id: 'saegewerk', slotId: 's_sawmill', age: 2, build: buildSaegewerk, earthYard: true },
  s_tipmaker: { id: 'spitzenmacher', slotId: 's_tipmaker', age: 2, build: buildSpitzenmacher, earthYard: true },
  s_armorer: { id: 'ruestmacher', slotId: 's_armorer', age: 2, build: buildRuestmacher, earthYard: true },
  s_ropery: { id: 'seilerei', slotId: 's_ropery', age: 2, build: buildSeilerei, earthYard: true },
  s_tannery: { id: 'gerberei', slotId: 's_tannery', age: 2, build: buildGerberei, earthYard: true },
  r_fish: { id: 'fischer', slotId: 'r_fish', age: 2, build: buildFischer, fixedScale: true, waterReach: 3.5, earthYard: true },
};
