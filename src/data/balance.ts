import type { Balance } from '../engine/types';

/** Zentrale Balancing-Konstanten. Inhalte (Kosten, Raten) liegen in den jeweiligen Datendateien. */
export const balance: Balance = {
  /**
   * Level wirken multiplikativ: Level 1–5 = ×1 / ×1,5 / ×2,2 / ×3,2 / ×4,6.
   * Neue Stufe: Level 1 = ×3 auf Level 5 der vorigen Stufe (also ×13,8 je Stufe).
   */
  levelMults: [1, 1.5, 2.2, 3.2, 4.6],
  tierStep: 3,
  /** Für „+X je Level“-Effekte (linear) bleibt der alte Stufenfaktor. */
  linearTierFactor: 2.5,
  /** Auslastungsregler je Kettenglied. */
  loadSteps: [0, 0.25, 0.5, 0.75, 1],
  /** Jedes Glied liefert bei gleichem Level mindestens 120 % dessen, was das nächste verbraucht. */
  chainSurplus: 1.2,
  /** Level 4 und 5 kosten wenige veredelte Güter statt vieler einfacher (wo die Daten das angeben). */
  lateCostLevel: 4,
  /** Lager wachsen je Stufe so stark wie die Kosten (×16), damit höhere Stufen bezahlbar bleiben. */
  storageTierFactor: 16,
  researchQueue: 3,
  /**
   * Vermächtnis-Punkte = ageBase × (Zeitalter − minAge + 1)^agePow + beste Welle × perWave + Level / perLevels
   * (abgerundet). Ab Zeitalter 4.
   */
  prestige: { minAge: 4, realm: 'legacy', resource: 'legacy', ageBase: 15, agePow: 2, perWave: 0.5, perLevels: 15 },
  /** Kosten: Basis × 1,6^(L − 1) × 16^(T − 1). Je Stufe stärker als der Ertrag (×13,8), sonst läuft das Endlosspiel davon. */
  costLevelMult: 1.6,
  /** Verarbeiter: Levelkosten steigen stärker als bei Sammlern. */
  costLevelMultProcessor: 1.8,
  costTierMult: 16,
  maxLevel: 5,
  offlineHours: 2,
  tierAgeCap: 9,
  saveIntervalSec: 10,
  rateSmoothingSec: 3,
};
