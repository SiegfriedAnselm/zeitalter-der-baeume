// Vorgemerkte Arbeitsplätze: Wo in Phase 6.9 ein Mensch steht und mithilft. Gezeichnet wird davon noch nichts.
// Regel (docs/GEBAEUDE-BAU.md): je Gebäude ein bis drei Plätze, der wichtigste zuerst. Richtwert je Platz 0,8 m Durchmesser und 2 m Höhe frei,
// dazu ein freier Weg von 0,8 m Breite vom Hofrand dorthin (Mindestmaß prüft `tests/arbeit.test.ts`). Das Gebäude läuft auch ohne Menschen.

/** Alles in Metern im System des Gebäudes; steht als `work` in der Gebäudetabelle (`BauProbeSpec`). */
export interface WorkSpot {
  /** Standpunkt [x, z]. */
  at: [number, number];
  /** Höhe des Bodens dort, wenn nicht 0 (Terrasse, Podest). */
  y?: number;
  /** Blickrichtung in Radiant, 0 = +Z, gezählt wie `pol`. */
  face: number;
  /** Was der Arbeiter dort tut. */
  job: string;
  /** Wegpunkte [x, z] vom Hofrand bis zum Platz. */
  path: Array<[number, number]>;
}
