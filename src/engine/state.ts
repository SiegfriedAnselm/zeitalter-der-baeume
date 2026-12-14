import { D, Decimal } from './num';
import { newArmy } from './army';
import { newResidents } from './residents';
import type { Content, FortState, GameState, HeroState, ScoutState } from './types';

export const SAVE_VERSION = 31;

/**
 * Spielstand-Schnitt: Stände vor dieser Version werden nicht migriert, sondern abgelehnt (`OldSaveError`). Runde 3,
 * Phase 1: v13 (10 Epochen). Runde 3, Phase 2.8: v18 (Stufen als eigene Knoten – neue Kennungen, einmaliger Neustart).
 * Ab hier gilt wieder: jede Zustandsänderung = neue Version + Migration + Ladetest.
 */
export const SAVE_CUT_VERSION = 18;

/** Alter Spielstand (vor dem Schnitt): lässt sich nicht laden, der Rohtext bleibt zum Sichern erhalten. */
export class OldSaveError extends Error {
  constructor(
    readonly version: number,
    readonly raw: string,
  ) {
    super(`Spielstand v${version} stammt aus einer älteren Spielversion (vor 0.9.0) und kann nicht geladen werden`);
    this.name = 'OldSaveError';
  }
}

export function newState(content: Content): GameState {
  const res: Record<string, Decimal> = {};
  for (const [k, v] of Object.entries(content.start.resources ?? {})) res[k] = D(v);
  const nodes: GameState['nodes'] = {};
  for (const [k, v] of Object.entries(content.start.nodes ?? {})) nodes[k] = { ...v };
  return {
    version: SAVE_VERSION,
    time: 0,
    savedAt: Date.now(),
    res,
    nodes,
    stats: {},
    flags: { ...(content.start.flags ?? {}) },
    age: 1,
    doctrines: {},
    discovered: {},
    viewed: {},
    abilities: {},
    waves: newWaves(),
    research: newResearch(),
    legacy: { runs: 0, bestAge: 1, bestWave: 0, earned: 0 },
    residents: newResidents(content),
    army: newArmy(),
    build: { queue: [] },
    energy: {},
    fort: newFort(),
    scout: newScout(),
    hero: newHero(),
    log: [],
  };
}

/** Runde 3, Phase 8 (Spielstand 30): Festung ohne Wahl und ohne Schaden. */
export function newFort(seed = 0x5eed8): FortState {
  return { slots: {}, dmg: {}, rng: seed | 0 };
}

/** Runde 3, Phase 9 (Spielstand 31): Aufklärung ohne Stufe. */
export function newScout(seed = 0x5c0d7): ScoutState {
  return { stage: 0, seed: seed | 0 };
}

/** Runde 3, Phase 9 (Spielstand 31): ausgeruhter Held ohne Schmuck-Würfe und Edelsteine. */
export function newHero(seed = 0x4e70): HeroState {
  return { stamina: 1, rolls: {}, gems: [], sockets: {}, rng: seed | 0 };
}

export function newResearch(): GameState['research'] {
  return { done: {}, level: {}, queue: [], progress: 0, eureka: {} };
}

export function newWaves(): GameState['waves'] {
  return { next: 1, best: 0, restUntil: 0, auto: false, battle: null, last: null };
}

/** Zustand → JSON-fähiges Objekt (Decimal als Text). */
export function serialize(s: GameState): string {
  return JSON.stringify(s, function (this: any, k, v) {
    const orig = this[k];
    return orig instanceof Decimal ? '§' + orig.toString() : v;
  });
}

/** Text → Zustand (inkl. Migrationen). Wirft bei ungültigen Daten. */
export function deserialize(text: string, content: Content): GameState {
  const raw = JSON.parse(text, (_k, v) => (typeof v === 'string' && v.startsWith('§') ? new Decimal(v.slice(1)) : v));
  if (!raw || typeof raw !== 'object' || typeof raw.version !== 'number') throw new Error('Kein gültiger Spielstand');
  let s = raw as GameState;
  if (s.version > SAVE_VERSION) throw new Error('Spielstand stammt aus einer neueren Version');
  if (s.version < SAVE_CUT_VERSION) throw new OldSaveError(s.version, text);
  return runMigrations(s, content);
}

/**
 * Migrationen bis zur aktuellen Version und Auffüllen fehlender Felder – ohne den Schnitt zu prüfen. `deserialize`
 * ruft das erst nach dem Schnitt auf; Tests prüfen damit die Migrationen vor dem Schnitt weiter (Runde 3, Phase 2.8).
 */
export function runMigrations(s: GameState, content: Content): GameState {
  while (s.version < SAVE_VERSION) {
    const m = migrations[s.version];
    const c = content.saveMigrations?.[s.version];
    if (m) s = m(s);
    else if (c) s = c(s, content);
    // Inhalte ohne eigene Migration für diese Version: nur die Versionsnummer weiterzählen.
    else s = { ...s, version: s.version + 1 };
  }
  // Fehlende Felder mit Standardwerten auffüllen (robust gegen ältere Stände).
  const base = newState(content);
  return { ...base, ...s, flags: { ...base.flags, ...s.flags } };
}

/** Text ohne Prüfung und Migration in ein Objekt (Decimal aus '§…'). Für Tests der alten Migrationen. */
export function parseRaw(text: string): GameState {
  return JSON.parse(text, (_k, v) => (typeof v === 'string' && v.startsWith('§') ? new Decimal(v.slice(1)) : v));
}

/**
 * Engine-Migrationen (bis v12 nur noch Geschichte: vor dem Schnitt `SAVE_CUT_VERSION` wird nichts mehr migriert) (inhaltliche liegen in `content.saveMigrations`, ab v6 → v7): migrations[v] wandelt einen Stand der Version v in v+1 um.
 * Beispiel für spätere Versionen: 1: (s) => ({ ...s, version: 2, neuesFeld: 0 })
 */
export const migrations: Record<number, (s: any) => any> = {
  0: (s) => ({ ...s, version: 1, viewed: s.viewed ?? {}, doctrines: s.doctrines ?? {} }),
  1: (s) => ({ ...s, version: 2, abilities: s.abilities ?? {} }),
  2: (s) => ({ ...s, version: 3, waves: s.waves ?? newWaves() }),
  3: (s) => ({ ...s, version: 4, research: s.research ?? newResearch() }),
  4: (s) => ({ ...s, version: 5, legacy: s.legacy ?? { runs: 0, bestAge: s.age ?? 1, bestWave: s.waves?.best ?? 0, earned: 0 } }),
  // v6: Pause-Knopf → Auslastungsregler (pausiert = 0 %, sonst 100 %)
  5: (s) => {
    const nodes: Record<string, any> = {};
    for (const [id, n] of Object.entries<any>(s.nodes ?? {})) {
      const { paused, ...rest } = n;
      nodes[id] = paused ? { ...rest, load: 0 } : rest;
    }
    return { ...s, version: 6, nodes };
  },
  // v8 (Phase 2b): Wellen starten nie mehr von selbst – der Countdown der ersten Welle entfällt.
  // Eine angekündigte, noch nicht gestartete Welle wartet jetzt auf „Welle starten“.
  7: (s) => {
    if (!s.waves) return { ...s, version: 8 };
    const { comesAt: _drop, ...waves } = s.waves;
    return { ...s, version: 8, waves };
  },
  // v15 (Runde 3, Phase 2.5): „waves.won“ wurde nie gezählt – aus der besten Welle ableiten (jede Welle bis dahin war ein Sieg).
  14: (s) => {
    const best = Number(s.waves?.best ?? 0);
    const stats = { ...(s.stats ?? {}) };
    const had = stats['waves.won'] instanceof Decimal ? (stats['waves.won'] as Decimal).toNumber() : Number(stats['waves.won'] ?? 0);
    if (best > had) stats['waves.won'] = new Decimal(best);
    return { ...s, version: 15, stats };
  },
  // v17 (Runde 3, Phase 2.6, 0.8.4): Wellen-Ergebnis mit Gefallenen und Verwundeten – alte Ergebnisse ohne Angaben
  16: (s) => {
    const last = s.waves?.last;
    if (!last) return { ...s, version: 17 };
    return { ...s, version: 17, waves: { ...s.waves, last: { fallen: {}, saved: 0, wounded: [], ...last } } };
  },
  // v21 (Runde 3, Phase 3.6): Bauschlange. Bis v20 war jeder Kauf sofort fertig – alte Käufe gelten als fertig gebaut.
  20: (s) => ({ ...s, version: 21, build: { queue: [] } }),
};
