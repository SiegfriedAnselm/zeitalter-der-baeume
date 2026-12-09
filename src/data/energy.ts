import type { EnergyDef } from '../engine/types';

/**
 * Energie-Arten (Runde 3, Phase 5; PK 0.2a, SPIELDESIGN 6.6). Die Engine-Regel steht in `src/engine/game/energy.ts`:
 * Einheiten aus dem Bestand eines Guts oder aus Quellen-Knoten (`energy:<art>`), der Spieler teilt sie Gebäuden mit
 * Anschluss (`NodeDef.energy`) zu, eingesetzte Einheiten kosten Unterhalt.
 * Wasserräder (Phase 6): nur auf den vier Fluss-Plätzen, je Rad 2 Gebäude. Später Wind (Phase 10), Dampf und Strom (Phase 11).
 */
export const energy: EnergyDef[] = [
  {
    id: 'ox', name: 'Zugtiere', unit: 'Ochse', units: 'Ochsen', icon: 'horse', color: '#8a6a4a', age: 3,
    moreHint: 'Mehr gibt es aus der Ochsenzucht.',
    desc: 'Ein Ochse zieht Pflug oder Göpel: Das Gebäude, dem du ihn zuteilst, arbeitet schneller. Jeder eingesetzte Ochse frisst 1 Getreide je Minute – oder 2 Spreu aus der Mühle.',
    res: 'oxen',
    upkeep: { grain: 1 },
    // Runde 3, Phase 6: Spreu aus der Mühle ersetzt Getreide (2 Spreu = 1 Getreide)
    upkeepAlt: { grain: { res: 'chaff', per: 2 } },
  },
  {
    // Runde 3, Phase 6 (PK 0.2a, Epoche 4): Wasserräder an den Fluss-Plätzen; jedes Rad treibt zwei Gebäude, kostet
    // keinen Unterhalt, aber es gibt nur vier Plätze am Fluss
    id: 'water', name: 'Wasserkraft', unit: 'Antrieb', units: 'Antriebe', icon: 'wave', color: '#4a8ac8', age: 4,
    moreHint: 'Mehr gibt es mit dem nächsten Wasserrad.',
    verbs: ['anschließen', 'angeschlossen'],
    desc: 'Ein Wasserrad am Fluss treibt zwei Gebäude an: Mühle (doppelt so schnell), Blasebalg am Rennofen oder Sägegatter. Es gibt nur vier Plätze am Fluss – wähle gut, wer das Wasser bekommt.',
  },
];
