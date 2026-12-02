import type { ResearchDef } from '../engine/types';

/**
 * Forschung (Reich Wissen). Kostet Wissen und Zeit; Heureka halbiert die Zeit.
 * Wissenskosten wachsen grob ×4 je Zeitalter, Zeiten von Minuten zu Stunden.
 */
export const research: ResearchDef[] = [
  // ---------------------------------------------------------------- Bronzezeit
  {
    id: 'writing', category: 'r_society', ring: 2, name: 'Schrift', icon: 'scroll', knowledge: 30, time: 90,
    desc: 'Wissen bleibt erhalten: +15 % Wissen.',
    eureka: { cond: { node: 'scribe' }, text: 'Der erste Schreiber ist eingestellt' },
    effects: [{ type: 'stat', key: 'prod%:knowledge', amount: 0.15 }],
  },
  {
    id: 'pottery', category: 'r_craft', ring: 2, name: 'Töpferei', icon: 'food', knowledge: 40, time: 120,
    desc: 'Krüge und Vorratsgefäße: +25 % Platz im Kornspeicher.',
    eureka: { cond: { node: 'granary', level: 3 }, text: 'Kornspeicher auf Level 3' },
    effects: [{ type: 'stat', key: 'storage%:granary', amount: 0.25 }],
  },
  {
    id: 'bronzecasting', category: 'r_craft', ring: 2, name: 'Bronzeguss', icon: 'bronze', knowledge: 60, time: 180,
    desc: '+20 % Bronze und Werkzeuge.',
    eureka: { cond: { stat: 'made:bronze', gte: 50 }, text: '50 Bronze gegossen' },
    effects: [
      { type: 'stat', key: 'prod%:bronze', amount: 0.2 },
      { type: 'stat', key: 'prod%:tools', amount: 0.2 },
    ],
  },
  {
    id: 'archery', category: 'r_war', ring: 2, name: 'Bogenschießen', icon: 'bow', knowledge: 50, time: 150,
    desc: '+30 % Schaden aller Türme.',
    eureka: { cond: { stat: 'kills', gte: 100 }, text: '100 Gegner besiegt' },
    effects: [{ type: 'stat', key: 'tower%', amount: 0.3 }],
  },
  {
    id: 'masonry', category: 'r_war', ring: 2, name: 'Mauerbau', icon: 'wall', knowledge: 60, time: 180,
    desc: '+30 % Mauer-Leben.',
    eureka: { cond: { node: 'd_wall', level: 5 }, text: 'Palisade auf Level 5' },
    effects: [{ type: 'stat', key: 'wall.hp%', amount: 0.3 }],
  },
  {
    id: 'wheel', category: 'r_craft', ring: 2, name: 'Rad', icon: 'gear', knowledge: 90, time: 240, requires: ['pottery'],
    desc: 'Karren statt Körbe: +8 % Produktion überall.',
    eureka: { cond: { stat: 'made:logs', gte: 1000 }, text: '1000 Stämme gefällt' },
    effects: [{ type: 'stat', key: 'prod%:*', amount: 0.08 }],
  },
  {
    id: 'calendar', category: 'r_society', ring: 2, name: 'Kalender', icon: 'sun', knowledge: 100, time: 240, requires: ['writing'],
    desc: 'Säen zur rechten Zeit: +25 % Getreide.',
    eureka: { cond: { node: 'field', level: 5 }, text: 'Feld auf Level 5' },
    effects: [{ type: 'stat', key: 'prod%:grain', amount: 0.25 }],
  },
  // ---------------------------------------------------------------- Eisenzeit
  {
    id: 'ironworking', category: 'r_craft', ring: 3, name: 'Eisenverhüttung', icon: 'iron', knowledge: 250, time: 420,
    desc: '+20 % Eisen.',
    eureka: { cond: { stat: 'made:iron', gte: 100 }, text: '100 Eisen geschmolzen' },
    effects: [{ type: 'stat', key: 'prod%:iron', amount: 0.2 }],
  },
  {
    id: 'mathematics', category: 'r_science', ring: 3, name: 'Mathematik', icon: 'target', knowledge: 300, time: 480, requires: ['writing'],
    desc: 'Genauer planen: −6 % Kosten aller Knoten.',
    eureka: { cond: { node: 'library', level: 3 }, text: 'Bibliothek auf Level 3' },
    effects: [{ type: 'stat', key: 'cost%:*', amount: -0.06 }],
  },
  {
    id: 'currency', category: 'r_society', ring: 3, name: 'Währung', icon: 'coin', knowledge: 300, time: 480,
    desc: '+25 % Münzen.',
    eureka: { cond: { stat: 'made:coins', gte: 100 }, text: '100 Münzen geprägt' },
    effects: [{ type: 'stat', key: 'prod%:coins', amount: 0.25 }],
  },
  {
    id: 'tactics', category: 'r_war', ring: 3, name: 'Taktik', icon: 'military', knowledge: 400, time: 600, requires: ['archery'],
    desc: '+20 % Kampfkraft der Einheiten.',
    eureka: { cond: { stat: 'kills:armored', gte: 30 }, text: '30 gepanzerte Gegner besiegt' },
    effects: [{ type: 'stat', key: 'army%', amount: 0.2 }],
  },
  {
    id: 'philosophy', category: 'r_science', ring: 3, name: 'Philosophie', icon: 'book', knowledge: 800, time: 900, requires: ['mathematics'],
    desc: 'Denken über das Denken: +25 % Forschungstempo. Nötig für die Antike.',
    eureka: { cond: { node: 'university' }, text: 'Universität gegründet' },
    effects: [{ type: 'stat', key: 'research%', amount: 0.25 }],
  },
  {
    id: 'engineering', category: 'r_science', ring: 3, name: 'Ingenieurwesen', icon: 'hammer', knowledge: 1000, time: 1200, requires: ['mathematics'],
    desc: '+20 % Turmschaden, +20 % Mauer-Leben.',
    eureka: { cond: { stat: 'waves.won', gte: 25 }, text: '25 Wellen abgewehrt' },
    effects: [
      { type: 'stat', key: 'tower%', amount: 0.2 },
      { type: 'stat', key: 'wall.hp%', amount: 0.2 },
    ],
  },
  // ---------------------------------------------------------------- Antike
  {
    id: 'mysticism', category: 'r_society', ring: 4, name: 'Mystik', icon: 'temple', knowledge: 3000, time: 1500,
    desc: '+25 % Glaube.',
    eureka: { cond: { node: 'shrine', level: 3 }, text: 'Schrein auf Level 3' },
    effects: [{ type: 'stat', key: 'prod%:faith', amount: 0.25 }],
  },
  {
    id: 'construction', category: 'r_craft', ring: 4, name: 'Baukunst', icon: 'wall', knowledge: 3500, time: 1800,
    desc: '+25 % Marmor, −5 % Kosten.',
    eureka: { cond: { stat: 'made:marble', gte: 300 }, text: '300 Marmor gebrochen' },
    effects: [
      { type: 'stat', key: 'prod%:marble', amount: 0.25 },
      { type: 'stat', key: 'cost%:*', amount: -0.05 },
    ],
  },
  {
    id: 'mechanics', category: 'r_science', ring: 4, name: 'Mechanik', icon: 'gear', knowledge: 4000, time: 2100, requires: ['engineering'],
    desc: '+30 % Turmschaden. Nötig fürs Mittelalter.',
    eureka: { cond: { node: 'tw_ballista' }, text: 'Ballista gebaut' },
    effects: [{ type: 'stat', key: 'tower%', amount: 0.3 }],
  },
  // ---------------------------------------------------------------- Mittelalter
  {
    id: 'theology', category: 'r_society', ring: 5, name: 'Theologie', icon: 'temple', knowledge: 1.2e4, time: 2700, requires: ['mysticism'],
    desc: '+30 % Glaube und Kultur.',
    eureka: { cond: { node: 'w_pyramid' }, text: 'Ein Wunder steht' },
    effects: [
      { type: 'stat', key: 'prod%:faith', amount: 0.3 },
      { type: 'stat', key: 'prod%:culture', amount: 0.3 },
    ],
  },
  {
    id: 'chivalry', category: 'r_war', ring: 5, name: 'Rittertum', icon: 'horse', knowledge: 1.5e4, time: 3000, requires: ['tactics'],
    desc: '+30 % Kampfkraft der Einheiten.',
    eureka: { cond: { node: 'u_knight' }, text: 'Ritter ausgebildet' },
    effects: [{ type: 'stat', key: 'army%', amount: 0.3 }],
  },
  {
    id: 'education', category: 'r_science', ring: 5, name: 'Bildung', icon: 'book', knowledge: 2e4, time: 3600, requires: ['philosophy'],
    desc: '+30 % Forschungstempo. Nötig für die Renaissance.',
    eureka: { cond: { node: 'library', tier: 3 }, text: 'Bibliothek auf Stufe III' },
    effects: [{ type: 'stat', key: 'research%', amount: 0.3 }],
  },
  // ---------------------------------------------------------------- Renaissance
  {
    id: 'printingpress', category: 'r_science', ring: 6, name: 'Buchdruck', icon: 'book', knowledge: 6e4, time: 4500, requires: ['education'],
    desc: '+30 % Wissen.',
    eureka: { cond: { stat: 'made:books', gte: 100 }, text: '100 Bücher gedruckt' },
    effects: [{ type: 'stat', key: 'prod%:knowledge', amount: 0.3 }],
  },
  {
    id: 'gunpowder', category: 'r_war', ring: 6, name: 'Schießpulver', icon: 'fire', knowledge: 7e4, time: 5400, requires: ['chivalry'],
    desc: '+40 % Turmschaden. Nötig für die Industrie.',
    eureka: { cond: { stat: 'made:gunpowder', gte: 100 }, text: '100 Fässer Pulver' },
    effects: [{ type: 'stat', key: 'tower%', amount: 0.4 }],
  },
  {
    id: 'astronomy', category: 'r_science', ring: 6, name: 'Astronomie', icon: 'star', knowledge: 8e4, time: 6000, requires: ['printingpress'],
    desc: '+30 % Forschungstempo.',
    eureka: { cond: { node: 'w_cathedral' }, text: 'Kathedrale vollendet' },
    effects: [{ type: 'stat', key: 'research%', amount: 0.3 }],
  },
  // ---------------------------------------------------------------- Industrie
  {
    id: 'steampower', category: 'r_craft', ring: 7, name: 'Dampfkraft', icon: 'wave', knowledge: 2.5e5, time: 7200,
    desc: '+30 % Dampf und Waren.',
    eureka: { cond: { stat: 'made:steam', gte: 500 }, text: '500 Dampf erzeugt' },
    effects: [
      { type: 'stat', key: 'prod%:steam', amount: 0.3 },
      { type: 'stat', key: 'prod%:goods', amount: 0.3 },
    ],
  },
  {
    id: 'railroad', category: 'r_craft', ring: 7, name: 'Eisenbahn', icon: 'gear', knowledge: 3e5, time: 9000, requires: ['steampower'],
    desc: '+15 % Produktion überall. Nötig für die Moderne.',
    eureka: { cond: { node: 'conveyor', level: 3 }, text: 'Förderbänder Level 3' },
    effects: [{ type: 'stat', key: 'prod%:*', amount: 0.15 }],
  },
  // ---------------------------------------------------------------- Moderne
  {
    id: 'electricity', category: 'r_science', ring: 8, name: 'Elektrizität', icon: 'bolt', knowledge: 1e6, time: 1.2e4, requires: ['astronomy'],
    desc: '+30 % Strom, +20 % Forschungstempo.',
    eureka: { cond: { stat: 'made:power', gte: 1000 }, text: '1000 Strom erzeugt' },
    effects: [
      { type: 'stat', key: 'prod%:power', amount: 0.3 },
      { type: 'stat', key: 'research%', amount: 0.2 },
    ],
  },
  {
    id: 'combustion', category: 'r_war', ring: 8, name: 'Verbrennungsmotor', icon: 'fire', knowledge: 1.2e6, time: 1.4e4, requires: ['gunpowder'],
    desc: '+40 % Kampfkraft der Einheiten. Nötig für die Zukunft.',
    eureka: { cond: { node: 'u_tank' }, text: 'Panzer gebaut' },
    effects: [{ type: 'stat', key: 'army%', amount: 0.4 }],
  },
  // ---------------------------------------------------------------- Zukunft
  {
    id: 'computers', category: 'r_science', ring: 9, name: 'Computer', icon: 'gear', knowledge: 4e6, time: 1.8e4, requires: ['electricity'],
    desc: '+50 % Forschungstempo.',
    eureka: { cond: { stat: 'made:chips', gte: 100 }, text: '100 Chips gefertigt' },
    effects: [{ type: 'stat', key: 'research%', amount: 0.5 }],
  },
  {
    id: 'robotics', category: 'r_craft', ring: 9, name: 'Robotik', icon: 'military', knowledge: 6e6, time: 2.2e4, requires: ['computers'],
    desc: '+25 % Produktion überall.',
    eureka: { cond: { node: 'u_mech' }, text: 'Kampfroboter gebaut' },
    effects: [{ type: 'stat', key: 'prod%:*', amount: 0.25 }],
  },
];
