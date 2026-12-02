import type { Cond } from '../engine/types';

/** Leitfaden für den Anfang. Angezeigt wird das erste Ziel, das sichtbar und noch nicht erledigt ist. */
export interface GoalDef {
  text: string;
  done: Cond;
  /** Fortschritt anzeigen (z. B. 14 / 20). */
  progress?: Cond;
  /** Wohin das Antippen führt. */
  cat?: string;
}

export const goals: GoalDef[] = [
  { text: 'Öffne Rohstoffe › Holz und stelle den Förster ein.', done: { node: 'forester' }, cat: 'wood' },
  { text: 'Der Förster pflanzt. Warte auf 20 Bäume – oder level ihn schon.', done: { stat: 'made:trees', gte: 20 }, progress: { stat: 'made:trees', gte: 20 }, cat: 'wood' },
  { text: 'Stelle den Holzfäller ein.', done: { node: 'lumberjack' }, cat: 'wood' },
  { text: 'Baue das Sägewerk.', done: { node: 'sawmill' }, cat: 'wood' },
  { text: 'Baue ein Holzlager, bevor die Stämme überquellen.', done: { node: 'woodstore' }, cat: 'wood' },
  { text: 'Säge 25 Bretter.', done: { stat: 'made:planks', gte: 25 }, progress: { stat: 'made:planks', gte: 25 }, cat: 'wood' },
  { text: 'Baue das Plattenwerk. Tipp: Pausieren hält Bretter zurück.', done: { node: 'platemill' }, cat: 'wood' },
  { text: 'Bringe den Förster auf Level 5.', done: { node: 'forester', level: 5 }, progress: { node: 'forester', level: 5 }, cat: 'wood' },
  { text: 'Stelle 20 Platten her.', done: { stat: 'made:plates', gte: 20 }, progress: { stat: 'made:plates', gte: 20 }, cat: 'wood' },
];
