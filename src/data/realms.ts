import type { RealmDef } from '../engine/types';

/** Reiche (Hauptäste der Dorf-Übersicht). Reihenfolge = Anordnung im Kreis. */
export const realms: RealmDef[] = [
  { id: 'resources', name: 'Rohstoffe', desc: 'Sammeln, Fällen, Abbauen', color: '#b9772a', icon: 'resources', ring: 1 },
  {
    id: 'economy', name: 'Wirtschaft', desc: 'Logistik, Lager, Handel', color: '#c99a12', icon: 'economy', ring: 1,
    unlock: { stat: 'made:planks', gte: 1 },
    hint: 'Wer verarbeitet, statt nur zu sammeln, braucht bald Ordnung.',
    discoverText: 'Die ersten Bretter sind gesägt. Jemand muss das alles ordnen – die Wirtschaft beginnt.',
  },
  {
    id: 'buildings', name: 'Gebäude', desc: 'Mühle, Kaserne, Schmiede', color: '#8a7a64', icon: 'buildings', ring: 1,
    // Inhalte folgen in Meilenstein 7 – bis dahin über ein nie gesetztes Flag gesperrt.
    unlock: { all: [{ stat: 'made:planks', gte: 50 }, { flag: 'content:buildings' }] },
    hint: 'Mit genug Brettern ließe sich etwas bauen.',
    discoverText: '50 Bretter! Genug, um an richtige Gebäude zu denken.',
  },
  {
    id: 'defense', name: 'Verteidigung', desc: 'Mauern, Türme, Fallen', color: '#c63d36', icon: 'defense', ring: 1,
    unlock: { flag: 'waveSeen' },
    hint: 'Noch ist es ruhig im Wald …',
    discoverText: 'Späher melden Bewegung am Waldrand. Das Dorf muss sich verteidigen.',
  },
  {
    id: 'military', name: 'Militär', desc: 'Einheiten aus den Gebäuden', color: '#2c977a', icon: 'military', ring: 1,
    unlock: { flag: 'barracks' },
    hint: 'Ohne Kaserne keine Krieger.',
  },
  { id: 'hero', name: 'Held', desc: 'Kampf, Fähigkeiten, Führung', color: '#8b5bcb', icon: 'hero', ring: 1 },
  {
    id: 'knowledge', name: 'Wissen', desc: 'Forschung und Heureka', color: '#3a78c6', icon: 'knowledge', ring: 2,
    unlock: { all: [{ age: 2 }, { flag: 'content:research' }] },
    hint: 'Erst in der Bronzezeit beginnt das Aufschreiben.',
    discoverText: 'Mit der Bronzezeit beginnt das Aufschreiben: Wissen wird zum eigenen Reich.',
  },
  {
    id: 'faith', name: 'Glaube & Kultur', desc: 'Tempel, Wunder, Kultur', color: '#c0569a', icon: 'faith', ring: 4,
    unlock: { all: [{ age: 4 }, { flag: 'content:faith' }] },
    hint: 'In der Antike suchen die Menschen nach Sinn.',
    discoverText: 'Die Antike bricht an: Tempel und Wunder werden möglich.',
  },
];
