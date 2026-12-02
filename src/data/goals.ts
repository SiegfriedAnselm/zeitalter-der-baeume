import type { Cond } from '../engine/types';

/** Leitfaden. Angezeigt wird das erste Ziel, das noch nicht erledigt ist. */
export interface GoalDef {
  text: string;
  done: Cond;
  /** Fortschritt anzeigen (z. B. 14 / 20). */
  progress?: Cond;
  /** Wohin das Antippen führt: Kategorie oder Dorf-Blatt. */
  cat?: string;
  village?: boolean;
}

export const goals: GoalDef[] = [
  { text: 'Öffne Rohstoffe › Holz und stelle den Förster ein.', done: { node: 'forester' }, cat: 'wood' },
  { text: 'Der Förster pflanzt. Warte auf 20 Bäume – oder level ihn schon.', done: { stat: 'made:trees', gte: 20 }, progress: { stat: 'made:trees', gte: 20 }, cat: 'wood' },
  { text: 'Stelle den Holzfäller ein.', done: { node: 'lumberjack' }, cat: 'wood' },
  { text: 'Baue das Sägewerk.', done: { node: 'sawmill' }, cat: 'wood' },
  { text: 'Baue ein Holzlager, bevor die Stämme überquellen.', done: { node: 'woodstore' }, cat: 'wood' },
  { text: 'Die Arbeiter haben Hunger: Stelle einen Sammler ein.', done: { node: 'gatherer' }, cat: 'food' },
  { text: 'Ein Held für das Dorf: Wähle im Reich Held seine Klasse.', done: { flag: 'choice:heroClass' }, cat: 'hero_class' },
  { text: 'Trainiere die Schlagstärke des Helden.', done: { node: 'h_power' }, cat: 'hero_attack' },
  { text: 'Säge 25 Bretter.', done: { stat: 'made:planks', gte: 25 }, progress: { stat: 'made:planks', gte: 25 }, cat: 'wood' },
  { text: 'Stelle einen Steinsammler ein.', done: { node: 'stonecollector' }, cat: 'stone' },
  { text: 'Baue das Plattenwerk. Tipp: Pausieren hält Bretter zurück.', done: { node: 'platemill' }, cat: 'wood' },
  { text: 'Sammle 18 Level für die Bronzezeit.', done: { levels: 18 }, progress: { levels: 18 } },
  { text: 'Steige im Dorf in die Bronzezeit auf und wähle eine Doktrin.', done: { age: 2 }, village: true },
  { text: 'Grabe nach Kupfer.', done: { node: 'coppermine' }, cat: 'bronze' },
  { text: 'Entzünde ein Lagerfeuer – dort beginnt Wissen.', done: { node: 'campfire' }, cat: 'lore' },
  { text: 'Gieße die ersten 20 Bronze.', done: { stat: 'made:bronze', gte: 20 }, progress: { stat: 'made:bronze', gte: 20 }, cat: 'bronze' },
  { text: 'Stelle 40 Werkzeuge her.', done: { stat: 'made:tools', gte: 40 }, progress: { stat: 'made:tools', gte: 40 }, cat: 'bronze' },
  { text: 'Sammle 55 Level für die Eisenzeit.', done: { levels: 55 }, progress: { levels: 55 } },
  { text: 'Steige in die Eisenzeit auf.', done: { age: 3 }, village: true },
  { text: 'Schmelze das erste Eisen.', done: { stat: 'made:iron', gte: 1 }, cat: 'iron' },
  { text: 'Präge die ersten Münzen.', done: { stat: 'made:coins', gte: 1 }, cat: 'gold' },
];
