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
 * Runde 3, Phase 6.1: Offline-Nachrechnung als Lauf in Stücken (für den Ladebildschirm). Statt Sekunde für Sekunde rechnet
 * der Lauf in großen Schritten (`balance.offlineCalc.step`), aber nie über das Ende eines Baus hinweg; während eines
 * Kampfes kleine Schritte. Entdeckungen werden nur alle `discoverSec` s geprüft und am Ende noch einmal,
 * Bedarf der Rezept-Automatik und Gelerntes nur alle `refreshSec` s aufgefrischt.
 * Runde 3, Phase 3.6 (UMBAU-PLAN 2.8): Alle Zeitgeber (Bauen, Forschen, Ausbilden, Lernen, Wellen-Uhr) laufen die ganze
 * angerechnete Abwesenheit (bis zur Grenze, 8 h) mit voller Geschwindigkeit. Nur die Produktion ist gebremst: mit
 * `offlineEfficiency`, nach 2 h nur noch mit der Hälfte davon.
 */
export class OfflineRun {
  readonly seconds: number;
  readonly counted: number;
  /** Bereits nachgerechnete Sekunden (0 … counted). */
  done = 0;
  private readonly calc: ReturnType<typeof offlineSimulated>;
  private readonly before: Record<Id, Decimal> = {};
  private readonly queued: Array<{ id: Id; level: number }>;
  private finished = false;

  constructor(
    readonly game: Game,
    readonly now: number,
  ) {
    this.seconds = Math.max(0, (now - game.state.savedAt) / 1000);
    this.counted = Math.min(this.seconds, offlineCapSec(game));
    this.calc = offlineSimulated(game, this.counted);
    for (const r of game.content.resources) this.before[r.id] = game.res(r.id);
    this.queued = game.state.build.queue.map((o) => ({ id: o.id, level: o.level }));
  }

  /** Anteil fertig (0–1). */
  get progress(): number {
    return this.counted > 0 ? this.done / this.counted : 1;
  }

  get complete(): boolean {
    return this.done >= this.counted - 1e-9;
  }

  /** Rechnet höchstens `budgetMs` Millisekunden (mindestens einen Schritt) weiter; true = fertig. */
  run(budgetMs = Infinity): boolean {
    const g = this.game;
    const c = g.balance.offlineCalc;
    const t0 = budgetMs < Infinity ? performance.now() : 0;
    const keep = { every: g.discoverEvery, refresh: g.refreshEvery, scale: g.prodScale };
    g.discoverEvery = c.discoverSec;
    g.refreshEvery = c.refreshSec;
    try {
      while (!this.complete) {
        const early = this.done < this.calc.decayAfter;
        // Schritt: groß, aber nicht über das Ende eines Baus und nicht über den Rückgang der Offline-Leistung hinweg
        let dt = g.state.waves.battle ? c.battleStep : early ? c.step : c.stepLate;
        dt = Math.min(dt, this.counted - this.done, Math.max(c.minStep, g.nextBuildIn()));
        if (early) dt = Math.min(dt, this.calc.decayAfter - this.done);
        g.prodScale = early ? this.calc.efficiency : this.calc.efficiencyLate;
        g.tick(dt);
        this.done += dt;
        if (budgetMs < Infinity && performance.now() - t0 >= budgetMs) break;
      }
    } finally {
      g.discoverEvery = keep.every;
      g.refreshEvery = keep.refresh;
      g.prodScale = keep.scale;
    }
    return this.complete;
  }

  /** Lauf zu Ende rechnen und die Zusammenfassung liefern (null bei < 10 s Abwesenheit). */
  finish(): OfflineSummary | null {
    const g = this.game;
    if (this.seconds < 10) return null;
    this.run();
    if (!this.finished) {
      this.finished = true;
      g.checkDiscoveries(false);
      g.state.savedAt = this.now;
    }
    const gains: OfflineSummary['gains'] = [];
    for (const r of g.content.resources) {
      const d = g.res(r.id).sub(this.before[r.id]);
      if (d.gt(0.5)) gains.push({ res: r.id, amount: d });
    }
    const built = this.queued.filter((o) => g.node(o.id).level >= o.level);
    const { simulated, efficiency, efficiencyLate, decayAfter } = this.calc;
    return { seconds: this.seconds, counted: this.counted, efficiency, efficiencyLate, decayAfter, simulated, gains, built };
  }
}

/** Offline-Lauf beginnen; null bei < 10 s Abwesenheit (dann gibt es nichts nachzurechnen). */
export function startOffline(game: Game, now = Date.now()): OfflineRun | null {
  const run = new OfflineRun(game, now);
  return run.seconds < 10 ? null : run;
}

/** Offline-Fortschritt am Stück anwenden; liefert Zusammenfassung oder null bei < 10 s. */
export function applyOffline(game: Game, now = Date.now()): OfflineSummary | null {
  return startOffline(game, now)?.finish() ?? null;
}

/**
 * Die Rechnung vor Phase 6.1 (Sekunde für Sekunde, ab 30 min in 5-s-Schritten) – nur noch als Vergleich für den Test,
 * dass die schnelle Nachrechnung kaum abweicht.
 */
export function applyOfflineExact(game: Game, now = Date.now()): OfflineSummary | null {
  const seconds = Math.max(0, (now - game.state.savedAt) / 1000);
  if (seconds < 10) return null;
  const counted = Math.min(seconds, offlineCapSec(game));
  const { simulated, efficiency, efficiencyLate, decayAfter } = offlineSimulated(game, counted);
  const before: Record<Id, Decimal> = {};
  for (const r of game.content.resources) before[r.id] = game.res(r.id);
  const queued = game.state.build.queue.map((o) => ({ id: o.id, level: o.level }));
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
