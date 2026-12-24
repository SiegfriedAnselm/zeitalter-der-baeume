import { expect, it } from 'vitest';
import { BAU_PROBE_SPECS } from '../src/map3d/bau/buildings';
import { loadStages, missingStages } from '../src/map3d/bau/stufen-laden';

const slot = (id: string, tier: number, status = 'built') => ({ def: { id }, status, tier });

it('Die Karte lädt nur die Ausbaustufen, die der Spielstand braucht', async () => {
  expect(missingStages([slot('k_fire', 1), slot('k_ancestor', 1), slot('s_well', 2, 'site'), slot('r_none', 4)], 1)).toEqual([]);
  // Das Wohnhaus wechselt sein Aussehen mit der Epoche
  expect(missingStages([slot('k_house1', 1)], 2)).toEqual([1]);
  expect(missingStages([slot('k_fire', 2), slot('k_townhall', 2)], 2)).toEqual([1]);
  const first = BAU_PROBE_SPECS.k_fire.build;
  expect(BAU_PROBE_SPECS.k_fire.workTier).toBeUndefined();
  // Zwei Aufrufe gleichzeitig tragen die Stufen nur einmal ein
  await Promise.all([loadStages([1]), loadStages([1])]);
  expect(BAU_PROBE_SPECS.k_fire.build).not.toBe(first);
  expect(Object.keys(BAU_PROBE_SPECS.k_fire.workTier!)).toEqual(['2', '3', '4', '5', '6']);
  expect(missingStages([slot('k_fire', 4), slot('k_house1', 1)], 4)).toEqual([]);
});
