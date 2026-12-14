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

/**
 * Runde 3, Phase 9: fester Zufallswert in [0, 1) aus einem gespeicherten Startwert und Schlüsseln (z. B. Welle, Stufe) –
 * ohne den Zustand weiterzudrehen, damit eine Schätzung beim erneuten Ansehen gleich bleibt.
 */
export function hash01(seed: number, ...keys: number[]): number {
  let h = seed | 0;
  for (const k of keys) h = Math.imul(h ^ (k | 0), 0x9e3779b1) ^ (h >>> 13);
  return rngNext(h)[0];
}
