import type { RealmDef } from '../engine/types';

/** Reiche (Hauptäste der Dorf-Übersicht). Reihenfolge = Anordnung im Kreis. */
export const realms: RealmDef[] = [
  { id: 'resources', name: 'Rohstoffe', desc: 'Sammeln, Fällen, Abbauen', color: '#b9772a', icon: 'resources', ring: 1 },
  {
    id: 'economy', name: 'Wirtschaft', desc: 'Logistik, Lager, Handel', color: '#c99a12', icon: 'economy', ring: 1,
    unlock: { node: 'woodstore' },
    hint: 'Wer lagert, statt nur zu sammeln, braucht bald Ordnung.',
    discoverText: 'Das erste Holzlager steht. Jemand muss das alles ordnen – die Wirtschaft beginnt.',
  },
  {
    id: 'buildings', name: 'Gebäude', desc: 'Häuser, Kaserne, Schmiede', color: '#8a7a64', icon: 'buildings', ring: 1,
    unlock: { stat: 'made:logs', gte: 150 },
    hint: 'Mit genug Holz ließe sich etwas bauen.',
    discoverText: '150 Holz! Genug, um an richtige Gebäude zu denken.',
  },
  {
    id: 'defense', name: 'Verteidigung', desc: 'Mauern, Türme, Fallen', color: '#c63d36', icon: 'defense', ring: 1, combat: true,
    unlock: { flag: 'waveSeen' },
    hint: 'Noch ist es ruhig im Wald …',
    discoverText: 'Späher melden Bewegung am Waldrand. Das Dorf muss sich verteidigen.',
  },
  {
    id: 'military', name: 'Militär', desc: 'Einheiten aus den Gebäuden', color: '#2c977a', icon: 'military', ring: 1, combat: true,
    unlock: { node: 'b_barracks' },
    discoverText: 'Die Kaserne steht. Das Dorf kann Truppen ausbilden.',
    hint: 'Ohne Kaserne keine Krieger.',
  },
  {
    id: 'guilds', name: 'Gilden', desc: 'Bewohner und Berufe', color: '#5f8a3a', icon: 'village', ring: 1,
    unlock: { node: 'lumberjack' },
    hint: 'Noch arbeitet nur eine Hand im Dorf …',
    discoverText: 'Der Holzfäller braucht jemanden, der die Axt schwingt. In den Gilden nimmst du Bewohner auf und teilst sie ein.',
  },
  { id: 'hero', name: 'Held', desc: 'Kampf, Fähigkeiten, Führung', color: '#8b5bcb', icon: 'hero', ring: 1, combat: true },
  {
    id: 'knowledge', name: 'Wissen', desc: 'Forschung und Heureka', color: '#3a78c6', icon: 'knowledge', ring: 1,
    unlock: { any: [{ age: 2 }, { node: 'campfire' }] },
    hint: 'Wissen entsteht am Feuer.',
    discoverText: 'Das Lagerfeuer brennt: Aus Geschichten wird Wissen, und Wissen wird zum eigenen Reich.',
  },
  {
    id: 'faith', name: 'Glaube & Kultur', desc: 'Tempel, Wunder, Kultur', color: '#c0569a', icon: 'faith', ring: 4,
    unlock: { age: 4 },
    hint: 'In der Eisenzeit (Antike) suchen die Menschen nach Sinn.',
    discoverText: 'Die Eisenzeit (Antike) bricht an: Tempel und Wunder werden möglich.',
  },
  {
    id: 'legacy', name: 'Vermächtnis', desc: 'Bleibt für immer', color: '#e0a640', icon: 'legacy', ring: 4,
    unlock: { any: [{ age: 4 }, { flag: 'prestiged' }] },
    tease: { age: 3 },
    hint: 'Was bleibt, wenn eine Epoche endet?',
    discoverText: 'Die Eisenzeit (Antike) ist erreicht. Weise Alte sprechen von einem neuen Zeitalter der Menschheit – und davon, was bleibt.',
  },
];
