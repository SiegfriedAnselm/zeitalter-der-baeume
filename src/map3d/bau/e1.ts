// Epoche 1 (Urzeit): Tabelle der Gebäude im Code. Jedes Gebäude hat eine eigene Datei; gemeinsame Teile stehen in
// `urzeit.ts` (Farben, Holz, Feuer), `krieger.ts` (Waffen, Banner, Fackeln), `lager.ts` (Dächer, Garben, Füllstand),
// `natur.ts` (Büsche, Bäume, Schilf) und `ufer.ts` (Lage am Fluss).
import type { BauProbeSpec } from './buildings';
import { buildHolzfaellerplatz } from './holzfaellerplatz';
import { buildHolzlager } from './holzlager';
import { buildJagdgrund } from './jagdgrund';
import { buildKaserne } from './kaserne';
import { buildKriegerlager } from './kriegerlager';
import { buildLagerfeuer } from './lagerfeuer';
import { buildRathaus } from './rathaus';
import { buildSammelplatz } from './sammelplatz';
import { buildSchiesshaus } from './schiesshaus';
import { buildSchilflager } from './schilflager';
import { buildSchilfsammler } from './schilfsammler';
import { buildSteinlager } from './steinlager';
import { buildSteinsammler } from './steinsammler';
import { buildVorratsgrube } from './vorratsgrube';
import { buildWaffenkammer } from './waffenkammer';
import { buildWerkplatz } from './werkplatz';
import { buildWerkzeuglager } from './werkzeuglager';
import { buildWohnhaus } from './wohnhaus';

export const E1_BAU_SPECS: Record<string, BauProbeSpec> = {
  k_fire: { id: 'lagerfeuer', slotId: 'k_fire', age: 1, build: buildLagerfeuer, earthYard: true },
  k_house1: { id: 'wohnhaus', slotId: 'k_house1', age: 1, build: buildWohnhaus, tierBy: 'age', earthYard: true },
  k_townhall: { id: 'rathaus', slotId: 'k_townhall', age: 1, build: buildRathaus, earthYard: true },
  k_barracks: { id: 'kaserne', slotId: 'k_barracks', age: 1, build: buildKaserne, earthYard: true },
  k_range: { id: 'schiesshaus', slotId: 'k_range', age: 1, build: buildSchiesshaus, earthYard: true },
  k_camp: { id: 'kriegerlager', slotId: 'k_camp', age: 1, build: buildKriegerlager, earthYard: true },
  s_stonestore: { id: 'steinlager', slotId: 's_stonestore', age: 1, build: buildSteinlager, ownStock: true, earthYard: true },
  s_toolstore: { id: 'werkzeuglager', slotId: 's_toolstore', age: 1, build: buildWerkzeuglager, ownStock: true, earthYard: true },
  s_woodstore: { id: 'holzlager', slotId: 's_woodstore', age: 1, build: buildHolzlager, ownStock: true, earthYard: true },
  s_reedstore: { id: 'schilflager', slotId: 's_reedstore', age: 1, build: buildSchilflager, ownStock: true, earthYard: true },
  s_armorystore: { id: 'waffenkammer', slotId: 's_armorystore', age: 1, build: buildWaffenkammer, ownStock: true, earthYard: true },
  s_granary: { id: 'vorratsgrube', slotId: 's_granary', age: 1, build: buildVorratsgrube, ownStock: true, earthYard: true },
  s_workbench: { id: 'werkplatz', slotId: 's_workbench', age: 1, build: buildWerkplatz, earthYard: true },
  r_lumber: { id: 'holzfaeller', slotId: 'r_lumber', age: 1, build: buildHolzfaellerplatz, earthYard: true },
  r_hunt: { id: 'jagdgrund', slotId: 'r_hunt', age: 1, build: buildJagdgrund, earthYard: true },
  r_bushes: { id: 'sammelplatz', slotId: 'r_bushes', age: 1, build: buildSammelplatz, earthYard: true },
  r_stones: { id: 'steinsammler', slotId: 'r_stones', age: 1, build: buildSteinsammler, earthYard: true },
  r_reeds: { id: 'schilfsammler', slotId: 'r_reeds', age: 1, build: buildSchilfsammler, fixedScale: true, waterReach: 3, earthYard: true },
};
