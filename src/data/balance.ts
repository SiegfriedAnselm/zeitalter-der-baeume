import type { Balance } from '../engine/types';

/** Zentrale Balancing-Konstanten. Inhalte (Kosten, Raten) liegen in den jeweiligen Datendateien. */
export const balance: Balance = {
  /** Effekt: Basis × (1 + 0,25 × (L − 1)) × 2,5^(T − 1) */
  levelGrowth: 0.25,
  tierFactor: 2.5,
  /** Lager wachsen je Stufe so stark wie die Kosten, damit höhere Stufen bezahlbar bleiben. */
  storageTierFactor: 6,
  researchQueue: 3,
  /**
   * Vermächtnis-Punkte = ageBase × (Zeitalter − minAge + 1)^agePow + beste Welle × perWave + Level / perLevels
   * (abgerundet). Ab Zeitalter 4.
   */
  prestige: { minAge: 4, realm: 'legacy', resource: 'legacy', ageBase: 15, agePow: 2, perWave: 0.5, perLevels: 15 },
  /** Kosten: Basis × 1,6^(L − 1) × 6^(T − 1) */
  costLevelMult: 1.6,
  costTierMult: 6,
  maxLevel: 5,
  offlineHours: 2,
  tierAgeCap: 9,
  saveIntervalSec: 10,
  rateSmoothingSec: 3,
};
