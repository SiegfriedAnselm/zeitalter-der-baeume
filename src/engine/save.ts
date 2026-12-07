import { Game } from './game';
import { Decimal } from './num';
import { deserialize, OldSaveError, serialize } from './state';
import type { Content, Id } from './types';

export const SAVE_KEY = 'zeitalter-der-baeume/save';
/** Hier liegt ein alter Stand (vor dem Spielstand-Schnitt) roh als Text, bis der Spieler „Neu beginnen“ wählt. */
export const OLD_SAVE_KEY = 'zeitalter-der-baeume/save-alt';

export interface StorageLike {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

export interface OfflineSummary {
  seconds: number;
  /** Angerechnete Abwesenheit (bis zur Offline-Grenze). */
  counted: number;
  /** Offline-Leistung (0–1) in den ersten Stunden. */
  efficiency: number;
  /** Runde 3, Phase 2: Leistung nach dem Rückgang (z. B. nach 2 h nur noch die Hälfte) und ab wann (s). */
  efficiencyLate: number;
  decayAfter: number;
  /** Produktion entspricht so viel normaler Arbeit = angerechnet × Leistung (die Zeitgeber laufen die ganze angerechnete Zeit). */
  simulated: number;
  gains: Array<{ res: Id; amount: Decimal }>;
  /** Runde 3, Phase 3.6: in der Abwesenheit fertig gewordene Bauten (Knoten, Level). */
  built?: Array<{ id: Id; level: number }>;
}

export function saveGame(game: Game, store: StorageLike, now = Date.now()) {
  game.state.savedAt = now;
  store.setItem(SAVE_KEY, serialize(game.state));
}

export function loadGame(content: Content, store: StorageLike): Game | null {
  return loadSave(content, store).game;
}

/**
 * Spielstand laden. Ein alter Stand (vor dem Schnitt) wird nicht geladen: Sein Rohtext wandert unter `OLD_SAVE_KEY`
 * (damit ihn das neue Spiel nicht überschreibt) und kommt als `old` zurück – zum Sichern als Datei.
 */
export function loadSave(content: Content, store: StorageLike): { game: Game | null; old: string | null } {
  const text = store.getItem(SAVE_KEY);
  let old = store.getItem(OLD_SAVE_KEY);
  if (!text) return { game: null, old };
  try {
    return { game: new Game(content, deserialize(text, content)), old };
  } catch (e) {
    if (e instanceof OldSaveError) {
      store.setItem(OLD_SAVE_KEY, text);
      store.removeItem(SAVE_KEY);
      old = text;
    } else console.warn('Spielstand konnte nicht geladen werden', e);
    return { game: null, old };
  }
}

/** Alten Stand roh als Datei-Inhalt (unverändert, wie er im Speicher lag). */
export function oldSaveText(raw: string): string {
  return EXPORT_PREFIX + toBase64(raw);
}

/** Maximale Offline-Zeit in Sekunden. */
export function offlineCapSec(game: Game): number {
  return (game.balance.offlineHours + (game.stats['offlineHours'] ?? 0)) * 3600;
}

/**
 * Offline-Leistung (0–1): je Epoche aus den Balancing-Daten (Runde 3: Urzeit 15 %, je Epoche +5 %, höchstens 50 %),
 * plus Boni über die Kennzahl `offline%` (z. B. Führung des Helden), höchstens 100 %.
 */
export function offlineEfficiency(game: Game): number {
  const t = game.balance.offlineEfficiency;
  const base = t[Math.min(game.state.age, t.length) - 1] ?? t[t.length - 1] ?? 1;
  return Math.min(1, base + (game.stats['offline%'] ?? 0));
}

/**
 * Angerechnete Spielzeit für eine Abwesenheit (Runde 3, Phase 2): bis `offlineDecay.afterHours` mit der vollen
 * Offline-Leistung, danach nur noch mit `factor` davon (Standard: nach 2 h die Hälfte).
 */
export function offlineSimulated(game: Game, counted: number): { simulated: number; efficiency: number; efficiencyLate: number; decayAfter: number } {
  const efficiency = offlineEfficiency(game);
  const d = game.balance.offlineDecay;
  const decayAfter = d.afterHours * 3600;
  const efficiencyLate = efficiency * d.factor;
  const simulated = Math.min(counted, decayAfter) * efficiency + Math.max(0, counted - decayAfter) * efficiencyLate;
  return { simulated, efficiency, efficiencyLate, decayAfter };
}

/**
 * Offline-Fortschritt anwenden; liefert Zusammenfassung oder null bei < 10 s.
 * Runde 3, Phase 3.6 (UMBAU-PLAN 2.8): Alle Zeitgeber (Bauen, Forschen, Ausbilden, Lernen, Wellen-Uhr) laufen die ganze
 * angerechnete Abwesenheit (bis zur Grenze, 8 h) mit voller Geschwindigkeit. Nur die Produktion ist gebremst: mit
 * `offlineEfficiency`, nach 2 h nur noch mit der Hälfte davon.
 */
export function applyOffline(game: Game, now = Date.now()): OfflineSummary | null {
  const seconds = Math.max(0, (now - game.state.savedAt) / 1000);
  if (seconds < 10) return null;
  const counted = Math.min(seconds, offlineCapSec(game));
  const { simulated, efficiency, efficiencyLate, decayAfter } = offlineSimulated(game, counted);
  const before: Record<Id, Decimal> = {};
  for (const r of game.content.resources) before[r.id] = game.res(r.id);
  const queued = game.state.build.queue.map((o) => ({ id: o.id, level: o.level }));
  // Grobe Schritte sind genau genug, weil die Kette in Reihenfolge abgearbeitet wird.
  const step = counted > 1800 ? 5 : 1;
  const early = Math.min(counted, decayAfter);
  try {
    game.prodScale = efficiency;
    game.simulate(early, step);
    game.prodScale = efficiencyLate;
    if (counted > early) game.simulate(counted - early, step);
  } finally {
    game.prodScale = 1;
  }
  const gains: OfflineSummary['gains'] = [];
  for (const r of game.content.resources) {
    const d = game.res(r.id).sub(before[r.id]);
    if (d.gt(0.5)) gains.push({ res: r.id, amount: d });
  }
  const built = queued.filter((o) => game.node(o.id).level >= o.level);
  game.state.savedAt = now;
  return { seconds, counted, efficiency, efficiencyLate, decayAfter, simulated, gains, built };
}

export const EXPORT_PREFIX = 'ZDB1:';

function toBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

function fromBase64(b64: string): string {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

/** Spielstand als kopierbarer Text (Base64 mit Kennung). */
export function exportText(game: Game): string {
  return EXPORT_PREFIX + toBase64(serialize(game.state));
}

/** Text → Spiel. Akzeptiert auch Text ohne Kennung und rohes JSON. Wirft bei ungültigem Inhalt. */
export function importText(content: Content, text: string): Game {
  let t = text.trim();
  if (t.startsWith(EXPORT_PREFIX)) t = t.slice(EXPORT_PREFIX.length);
  const json = t.startsWith('{') ? t : fromBase64(t.replace(/\s+/g, ''));
  const state = deserialize(json, content);
  if (typeof state.age !== 'number' || typeof state.nodes !== 'object') throw new Error('Kein Spielstand');
  return new Game(content, state);
}
