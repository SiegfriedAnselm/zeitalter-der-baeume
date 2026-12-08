import type { EnergyDef } from '../engine/types';

/**
 * Energie-Arten (Runde 3, Phase 5; PK 0.2a, SPIELDESIGN 6.6). Die Engine-Regel steht in `src/engine/game/energy.ts`:
 * Einheiten aus dem Bestand eines Guts oder aus Quellen-Knoten (`energy:<art>`), der Spieler teilt sie Gebäuden mit
 * Anschluss (`NodeDef.energy`) zu, eingesetzte Einheiten kosten Unterhalt.
 * Später: Wasserrad (Phase 6, je Rad 2 Gebäude auf Fluss-Knoten), Wind (Phase 10), Dampf und Strom (Phase 11).
 */
export const energy: EnergyDef[] = [
  {
    id: 'ox', name: 'Zugtiere', unit: 'Ochse', units: 'Ochsen', icon: 'horse', color: '#8a6a4a', age: 3,
    desc: 'Ein Ochse zieht Pflug oder Göpel: Das Gebäude, dem du ihn zuteilst, arbeitet schneller. Jeder eingesetzte Ochse frisst 1 Getreide je Minute.',
    res: 'oxen',
    upkeep: { grain: 1 },
  },
];
