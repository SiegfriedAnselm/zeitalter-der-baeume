// Epoche 1 (Urzeit): Tabelle der Gebäude im Code. Jedes Gebäude hat eine eigene Datei; gemeinsame Teile stehen in
// `urzeit.ts` (Farben, Holz, Feuer), `krieger.ts` (Waffen, Banner, Fackeln), `lager.ts` (Dächer, Garben, Füllstand),
// `natur.ts` (Büsche, Bäume, Schilf) und `ufer.ts` (Lage am Fluss).
import type { BauProbeSpec } from './buildings';
import { buildHolzfaellerplatz } from './holzfaellerplatz';
import { HOLZFAELLER_STUFEN } from './holzfaellerplatz-stufen';
import { buildHolzlager } from './holzlager';
import { HOLZLAGER_STUFEN } from './holzlager-stufen';
import { buildJagdgrund } from './jagdgrund';
import { JAGDGRUND_STUFEN } from './jagdgrund-stufen';
import { buildKaserne } from './kaserne';
import { KASERNE_STUFEN } from './kaserne-stufen';
import { buildKriegerlager } from './kriegerlager';
import { KRIEGERLAGER_STUFEN } from './kriegerlager-stufen';
import { buildLagerfeuer } from './lagerfeuer';
import { LAGERFEUER_STUFEN } from './lagerfeuer-stufen';
import { buildRathaus } from './rathaus';
import { RATHAUS_STUFEN } from './rathaus-stufen';
import { buildSammelplatz } from './sammelplatz';
import { SAMMELPLATZ_STUFEN } from './sammelplatz-stufen';
import { buildSchiesshaus } from './schiesshaus';
import { SCHIESSHAUS_STUFEN } from './schiesshaus-stufen';
import { buildSchilflager } from './schilflager';
import { SCHILFLAGER_STUFEN } from './schilflager-stufen';
import { buildSchilfsammler } from './schilfsammler';
import { SCHILFSAMMLER_STUFEN } from './schilfsammler-stufen';
import { buildSteinlager } from './steinlager';
import { STEINLAGER_STUFEN } from './steinlager-stufen';
import { STEINSAMMLER_STUFEN } from './steinsammler-stufen';
import { buildSteinsammler } from './steinsammler';
import { buildVorratsgrube } from './vorratsgrube';
import { VORRATSGRUBE_STUFEN } from './vorratsgrube-stufen';
import { buildWaffenkammer } from './waffenkammer';
import { WAFFENKAMMER_STUFEN } from './waffenkammer-stufen';
import { staged, stageWork } from './stufen';
import { buildWerkplatz } from './werkplatz';
import { WERKPLATZ_STUFEN } from './werkplatz-stufen';
import { buildWerkzeuglager } from './werkzeuglager';
import { WERKZEUGLAGER_STUFEN } from './werkzeuglager-stufen';
import { buildWohnhaus } from './wohnhaus';
import { WOHNHAUS_STUFEN } from './wohnhaus-stufen';

export const E1_BAU_SPECS: Record<string, BauProbeSpec> = {
  k_fire: { id: 'lagerfeuer', slotId: 'k_fire', age: 1, build: staged(buildLagerfeuer, LAGERFEUER_STUFEN), workTier: stageWork(LAGERFEUER_STUFEN), earthYard: true },
  k_house1: { id: 'wohnhaus', slotId: 'k_house1', age: 1, build: staged(buildWohnhaus, WOHNHAUS_STUFEN, 'age'), workTier: stageWork(WOHNHAUS_STUFEN), tierBy: 'age', earthYard: true },
  k_townhall: { id: 'rathaus', slotId: 'k_townhall', age: 1, build: staged(buildRathaus, RATHAUS_STUFEN), workTier: stageWork(RATHAUS_STUFEN), earthYard: true },
  k_barracks: { id: 'kaserne', slotId: 'k_barracks', age: 1, build: staged(buildKaserne, KASERNE_STUFEN), workTier: stageWork(KASERNE_STUFEN), earthYard: true },
  k_range: { id: 'schiesshaus', slotId: 'k_range', age: 1, build: staged(buildSchiesshaus, SCHIESSHAUS_STUFEN), workTier: stageWork(SCHIESSHAUS_STUFEN), earthYard: true },
  k_camp: { id: 'kriegerlager', slotId: 'k_camp', age: 1, build: staged(buildKriegerlager, KRIEGERLAGER_STUFEN), workTier: stageWork(KRIEGERLAGER_STUFEN), earthYard: true },
  s_stonestore: { id: 'steinlager', slotId: 's_stonestore', age: 1, build: staged(buildSteinlager, STEINLAGER_STUFEN), workTier: stageWork(STEINLAGER_STUFEN), ownStock: true, earthYard: true },
  s_toolstore: { id: 'werkzeuglager', slotId: 's_toolstore', age: 1, build: staged(buildWerkzeuglager, WERKZEUGLAGER_STUFEN), workTier: stageWork(WERKZEUGLAGER_STUFEN), ownStock: true, earthYard: true },
  s_woodstore: { id: 'holzlager', slotId: 's_woodstore', age: 1, build: staged(buildHolzlager, HOLZLAGER_STUFEN), workTier: stageWork(HOLZLAGER_STUFEN), ownStock: true, earthYard: true },
  s_reedstore: { id: 'schilflager', slotId: 's_reedstore', age: 1, build: staged(buildSchilflager, SCHILFLAGER_STUFEN), workTier: stageWork(SCHILFLAGER_STUFEN), ownStock: true, earthYard: true },
  s_armorystore: { id: 'waffenkammer', slotId: 's_armorystore', age: 1, build: staged(buildWaffenkammer, WAFFENKAMMER_STUFEN), workTier: stageWork(WAFFENKAMMER_STUFEN), ownStock: true, earthYard: true },
  s_granary: { id: 'vorratsgrube', slotId: 's_granary', age: 1, build: staged(buildVorratsgrube, VORRATSGRUBE_STUFEN), workTier: stageWork(VORRATSGRUBE_STUFEN), ownStock: true, earthYard: true },
  s_workbench: { id: 'werkplatz', slotId: 's_workbench', age: 1, build: staged(buildWerkplatz, WERKPLATZ_STUFEN), workTier: stageWork(WERKPLATZ_STUFEN), earthYard: true },
  r_lumber: { id: 'holzfaeller', slotId: 'r_lumber', age: 1, build: staged(buildHolzfaellerplatz, HOLZFAELLER_STUFEN), workTier: stageWork(HOLZFAELLER_STUFEN), earthYard: true },
  r_hunt: { id: 'jagdgrund', slotId: 'r_hunt', age: 1, build: staged(buildJagdgrund, JAGDGRUND_STUFEN), workTier: stageWork(JAGDGRUND_STUFEN), earthYard: true },
  r_bushes: { id: 'sammelplatz', slotId: 'r_bushes', age: 1, build: staged(buildSammelplatz, SAMMELPLATZ_STUFEN), workTier: stageWork(SAMMELPLATZ_STUFEN), earthYard: true },
  r_stones: { id: 'steinsammler', slotId: 'r_stones', age: 1, build: staged(buildSteinsammler, STEINSAMMLER_STUFEN), workTier: stageWork(STEINSAMMLER_STUFEN), earthYard: true },
  r_reeds: { id: 'schilfsammler', slotId: 'r_reeds', age: 1, build: staged(buildSchilfsammler, SCHILFSAMMLER_STUFEN), workTier: stageWork(SCHILFSAMMLER_STUFEN), fixedScale: true, waterReach: 3, earthYard: true },
};
