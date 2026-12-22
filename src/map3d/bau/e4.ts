// Epoche 4 (Eisenzeit, Antike): Tabelle der Gebäude im Code. Gemeinsame Teile stehen in `antike.ts` (Marmor, Säulen, Gebälk, Ziegeldach,
// Figuren, Bäume), der Rahmen mit Feuern, Wasser, Mauern und Dachkrone in `antikhof.ts`.
// Hauptgebäude Stufe 4 = `saeulenhof.ts` (über `buildHalle`), sein Baum = `ahnenbaum.ts`; der Tempel steht noch in `buildings.ts`.
import type { BauProbeSpec } from './buildings';
import { buildPilgerweg } from './pilgerweg';
import { buildPriesterhaus } from './priesterhaus';
import { buildSchrein } from './schrein';

export const E4_BAU_SPECS: Record<string, BauProbeSpec> = {
  s_shrine: { id: 'schrein', slotId: 's_shrine', age: 4, build: buildSchrein, earthYard: true },
  k_priests: { id: 'priesterhaus', slotId: 'k_priests', age: 4, build: buildPriesterhaus, earthYard: true },
  k_pilgrims: { id: 'pilgerweg', slotId: 'k_pilgrims', age: 4, build: buildPilgerweg, earthYard: true },
};
