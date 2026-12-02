import type { CombatConfig } from '../engine/combat';

/** Kampf-Grundwerte. Wellen und Gegner folgen in Meilenstein 6. */
export const combat: CombatConfig = {
  hero: { atk: 10, aps: 1, hp: 120, range: 2, crit: 0.05, critDmg: 2 },
};
