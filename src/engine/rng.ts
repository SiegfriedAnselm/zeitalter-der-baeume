/**
 * Gespeicherter Zufallsgenerator (mulberry32): Der Zustand liegt im Spielstand, damit Tests, Sim und
 * Kampf-Prognose reproduzierbar bleiben. `next` liefert eine Zahl in [0, 1) und den neuen Zustand.
 */
export function rngNext(state: number): [number, number] {
  const s = (state + 0x6d2b79f5) | 0;
  let t = s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, s];
}

/** Hält den Zustand in einem Objekt mit Feld `rng` (z. B. `state.residents`). */
export function rand(holder: { rng: number }): number {
  const [v, s] = rngNext(holder.rng);
  holder.rng = s;
  return v;
}

export function pick<T>(holder: { rng: number }, list: T[]): T {
  return list[Math.floor(rand(holder) * list.length) % list.length];
}
