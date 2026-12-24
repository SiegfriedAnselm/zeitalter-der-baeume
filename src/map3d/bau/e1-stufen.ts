// Ausbaustufen 2–6 der Gebäude aus Epoche 1: eigene Datei, die `stufen-laden.ts` erst lädt, wenn der Spielstand sie braucht.
import { HOLZFAELLER_STUFEN } from './holzfaellerplatz-stufen';
import { HOLZLAGER_STUFEN } from './holzlager-stufen';
import { JAGDGRUND_STUFEN } from './jagdgrund-stufen';
import { KASERNE_STUFEN } from './kaserne-stufen';
import { KRIEGERLAGER_STUFEN } from './kriegerlager-stufen';
import { LAGERFEUER_STUFEN } from './lagerfeuer-stufen';
import { RATHAUS_STUFEN } from './rathaus-stufen';
import { SAMMELPLATZ_STUFEN } from './sammelplatz-stufen';
import { SCHIESSHAUS_STUFEN } from './schiesshaus-stufen';
import { SCHILFLAGER_STUFEN } from './schilflager-stufen';
import { SCHILFSAMMLER_STUFEN } from './schilfsammler-stufen';
import { STEINLAGER_STUFEN } from './steinlager-stufen';
import { STEINSAMMLER_STUFEN } from './steinsammler-stufen';
import { VORRATSGRUBE_STUFEN } from './vorratsgrube-stufen';
import { WAFFENKAMMER_STUFEN } from './waffenkammer-stufen';
import { WERKPLATZ_STUFEN } from './werkplatz-stufen';
import { WERKZEUGLAGER_STUFEN } from './werkzeuglager-stufen';
import { WOHNHAUS_STUFEN } from './wohnhaus-stufen';
import type { Stages } from './stufen';

export const STAGES: Record<string, Stages> = {
  k_fire: LAGERFEUER_STUFEN,
  k_house1: WOHNHAUS_STUFEN,
  k_townhall: RATHAUS_STUFEN,
  k_barracks: KASERNE_STUFEN,
  k_range: SCHIESSHAUS_STUFEN,
  k_camp: KRIEGERLAGER_STUFEN,
  s_stonestore: STEINLAGER_STUFEN,
  s_toolstore: WERKZEUGLAGER_STUFEN,
  s_woodstore: HOLZLAGER_STUFEN,
  s_reedstore: SCHILFLAGER_STUFEN,
  s_armorystore: WAFFENKAMMER_STUFEN,
  s_granary: VORRATSGRUBE_STUFEN,
  s_workbench: WERKPLATZ_STUFEN,
  r_lumber: HOLZFAELLER_STUFEN,
  r_hunt: JAGDGRUND_STUFEN,
  r_bushes: SAMMELPLATZ_STUFEN,
  r_stones: STEINSAMMLER_STUFEN,
  r_reeds: SCHILFSAMMLER_STUFEN,
};
