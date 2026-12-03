import type { Cond } from '../engine/types';
import { ages } from './ages';

const lv = (n: number) => ages.find((a) => a.n === n)!.levels;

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
  { text: 'Plünderer warten am Waldrand. Errichte zuerst eine Palisade.', done: { node: 'd_wall' }, cat: 'def_walls' },
  { text: 'Tippe auf „Welle starten“, wenn du bereit bist, und wehre drei Wellen ab.', done: { stat: 'waves.won', gte: 3 }, progress: { stat: 'waves.won', gte: 3 }, cat: 'def_walls' },
  { text: 'Stelle einen Steinsammler ein.', done: { node: 'stonecollector' }, cat: 'stone' },
  { text: 'Baue das Plattenwerk. Tipp: Pausieren hält Bretter zurück.', done: { node: 'platemill' }, cat: 'wood' },
  { text: `Sammle ${lv(2)} Level für die Bronzezeit.`, done: { levels: lv(2) }, progress: { levels: lv(2) } },
  { text: 'Steige im Dorf in die Bronzezeit auf und wähle eine Doktrin.', done: { age: 2 }, village: true },
  { text: 'Grabe nach Kupfer.', done: { node: 'coppermine' }, cat: 'bronze' },
  { text: 'Entzünde ein Lagerfeuer – dort beginnt Wissen.', done: { node: 'campfire' }, cat: 'lore' },
  { text: 'Gieße die ersten 20 Bronze.', done: { stat: 'made:bronze', gte: 20 }, progress: { stat: 'made:bronze', gte: 20 }, cat: 'bronze' },
  { text: 'Stelle 40 Werkzeuge her.', done: { stat: 'made:tools', gte: 40 }, progress: { stat: 'made:tools', gte: 40 }, cat: 'bronze' },
  { text: 'Erforsche die Schrift im Reich Wissen.', done: { flag: 'research:writing' }, cat: 'r_society' },
  { text: 'Baue eine Kaserne – das Dorf braucht Truppen.', done: { node: 'b_barracks' }, cat: 'b_military' },
  { text: `Sammle ${lv(3)} Level für die Eisenzeit.`, done: { levels: lv(3) }, progress: { levels: lv(3) } },
  { text: 'Steige in die Eisenzeit auf.', done: { age: 3 }, village: true },
  { text: 'Schmelze das erste Eisen.', done: { stat: 'made:iron', gte: 1 }, cat: 'iron' },
  { text: 'Präge die ersten Münzen.', done: { stat: 'made:coins', gte: 1 }, cat: 'gold' },
  { text: 'Erforsche Philosophie – ohne sie keine Antike.', done: { flag: 'research:philosophy' }, cat: 'r_science' },
  { text: `Sammle ${lv(4)} Level für die Antike.`, done: { levels: lv(4) }, progress: { levels: lv(4) } },
  { text: 'Steige in die Antike auf.', done: { age: 4 }, village: true },
  { text: 'Errichte einen Schrein.', done: { node: 'shrine' }, cat: 'f_faith' },
  { text: 'Lege den Grundstein der Pyramiden.', done: { node: 'w_pyramid' }, cat: 'f_wonders' },
  { text: 'Beginne im Dorf ein neues Zeitalter der Menschheit – das Vermächtnis bleibt.', done: { flag: 'prestiged' }, village: true },
  { text: 'Vererbe Fleißige Hände im Reich Vermächtnis.', done: { node: 'lg_hands' }, cat: 'lg_growth' },
  ...[5, 6, 7, 8, 9].map((n) => ({
    text: `Erreiche ${n === 5 ? 'das' : 'die'} ${ages.find((a) => a.n === n)!.name}.`,
    done: { age: n } as Cond,
    village: true,
  })),
];
