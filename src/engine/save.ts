import { Game } from './game';
import { Decimal } from './num';
import { deserialize, serialize } from './state';
import type { Content, Id } from './types';

export const SAVE_KEY = 'zeitalter-der-baeume/save';

export interface StorageLike {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

export interface OfflineSummary {
  seconds: number;
  /** Simulierte Zeit (gekappt). */
  simulated: number;
  gains: Array<{ res: Id; amount: Decimal }>;
}

export function saveGame(game: Game, store: StorageLike, now = Date.now()) {
  game.state.savedAt = now;
  store.setItem(SAVE_KEY, serialize(game.state));
}

export function loadGame(content: Content, store: StorageLike): Game | null {
  const text = store.getItem(SAVE_KEY);
  if (!text) return null;
  try {
    return new Game(content, deserialize(text, content));
  } catch (e) {
    console.warn('Spielstand konnte nicht geladen werden', e);
    return null;
  }
}

/** Maximale Offline-Zeit in Sekunden. */
export function offlineCapSec(game: Game): number {
  return (game.balance.offlineHours + (game.stats['offlineHours'] ?? 0)) * 3600;
}

/** Offline-Fortschritt anwenden; liefert Zusammenfassung oder null bei < 10 s. */
export function applyOffline(game: Game, now = Date.now()): OfflineSummary | null {
  const seconds = Math.max(0, (now - game.state.savedAt) / 1000);
  if (seconds < 10) return null;
  const simulated = Math.min(seconds, offlineCapSec(game));
  const before: Record<Id, Decimal> = {};
  for (const r of game.content.resources) before[r.id] = game.res(r.id);
  // Grobe Schritte sind genau genug, weil die Kette in Reihenfolge abgearbeitet wird.
  const step = simulated > 1800 ? 5 : 1;
  game.simulate(simulated, step);
  const gains: OfflineSummary['gains'] = [];
  for (const r of game.content.resources) {
    const d = game.res(r.id).sub(before[r.id]);
    if (d.gt(0.5)) gains.push({ res: r.id, amount: d });
  }
  game.state.savedAt = now;
  return { seconds, simulated, gains };
}
