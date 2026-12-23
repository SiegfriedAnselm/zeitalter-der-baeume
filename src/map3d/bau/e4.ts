// Epoche 4 (Eisenzeit, Antike): Tabelle der Gebäude im Code. Gemeinsame Teile stehen in `antike.ts` (Marmor, Säulen, Gebälk, Ziegeldach,
// Figuren, Bäume), der Rahmen mit Feuern, Wasser, Mauern und Dachkrone in `antikhof.ts`,
// runde Bauteile, Schrift, Masken, Pferde und Schriftrollen in `kultur.ts`,
// alles rund ums Schmieden (glühendes Metall, Funken, Dampf, Amboss, Schwerter, Schilde, Werkzeug) in `esse.ts`,
// Berge, gemauerte Stollenportale und Loren in `bergwerk.ts`, alles Ägyptische (Pyramidensteine, Pylone, Sphinx, Palmen, Zeichen, Barke) in `aegypten.ts`.
// Hauptgebäude Stufe 4 = `saeulenhof.ts` (über `buildHalle`), sein Baum = `ahnenbaum.ts`; der Tempel steht noch in `buildings.ts`.
import { BAECKEREI_WORK, buildBaeckerei } from './baeckerei';
import { buildRaeucherei, RAEUCHEREI_WORK } from './raeucherei';
import { buildSiederei, SIEDEREI_WORK } from './siederei';
import { buildMarmorlager, MARMORLAGER_WORK } from './marmorlager';
import { buildSteinschleiferei, STEINSCHLEIFEREI_WORK } from './steinschleiferei';
import { buildWagnerei, WAGNEREI_WORK } from './wagnerei';
import { buildWegebau, WEGEBAU_WORK } from './wegebau';
import { buildPyramide, PYRAMIDE_WORK } from './pyramide';
import { buildBildhauer } from './bildhauer';
import type { BauProbeSpec } from './buildings';
import { buildBleihuette } from './bleihuette';
import { buildBleimine } from './bleimine';
import { buildEisenmine } from './eisenmine';
import { buildFestplatz } from './festplatz';
import { buildGoldmine } from './goldmine';
import { buildGoldwaesche } from './goldwaesche';
import { buildKriegsschmiede } from './kriegsschmiede';
import { buildLyzeum } from './lyzeum';
import { buildMarmorbruch } from './marmorbruch';
import { buildMuenzpraegung } from './muenzpraegung';
import { buildPilgerweg } from './pilgerweg';
import { buildPriesterhaus } from './priesterhaus';
import { buildRennofen } from './rennofen';
import { buildSchatzkammer } from './schatzkammer';
import { buildSchmiede } from './schmiede';
import { buildSchrein } from './schrein';
import { buildTheater } from './theater';
import { buildVolksbildung } from './volksbildung';
import { buildWaffenschmiede } from './waffenschmiede';
import { buildMuehle } from './muehle';
import { buildWasserrad } from './wasserrad';
import { buildWerkstatt } from './werkstatt';
import { buildZeugschmiede } from './zeugschmiede';

export const E4_BAU_SPECS: Record<string, BauProbeSpec> = {
  s_shrine: { id: 'schrein', slotId: 's_shrine', age: 4, build: buildSchrein, earthYard: true },
  k_priests: { id: 'priesterhaus', slotId: 'k_priests', age: 4, build: buildPriesterhaus, earthYard: true },
  k_pilgrims: { id: 'pilgerweg', slotId: 'k_pilgrims', age: 4, build: buildPilgerweg, earthYard: true },
  k_university: { id: 'lyzeum', slotId: 'k_university', age: 4, build: buildLyzeum, earthYard: true },
  s_theater: { id: 'theater', slotId: 's_theater', age: 4, build: buildTheater, earthYard: true },
  s_schools: { id: 'volksbildung', slotId: 's_schools', age: 4, build: buildVolksbildung, earthYard: true },
  s_festivals: { id: 'festplatz', slotId: 's_festivals', age: 4, build: buildFestplatz, earthYard: true },
  s_artists: { id: 'bildhauer', slotId: 's_artists', age: 4, build: buildBildhauer, earthYard: true },
  s_forge: { id: 'schmiede', slotId: 's_forge', age: 4, build: buildSchmiede, earthYard: true },
  k_smithy: { id: 'kriegsschmiede', slotId: 'k_smithy', age: 4, build: buildKriegsschmiede, earthYard: true },
  s_weaponsmith: { id: 'waffenschmiede', slotId: 's_weaponsmith', age: 4, build: buildWaffenschmiede, earthYard: true },
  s_toolsmith: { id: 'zeugschmiede', slotId: 's_toolsmith', age: 4, build: buildZeugschmiede, earthYard: true },
  k_workshop: { id: 'werkstatt', slotId: 'k_workshop', age: 4, build: buildWerkstatt, earthYard: true },
  r_iron: { id: 'eisenmine', slotId: 'r_iron', age: 4, build: buildEisenmine, earthYard: true },
  r_lead: { id: 'bleimine', slotId: 'r_lead', age: 4, build: buildBleimine, earthYard: true },
  r_goldmine: { id: 'goldmine', slotId: 'r_goldmine', age: 4, build: buildGoldmine, earthYard: true },
  r_marble: { id: 'marmorbruch', slotId: 'r_marble', age: 4, build: buildMarmorbruch, earthYard: true },
  s_bloomery: { id: 'rennofen', slotId: 's_bloomery', age: 4, build: buildRennofen, earthYard: true },
  s_erz_res1: { id: 'bleihuette', slotId: 's_erz_res1', age: 4, build: buildBleihuette, earthYard: true },
  s_mint: { id: 'muenzpraegung', slotId: 's_mint', age: 4, build: buildMuenzpraegung, earthYard: true },
  s_treasury: { id: 'schatzkammer', slotId: 's_treasury', age: 4, build: buildSchatzkammer, ownStock: true, earthYard: true },
  s_mill: { id: 'muehle', slotId: 's_mill', age: 4, build: buildMuehle, earthYard: true },
  r_goldpan: { id: 'goldwaesche', slotId: 'r_goldpan', age: 4, build: buildGoldwaesche, earthYard: true },
  s_bakery: { id: 'baeckerei', slotId: 's_bakery', age: 4, build: buildBaeckerei, earthYard: true, work: BAECKEREI_WORK },
  s_smokehouse: { id: 'raeucherei', slotId: 's_smokehouse', age: 4, build: buildRaeucherei, earthYard: true, work: RAEUCHEREI_WORK },
  s_potash: { id: 'siederei', slotId: 's_potash', age: 4, build: buildSiederei, earthYard: true, work: SIEDEREI_WORK },
  s_marblestore: { id: 'marmorlager', slotId: 's_marblestore', age: 4, build: buildMarmorlager, ownStock: true, earthYard: true, work: MARMORLAGER_WORK },
  s_polisher: { id: 'steinschleiferei', slotId: 's_polisher', age: 4, build: buildSteinschleiferei, earthYard: true, work: STEINSCHLEIFEREI_WORK },
  s_cartwright: { id: 'wagnerei', slotId: 's_cartwright', age: 4, build: buildWagnerei, earthYard: true, work: WAGNEREI_WORK },
  s_roads: { id: 'wegebau', slotId: 's_roads', age: 4, build: buildWegebau, earthYard: true, work: WEGEBAU_WORK },
  r_pyramid: { id: 'pyramide', slotId: 'r_pyramid', age: 4, build: buildPyramide, earthYard: true, work: PYRAMIDE_WORK },
  // ein Modell, je Platz in den Fluss gedreht; Rinne und Becken reichen bis ans Ufer der Stadtseite
  ...Object.fromEntries(['f_wheel1', 'f_wheel2', 'f_wheel3', 'f_wheel4'].map((slotId): [string, BauProbeSpec] => [slotId, { id: 'wasserrad', slotId, age: 4, build: buildWasserrad(slotId), fixedScale: true, waterReach: 7.4 }])),
};
