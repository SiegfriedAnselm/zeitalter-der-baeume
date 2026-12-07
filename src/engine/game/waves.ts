// Wellen (Ablauf, Auto-Wellen, Prognose) und aktive Fähigkeiten des Helden.
// Teil der Klasse Game (../game.ts): Game reicht die Methoden hierher weiter (Runde 3, Phase 2.4).
import { D } from '../num';
import type { Id } from '../types';
import { deserialize, serialize } from '../state';
import { applyLosses } from '../army';
import { estimateWave, finishBattle, startBattle, stepBattle } from '../combat';
import { woundResidents } from '../residents';

import type { Game, WavePrediction } from '../game';

export function tickWaves(game: Game, dt: number) {
  const w = game.state.waves;
  const cfg = game.content.combat.waves;
  const t = game.state.time;
  if (!game.state.flags.waveSeen && game.check(cfg.firstWave.cond)) {
    game.state.flags.waveSeen = '1';
    game.events.push({ type: 'waveAnnounced', wave: w.next });
    game.log(cfg.firstWave.text, 'warn');
    game.markDirty();
  }
  if (w.battle) {
    let left = dt;
    while (left > 1e-9 && w.battle) {
      const step = Math.min(0.1, left);
      left -= step;
      const r = stepBattle(game, w.battle, step);
      if (r) game.endBattle(r === 'win');
    }
    return;
  }
  // Wellen starten nie von selbst – nur die selbst eingeschaltete Automatik (Wachglocke) startet sie.
  if (w.auto && game.canAutoWave() && t >= w.restUntil) {
    game.startWave();
  }
}

export function setAutoWaves(game: Game, on: boolean) {
  game.state.waves.auto = on && game.canAutoWave();
}

export function canAutoWave(game: Game): boolean {
  return (game.stats['waves.auto'] ?? 0) > 0;
}

export function startWave(game: Game): boolean {
  const w = game.state.waves;
  if (w.battle || !game.state.flags.waveSeen) return false;
  w.battle = startBattle(game, w.next);
  game.events.push({ type: 'waveStart', wave: w.next });
  return true;
}

export function endBattle(game: Game, won: boolean) {
  const w = game.state.waves;
  const b = w.battle!;
  const result = finishBattle(game, b, won);
  w.battle = null;
  w.last = result;
  w.restUntil = game.state.time + game.content.combat.waves.restSec;
  // Gilden: Wellen-Schaden verwundet Bewohner (sie sterben nicht, fallen aber eine Zeit aus)
  const rb = game.balance.residents;
  const healthy = game.state.residents.list.filter((r) => !(r.woundedUntil! > game.state.time)).length;
  const wounded = !won ? Math.max(1, Math.round(healthy * rb.woundShareLose)) : b.wallHp / b.wallMax < rb.woundWallBelow ? 1 : 0;
  const hurt = wounded > 0 ? woundResidents(game, wounded) : [];
  // Militär (Phase 5): Soldaten können fallen, die Miliz wird verwundet und lernt
  const lossFrac = b.armyMax ? 1 - (b.armyHp ?? 0) / b.armyMax : 0;
  const losses = b.armyMax ? applyLosses(game, lossFrac, true) : null;
  // Runde 3, Phase 2.6 (0.8.4): Verluste ins Ergebnis – die Wellen-Tafel zeigt Gefallene und Verwundete
  result.fallen = losses?.dead ?? {};
  result.saved = losses?.saved ?? 0;
  result.wounded = [...hurt.map((r) => r.name), ...(losses?.woundedNames ?? [])];
  if (won) {
    w.best = Math.max(w.best, b.wave);
    w.next = b.wave + 1;
    // Runde 3, Phase 2.5: Siege zählen (Mission „drei Wellen“, Auto-Wellen ab 5, Heureka bei 25)
    game.addStat('waves.won', D(1));
    game.log(`Welle ${b.wave} abgewehrt${result.boss ? ' – Boss besiegt!' : ''}. +${Math.round(result.fame)} Ruhm.`, 'level');
  } else {
    w.auto = false;
    game.log(`Welle ${b.wave} hat die Mauer durchbrochen. Ein Teil der Vorräte ist verloren.`, 'warn');
  }
  game.events.push({ type: 'waveEnd', result });
  game.markDirty();
}

export function waveEstimate(game: Game, wave = game.state.waves.next) {
  return estimateWave(game, wave);
}

/** Probelauf der Welle auf einer Kopie des Spiels (ohne Fähigkeiten). Wird zwischengespeichert. */
export function predictWave(game: Game, wave = game.state.waves.next): WavePrediction {
  const army = Object.values(game.state.army.units).reduce((n, t) => n + t.plain * 1 + t.geared * 1000, 0);
  const militia = game.state.residents.list.filter((r) => r.at === game.content.combat.militia?.node && !(r.woundedUntil! > game.state.time)).length;
  // Runde 3, Phase 2: höchstens 30 s alt – Munition, Ausrüstung und Verwundete ändern sich auch ohne neue Level
  const key = `${wave}|${game.totalLevels}|${game.state.age}|${Object.keys(game.state.flags).length}|${army}|${militia}|${Math.floor(game.state.time / 30)}`;
  if (game.predictCache?.key === key) return game.predictCache.value;
  const copy = { ...game.state, waves: { ...game.state.waves, battle: null }, abilities: {} };
  const clone = new (game.constructor as typeof Game)(game.content, deserialize(serialize(copy), game.content));
  const b = startBattle(clone, wave);
  let r: 'win' | 'lose' | null = null;
  while (!r) r = stepBattle(clone, b, 0.2);
  const value: WavePrediction = { won: r === 'win', wallLeft: b.wallHp / b.wallMax, killed: b.killed, total: b.total, t: b.t };
  game.predictCache = { key, value };
  return value;
}

export function isAbilityActive(game: Game, id: Id): boolean {
  const a = game.state.abilities[id];
  return !!a && game.state.time < a.until;
}

/** Sekunden bis zur Bereitschaft (0 = bereit). */
export function abilityCooldown(game: Game, id: Id): number {
  const a = game.state.abilities[id];
  return a ? Math.max(0, a.ready - game.state.time) : 0;
}

export function activateAbility(game: Game, id: Id): boolean {
  const def = game.nodeById.get(id);
  if (!def?.ability || game.node(id).level <= 0 || game.abilityCooldown(id) > 0) return false;
  // Runde 3, Phase 2.5: Fähigkeiten nur während einer laufenden Welle; Abklingzeiten grob angehoben (balance.ts)
  if (!game.state.waves.battle) return false;
  const cd = def.ability.cooldown * game.balance.abilityCooldownMult * Math.max(0.2, 1 + (game.stats['ability.cd%'] ?? 0));
  game.state.abilities[id] = { until: game.state.time + def.ability.duration, ready: game.state.time + cd };
  game.events.push({ type: 'ability', id });
  game.recompute();
  return true;
}
