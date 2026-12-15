import type { AgeDef } from '../engine/types';
import { balance } from './balance';

/**
 * Die 10 Epochen (Runde 3, Phase 1). Die Werte gelten für den Aufstieg IN diese Epoche.
 * Runde 3, Phase 4 (UMBAU-PLAN 2.5): Aufstieg nur noch über drei Bedingungen – Wellenziel (`wave`, aus
 * `balance.ageWaveTargets`), Tribut (`cost`, typische Güter der Epoche davor) und Epochen-Meilenstein (`milestone`, im
 * System, das die Epoche davor neu einführt). Epochen, deren System erst später kommt (Energie, Logistik, Teamjobs …),
 * tragen ihren Meilenstein mit ihrer Phase ein; bis dahin gelten Welle und Tribut. `residents` ist nur noch der Anker
 * der Bewohnerkosten (Phase 2.6).
 */
const W = balance.ageWaveTargets;
export const ages: AgeDef[] = [
  { n: 1, name: 'Urzeit', color: '#8a7a64', cost: {}, wave: 0, doctrines: [], desc: 'Holz, Nahrung, Steine, Schilf und die ersten Werkzeuge' },
  {
    n: 2, name: 'Jungsteinzeit', color: '#6f8a4a', wave: W[2], residents: 10,
    // Tribut aus Urzeit-Gütern (Seil, Fell, Jagdspeer statt nur Holz/Nahrung/Stein)
    cost: { logs: 200, food: 200, stone: 80, ropes: 30, fur: 25, huntspear: 10 },
    // Meilenstein: Die Urzeit führt Bewohner und Berufe ein – 4 Bewohner mit Hauptberuf (Level 4 in einer Tätigkeit)
    milestone: [{ mainJobs: 4 }],
    desc: 'Förster, Sägewerk, Seilerei, Steinbruch und Steinmetz, Fischer und Feld, Köhlerei. Stufe II aller Urzeit-Knoten wird möglich.',
    doctrines: [
      { id: 'craft', name: 'Handwerk', desc: '+15 % Produktion', effects: [{ type: 'stat', key: 'prod%:*', amount: 0.15 }] },
      { id: 'trade', name: 'Handel', desc: '−12 % Kosten', effects: [{ type: 'stat', key: 'cost%:*', amount: -0.12 }] },
      { id: 'war', name: 'Krieg', desc: '+25 % Kampfkraft', effects: [{ type: 'stat', key: 'power%', amount: 0.25 }] },
    ],
  },
  {
    n: 3, name: 'Bronzezeit', color: '#b0793a', wave: W[3], residents: 20,
    // Tribut aus Jungsteinzeit-Gütern (PK Epoche 2: Ziegel, Fladenbrot, Leder, Tongefäße, Holzkohle)
    cost: { planks: 60, blocks: 30, bricks: 40, flatbread: 40, leather: 15, pots: 10, coal: 30 },
    // Meilenstein: levelbare Forschung und der erste Beförderungsberuf (Förster, Köhler, Steinmetz …)
    milestone: [{ researchLevels: 8 }, { promotions: 3 }],
    desc: 'Kupfer, Zinn und Bronze, Weide mit Ochsen, Salz und Pökelfleisch, Flachs und Leinen, Schrift. Nahrung verdirbt, Ochsen treiben Gebäude an. Plattenwerk, Bogen und Pfeile.',
    doctrines: [
      { id: 'craft3', name: 'Zünfte', desc: '+20 % Produktion', effects: [{ type: 'stat', key: 'prod%:*', amount: 0.2 }] },
      { id: 'storage3', name: 'Vorratshaltung', desc: '+50 % Lagerplatz überall', effects: [{ type: 'stat', key: 'storage%:*', amount: 0.5 }] },
      { id: 'war3', name: 'Eroberung', desc: '+40 % Kampfkraft', effects: [{ type: 'stat', key: 'power%', amount: 0.4 }] },
    ],
  },
  {
    // Runde 3, Phase 5: Tribut aus den neuen Ketten der Bronzezeit (Bronze, Bronzewerkzeug, Pökelfleisch, Leinen, Platten,
    // Stoff); Meilenstein: Energie für 4 Gebäude und 150 Nahrung konserviert (Pökelfleisch, Lebenszeit)
    n: 4, name: 'Eisenzeit (Antike)', color: '#5b6470', wave: W[4], residents: 32,
    cost: { bronze: 120, chisel: 15, sickle: 15, saltmeat: 60, linen: 40, plates: 30, cloth: 30 },
    milestone: [{ energized: 4 }, { stat: 'made:preserved', gte: 150 }],
    desc: 'Rennofen und Grobschmiede (Eisen, Nägel), Mühle und Bäckerei, Räucherei, Blei, Wasserräder, Träger mit Karren und Straßen. Nebenprodukte blockieren. Gold, Münzen, Marmor, Glaube & Kultur.',
    doctrines: doctrines(4, 'Republik', 'Kult', 'Legion'),
  },
  {
    // Bedingungen des alten Antike-Aufstiegs (die Antike ist jetzt Teil der Eisenzeit) und Kosten des Mittelalters
    // Runde 3, Phase 6: Tribut aus den Ketten der Eisenzeit, Meilenstein: ein Heer (20 Soldaten, davon 10 Schwertkämpfer)
    // und 5 Träger im Einsatz (Logistik)
    n: 5, name: 'Mittelalter', color: '#6b4f8a', wave: W[5], residents: 45,
    cost: { iron: 150, nails: 150, bread: 50, smokedmeat: 60, leadpipe: 40, coins: 300, marble: 200, faith: 200 },
    milestone: [{ soldiers: 20 }, { soldiers: 10, unit: 'sword' }, { carriers: 5 }],
    desc: 'Stahl, Hafer und Pferde, Tuch, Balken, Mörtel, Ritter, Pechnase, Windmühle und Hammerwerk.',
    doctrines: doctrines(5, 'Gilden', 'Kirche', 'Lehnswesen'),
  },
  {
    // Runde 3, Phase 10 (PK Epoche 5): Tribut aus Stahl, Pferden und Quadern; Meilenstein: vier Teamjobs voll besetzt
    // (Zweimann-Säge, Großguss) und zehn Reiter in der Armee
    n: 6, name: 'Renaissance', color: '#2f7a7a', wave: W[6],
    cost: { steel: 400, horse: 30, blocks: 300 },
    milestone: [{ teams: 4 }, { soldiers: 10, cls: 'cavalry' }],
    desc: 'Papier, Bücher, Schießpulver, Steinkohle, Glas, Hochofen, Kanonenturm, Musketiere.',
    doctrines: doctrines(6, 'Kaufleute', 'Humanismus', 'Söldner'),
  },
  {
    // Runde 3, Phase 10 (PK Epoche 6): Tribut aus Büchern, Pulver und Glas; Meilenstein: 25 Forschungs-Level mit Büchern
    // und Aufklärung Stufe 5 (Wachturm mit Fernrohr)
    n: 7, name: 'Industrialisierung', color: '#7a4a32', wave: W[7],
    cost: { books: 200, gunpowder: 400, glass: 300 },
    milestone: [{ stat: 'research.books', gte: 25 }, { node: 'sc_spyglass' }],
    desc: 'Dampf, Fabriken, Förderbänder, Mörser.',
    doctrines: doctrines(7, 'Kapital', 'Aufklärung', 'Wehrpflicht'),
  },
  {
    n: 8, name: 'Moderne', color: '#3d5a8a', wave: W[8],
    cost: { goods: 600, steam: 1000, books: 1000, knowledge: 4e5 },
    desc: 'Öl, Strom, Elektroturm, Panzer.',
    doctrines: doctrines(8, 'Konzerne', 'Wissenschaft', 'Mobilmachung'),
  },
  {
    n: 9, name: 'Zukunft', color: '#2a8aa8', wave: W[9],
    cost: { fuel: 800, power: 2000, goods: 1500, knowledge: 1.5e6 },
    desc: 'Silizium, Chips, Fusion, Laserturm, Drohnen.',
    doctrines: doctrines(9, 'Automation', 'Singularität', 'Roboterarmee'),
  },
  {
    // Epoche 10 kommt mit Phase 13 (Magie, Glaube, Verderbnis, Meisterberufe). Bis dahin: Ring sichtbar, Aufstieg gesperrt.
    // Die Doktrin dieser Epoche ist die Weihe (Kirche / Unterwelt / Bann) – ebenfalls Phase 13.
    n: 10, name: 'Zeitalter der Magie und des Glaubens', color: '#8a4ac8', wave: W[10], locked: true,
    cost: { chips: 1000, power: 5000, faith: 1e4 },
    desc: 'Magie und Glaube, Verderbnis, Meisterberufe. Kommt später – danach wächst alles unendlich weiter.',
    doctrines: [],
  },
];

/** Drei Doktrinen je späterer Epoche: Wirtschaft, Geist, Krieg (je Epoche etwas stärker). */
function doctrines(n: number, eco: string, mind: string, war: string): AgeDef['doctrines'] {
  const k = 1 + (n - 4) * 0.25;
  return [
    { id: `eco${n}`, name: eco, desc: `+${Math.round(20 * k)} % Produktion`, effects: [{ type: 'stat', key: 'prod%:*', amount: 0.2 * k }] },
    {
      id: `mind${n}`, name: mind, desc: `+${Math.round(25 * k)} % Forschungstempo, Glaube und Kultur`,
      effects: [
        { type: 'stat', key: 'research%', amount: 0.25 * k },
        { type: 'stat', key: 'prod%:faith', amount: 0.25 * k },
        { type: 'stat', key: 'prod%:culture', amount: 0.25 * k },
      ],
    },
    { id: `war${n}`, name: war, desc: `+${Math.round(40 * k)} % Kampfkraft`, effects: [{ type: 'stat', key: 'power%', amount: 0.4 * k }] },
  ];
}
