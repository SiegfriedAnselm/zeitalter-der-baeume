import type { AgeDef } from '../engine/types';

/** Die 9 Zeitalter. Kosten = Aufstieg IN dieses Zeitalter. Werte werden in Meilenstein 4 balanciert. */
export const ages: AgeDef[] = [
  { n: 1, name: 'Steinzeit', color: '#8a7a64', cost: {}, levels: 0, doctrines: [], desc: 'Holz, Stein, Nahrung' },
  { n: 2, name: 'Bronzezeit', color: '#b0793a', cost: { planks: 500, plates: 100 }, levels: 25, doctrines: [], desc: 'Kupfer, Zinn und Bronze; Kaserne; Bogenturm' },
  { n: 3, name: 'Eisenzeit', color: '#5b6470', cost: { plates: 5000 }, levels: 60, doctrines: [], desc: 'Eisenerz, Kohle, Eisen; Schmiede; Feuerturm' },
  { n: 4, name: 'Antike', color: '#a88a3c', cost: { plates: 50000 }, levels: 110, doctrines: [], desc: 'Marmor, Gold, Glaube; Wunder; Ballista' },
  { n: 5, name: 'Mittelalter', color: '#6b4f8a', cost: { plates: 5e5 }, levels: 170, doctrines: [], desc: 'Stahl, Burgen; Ritter; Trebuchet' },
  { n: 6, name: 'Renaissance', color: '#2f7a7a', cost: { plates: 5e6 }, levels: 240, doctrines: [], desc: 'Schießpulver, Bücher; Kanonenturm; Musketiere' },
  { n: 7, name: 'Industrie', color: '#7a4a32', cost: { plates: 5e7 }, levels: 320, doctrines: [], desc: 'Dampf, Fabriken; Mörser; Eisenbahn' },
  { n: 8, name: 'Moderne', color: '#3d5a8a', cost: { plates: 5e8 }, levels: 410, doctrines: [], desc: 'Öl, Strom; Elektroturm; Panzer' },
  { n: 9, name: 'Zukunft', color: '#2a8aa8', cost: { plates: 5e9 }, levels: 510, doctrines: [], desc: 'Silizium, Fusion; Laserturm; Drohnen' },
];
