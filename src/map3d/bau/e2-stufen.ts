// Ausbaustufen 2–5 der Gebäude aus Epoche 2: eigene Datei, die `stufen-laden.ts` erst lädt, wenn der Spielstand sie braucht.
import { AHNENFEUER_STUFEN } from './ahnenfeuer-stufen';
import { BRENNOFEN_STUFEN } from './brennofen-stufen';
import { STEINOFEN_STUFEN } from './steinofen-stufen';
import { TOEPFEREI_STUFEN } from './toepferei-stufen';
import { BRUNNEN_STUFEN } from './brunnen-stufen';
import { FELD_STUFEN } from './feld-stufen';
import { PFERCH_STUFEN } from './pferch-stufen';
import { FISCHER_STUFEN } from './fischer-stufen';
import { FORSTHAUS_STUFEN } from './forsthaus-stufen';
import { HEILER_STUFEN } from './heilerhuette-stufen';
import { LAGERHAUS_STUFEN } from './lagerhaus-stufen';
import { LEHMGRUBE_STUFEN } from './lehmgrube-stufen';
import { STEINMETZ_STUFEN } from './steinmetz-stufen';
import { SAEGEWERK_STUFEN } from './saegewerk-stufen';
import { STEINBRUCH_STUFEN } from './steinbruch-stufen';
import { KOEHLEREI_STUFEN } from './koehlerei-stufen';
import { SPITZENMACHER_STUFEN } from './spitzenmacher-stufen';
import { RUESTMACHER_STUFEN } from './ruestmacher-stufen';
import { SEILEREI_STUFEN } from './seilerei-stufen';
import { GERBEREI_STUFEN } from './gerberei-stufen';
import type { Stages } from './stufen';

export const STAGES: Record<string, Stages> = {
  k_ancestor: AHNENFEUER_STUFEN,
  k_hospital: HEILER_STUFEN,
  s_warehouse: LAGERHAUS_STUFEN,
  s_well: BRUNNEN_STUFEN,
  r_forest: FORSTHAUS_STUFEN,
  r_field: FELD_STUFEN,
  r_pen: PFERCH_STUFEN,
  r_fish: FISCHER_STUFEN,
  r_quarry: STEINBRUCH_STUFEN,
  r_clay: LEHMGRUBE_STUFEN,
  s_mason: STEINMETZ_STUFEN,
  s_sawmill: SAEGEWERK_STUFEN,
  s_charcoal: KOEHLEREI_STUFEN,
  s_brickkiln: BRENNOFEN_STUFEN,
  s_oven: STEINOFEN_STUFEN,
  s_pottery: TOEPFEREI_STUFEN,
  s_tipmaker: SPITZENMACHER_STUFEN,
  s_armorer: RUESTMACHER_STUFEN,
  s_ropery: SEILEREI_STUFEN,
  s_tannery: GERBEREI_STUFEN,
};
