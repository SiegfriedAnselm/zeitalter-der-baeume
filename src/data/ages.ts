import type { AgeDef } from '../engine/types';

/**
 * Die 9 Zeitalter. `cost` und `levels` gelten für den Aufstieg IN dieses Zeitalter.
 * Zeitalter 4–9 werden in Meilenstein 8 mit Inhalten gefüllt.
 */
export const ages: AgeDef[] = [
  { n: 1, name: 'Steinzeit', color: '#8a7a64', cost: {}, levels: 0, doctrines: [], desc: 'Holz, Stein, Nahrung' },
  {
    n: 2, name: 'Bronzezeit', color: '#b0793a', levels: 18,
    cost: { plates: 10, food: 100, stone: 60 },
    desc: 'Kupfer, Zinn und Bronze, Wissen. Stufe II aller Knoten wird möglich.',
    doctrines: [
      { id: 'craft', name: 'Handwerk', desc: '+15 % Produktion', effects: [{ type: 'stat', key: 'prod%:*', amount: 0.15 }] },
      { id: 'trade', name: 'Handel', desc: '−12 % Kosten', effects: [{ type: 'stat', key: 'cost%:*', amount: -0.12 }] },
      { id: 'war', name: 'Krieg', desc: '+25 % Kampfkraft', effects: [{ type: 'stat', key: 'power%', amount: 0.25 }] },
    ],
  },
  {
    n: 3, name: 'Eisenzeit', color: '#5b6470', levels: 55,
    cost: { bronze: 120, tools: 40, knowledge: 200, blocks: 60, bread: 100 },
    desc: 'Eisenerz, Kohle, Eisen, Gold. Stufe III wird möglich.',
    doctrines: [
      { id: 'craft3', name: 'Zünfte', desc: '+20 % Produktion', effects: [{ type: 'stat', key: 'prod%:*', amount: 0.2 }] },
      { id: 'storage3', name: 'Vorratshaltung', desc: '+50 % Lagerplatz überall', effects: [{ type: 'stat', key: 'storage%:*', amount: 0.5 }] },
      { id: 'war3', name: 'Eroberung', desc: '+40 % Kampfkraft', effects: [{ type: 'stat', key: 'power%', amount: 0.4 }] },
    ],
  },
  { n: 4, name: 'Antike', color: '#a88a3c', cost: { iron: 1500, coins: 400, knowledge: 4000 }, levels: 120, doctrines: [], desc: 'Marmor, Gold, Glaube; Wunder; Ballista' },
  { n: 5, name: 'Mittelalter', color: '#6b4f8a', cost: { iron: 2e4 }, levels: 180, doctrines: [], desc: 'Stahl, Burgen; Ritter; Trebuchet' },
  { n: 6, name: 'Renaissance', color: '#2f7a7a', cost: { iron: 2e5 }, levels: 250, doctrines: [], desc: 'Schießpulver, Bücher; Kanonenturm; Musketiere' },
  { n: 7, name: 'Industrie', color: '#7a4a32', cost: { iron: 2e6 }, levels: 330, doctrines: [], desc: 'Dampf, Fabriken; Mörser; Eisenbahn' },
  { n: 8, name: 'Moderne', color: '#3d5a8a', cost: { iron: 2e7 }, levels: 420, doctrines: [], desc: 'Öl, Strom; Elektroturm; Panzer' },
  { n: 9, name: 'Zukunft', color: '#2a8aa8', cost: { iron: 2e8 }, levels: 520, doctrines: [], desc: 'Silizium, Fusion; Laserturm; Drohnen' },
];
