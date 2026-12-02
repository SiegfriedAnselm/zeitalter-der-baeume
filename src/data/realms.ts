import type { RealmDef } from '../engine/types';

/** Reiche (Hauptäste der Dorf-Übersicht). Reihenfolge = Anordnung im Kreis. */
export const realms: RealmDef[] = [
  { id: 'resources', name: 'Rohstoffe', desc: 'Sammeln, Fällen, Abbauen', color: '#b9772a', icon: 'resources', ring: 1 },
  { id: 'hero', name: 'Held', desc: 'Dein Hauptcharakter', color: '#8b5bcb', icon: 'hero', ring: 1 },
];
