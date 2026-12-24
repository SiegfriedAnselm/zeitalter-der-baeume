// Ausbaustufen bei Bedarf laden: je Epoche der Gebäude eine Datei (`e1-stufen.ts`, `e2-stufen.ts` …), damit die Karte am Handy schnell startet.
// Neue Epoche: Datei mit `STAGES` anlegen und unten eintragen; `build` und `workTier` in den Gebäudetabellen setzt `loadStages`.
import { BAU_PROBE_SPECS } from './buildings';
import type { Stages } from './stufen';

const FILES: Record<number, () => Promise<{ STAGES: Record<string, Stages> }>> = {
  1: () => import('./e1-stufen'),
  2: () => import('./e2-stufen'),
};
const ready = new Set<number>(), running = new Map<number, Promise<void>>();
/** Epochen, deren Stufen es schon gibt. */
export const STAGE_AGES = Object.keys(FILES).map(Number);

/** Welche Dateien diese gebauten Plätze brauchen und noch fehlen. */
export function missingStages(slots: Array<{ def: { id: string }; status: string; tier: number }>, age: number): number[] {
  const need = new Set<number>();
  for (const s of slots) {
    const spec = BAU_PROBE_SPECS[s.def.id];
    if (s.status === 'built' && spec && FILES[spec.age] && !ready.has(spec.age) && (spec.tierBy === 'age' ? age : s.tier) >= 2) need.add(spec.age);
  }
  return [...need];
}

/** Lädt die Stufen dieser Epochen und trägt sie in die Gebäudetabelle ein. Schlägt es fehl, bleibt das Grundgebäude stehen und der nächste Aufruf versucht es neu. */
export async function loadStages(ages: number[]): Promise<void> {
  await Promise.all(ages.filter((n) => FILES[n] && !ready.has(n)).map((n) => {
    const run = running.get(n) ?? Promise.all([FILES[n](), import('./stufen')]).then(([{ STAGES }, { staged, stageWork }]) => {
      for (const [id, later] of Object.entries(STAGES)) { const spec = BAU_PROBE_SPECS[id]; spec.build = staged(spec.build, later, spec.tierBy); spec.workTier = stageWork(later); }
      ready.add(n);
    }).finally(() => running.delete(n));
    running.set(n, run);
    return run;
  }));
}
