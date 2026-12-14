import type { Cond } from '../engine/types';
import { ages } from './ages';

/** Leitfaden. Angezeigt wird das erste Ziel, das noch nicht erledigt ist. */
export interface GoalDef {
  text: string;
  done: Cond;
  /** Fortschritt anzeigen (z. B. 14 / 20). */
  progress?: Cond;
  /** Wohin das Antippen führt: Kategorie oder Dorf-Blatt. */
  cat?: string;
  village?: boolean;
  /** Antippen öffnet die Wellen auf der Karte (Spielerwunsch 0.9.3: Wellen als eigener Reiter). */
  waves?: boolean;
}

// Runde 3: Leitfaden auf 10 Epochen umgestellt (Urzeit ohne Bretter; Phase 2 schreibt das Urzeit-Drehbuch neu)
export const goals: GoalDef[] = [
  // Runde 3, Phase 2: Drehbuch der Urzeit (PROGRESS.md „Runde 3 – Phase 2“)
  { text: 'Öffne Rohstoffe › Holz und stelle den Holzfäller ein (gratis): Er fällt Bäume – Holz und Rinde.', done: { node: 'lumberjack' }, cat: 'wood' },
  { text: 'Stelle für 10 Holz den Sammler ein: Beeren und Fasern.', done: { node: 'gatherer' }, cat: 'food' },
  { text: 'Stelle den Jäger ein: Fleisch, Fell und Knochen.', done: { node: 'hunter' }, cat: 'food' },
  { text: 'Ein Feuerstein! Entzünde das Lagerfeuer.', done: { node: 'campfire' }, cat: 'lore' },
  { text: 'Erforsche „Feuer machen“ im Reich Wissen.', done: { flag: 'research:firemaking' }, cat: 'r_stone' },
  { text: 'Drehe am Lagerfeuer 3 Seile.', done: { stat: 'made:ropes', gte: 3 }, progress: { stat: 'made:ropes', gte: 3 }, cat: 'lore' },
  { text: 'Ein Held für das Dorf: Wähle im Reich Held seine Klasse.', done: { flag: 'choice:heroClass' }, cat: 'hero_class' },
  { text: 'Plünderer warten am Waldrand. Errichte zuerst eine Palisade.', done: { node: 'd_wall' }, cat: 'def_kern' },
  // Runde 3, Phase 8: Türme stehen einzeln auf Turmplätzen – Turm 1 steht auf der Seite, aus der die Wellen kommen
  { text: 'Baue Turm 1 im Kern – er steht im Süden, wo die Plünderer kommen.', done: { node: 'tp_kern_1' }, cat: 'def_kern' },
  { text: 'Stelle einen Steinsammler ein.', done: { node: 'stonecollector' }, cat: 'stone' },
  { text: 'Erforsche „Werkzeugbau“ und baue den Werkplatz.', done: { node: 'workbench' }, cat: 'tools' },
  { text: 'Tippe oben auf „Wellen“, starte die Welle, wenn du bereit bist, und wehre drei Wellen ab.', done: { stat: 'waves.won', gte: 3 }, progress: { stat: 'waves.won', gte: 3 }, waves: true },
  // Runde 3, Phase 2.9: Lager stehen im Dorf-Ast Lagerung, freigeschaltet im Wissen › Lagerung
  { text: 'Erforsche „Vorratsgruben 1“ (Wissen › Lagerung) und grabe eine Vorratsgrube.', done: { node: 'granary' }, cat: 'st_food' },
  { text: 'Schneide Schilf am Ufer – die zweite Faserquelle für Seile.', done: { node: 'reedcutter' }, cat: 'reed' },
  { text: 'Erforsche „Holz stapeln“ (Wissen › Lagerung) und baue ein Holzlager, bevor das Holz überquillt.', done: { node: 'woodstore' }, cat: 'st_raw' },
  { text: 'Baue ein Rathaus.', done: { node: 'b_townhall' }, cat: 'b_village' },
  { text: 'Baue eine Kaserne und bilde Keulenkrieger aus.', done: { node: 'b_barracks' }, cat: 'b_military' },
  { text: 'Steige im Dorf in die Jungsteinzeit auf und wähle eine Doktrin.', done: { age: 2 }, village: true },
  { text: 'Baue das Sägewerk.', done: { node: 'sawmill' }, cat: 'wood' },
  { text: 'Säge 25 Bretter.', done: { stat: 'made:planks', gte: 25 }, progress: { stat: 'made:planks', gte: 25 }, cat: 'wood' },
  { text: 'Lege einen Steinbruch an.', done: { node: 'quarry' }, cat: 'stone' },
  { text: 'Erforsche Erzkunde im Reich Wissen.', done: { flag: 'research:orelore' }, cat: 'r_stone' },
  { text: 'Pflanze nach: Stelle den Förster ein.', done: { node: 'forester' }, cat: 'wood' },
  { text: 'Steige in die Bronzezeit auf.', done: { age: 3 }, village: true },
  { text: 'Grabe nach Kupfer.', done: { node: 'coppermine' }, cat: 'bronze' },
  { text: 'Gieße die ersten 20 Bronze.', done: { stat: 'made:bronze', gte: 20 }, progress: { stat: 'made:bronze', gte: 20 }, cat: 'bronze' },
  { text: 'Baue das Plattenwerk. Tipp: Pausieren hält Bretter zurück.', done: { node: 'platemill' }, cat: 'wood' },
  { text: 'Erforsche die Schrift im Reich Wissen.', done: { flag: 'research:writing' }, cat: 'r_society' },
  { text: 'Erforsche Metallurgie – ohne sie keine Eisenzeit.', done: { flag: 'research:metallurgy' }, cat: 'r_craft' },
  { text: 'Steige in die Eisenzeit (Antike) auf.', done: { age: 4 }, village: true },
  { text: 'Schmelze das erste Eisen.', done: { stat: 'made:iron', gte: 1 }, cat: 'iron' },
  { text: 'Präge die ersten Münzen.', done: { stat: 'made:coins', gte: 1 }, cat: 'gold' },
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
