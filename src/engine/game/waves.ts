// Wellen (Ablauf, Auto-Wellen, Prognose) und aktive Fähigkeiten des Helden.
// Teil der Klasse Game (../game.ts): Game reicht die Methoden hierher weiter (Runde 3, Phase 2.4).
import { D } from '../num';
import type { Id } from '../types';
import { deserialize, serialize } from '../state';
import { applyLosses, feedArmy, wearGear } from '../army';
import { estimateWave, finishBattle, startBattle, stepBattle } from '../combat';
import { woundResidents } from '../residents';
import { afterBattle, tickFort } from './fort';
import { dropGem, socketParts, tickHero } from './hero';
import { tickScout } from './scout';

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
  // Runde 3, Phase 9: Aufklärung verbraucht ihre Versorgung (auch während einer Welle)
  tickScout(game, dt);
  if (w.battle) {
    // Runde 3, Phase 7 (Spieltest 0.8.0): doppeltes Tempo – die Welle läuft doppelt so schnell, das Dorf nicht
    runBattle(game, dt * (w.speed === 2 ? 2 : 1), dt);
    return;
  }
  // Runde 3, Phase 8: zwischen den Wellen bessert die Ausbesserung die Mauern aus
  tickFort(game, dt);
  // Runde 3, Phase 9: zwischen den Wellen erholt sich der Held
  tickHero(game, dt, false);
  // Wellen starten nie von selbst – nur die selbst eingeschaltete Automatik (Wachglocke) startet sie.
  if (w.auto && game.canAutoWave() && t >= w.restUntil) {
    game.startWave();
  }
}

/**
 * Kampf um `dt` Kampfsekunden weiterrechnen, während `real` Spielsekunden vergehen (Feldküche je Schritt).
 * Läuft der Kampf schneller als die Spielzeit (Tempo ×2, Sofort auswerten), laufen aktive Fähigkeiten in
 * Kampfzeit ab – sonst wirkte eine 8-s-Fähigkeit 16 s bzw. die ganze Welle (Prüfung Phase 7).
 */
function runBattle(game: Game, dt: number, real = dt) {
  const w = game.state.waves;
  const extra = dt > 0 ? Math.max(0, 1 - real / dt) : 0;
  let left = dt;
  while (left > 1e-9 && w.battle) {
    const step = Math.min(0.1, left);
    left -= step;
    if (extra > 0) {
      let ended = false;
      for (const a of Object.values(game.state.abilities)) {
        if (a.until <= game.state.time) continue;
        a.until -= step * extra;
        if (a.until <= game.state.time) ended = true;
      }
      if (ended) game.recompute();
    }
    const fed = feedArmy(game, step);
    w.battle.eaten = (w.battle.eaten ?? 0) + fed.eaten;
    if (fed.hungry && !w.battle.hungry) w.battle.log.unshift('Die Feldküche ist leer – die Soldaten kämpfen hungrig.');
    w.battle.hungry = fed.hungry;
    if (fed.hungry) w.battle.starved = true;
    // Runde 3, Phase 9: Ausdauer sinkt in Kampfzeit (auch bei „Sofort auswerten“)
    tickHero(game, step, true);
    const r = stepBattle(game, w.battle, step);
    if (r) game.endBattle(r === 'win');
  }
}

/**
 * Runde 3, Phase 7 (Spieltest 0.8.0): Sofort auswerten – die laufende Welle wird ohne Zuschauen zu Ende gerechnet
 * (gleiche Regeln, Fähigkeiten wirken nur, solange sie schon laufen).
 */
export function resolveWave(game: Game): boolean {
  const w = game.state.waves;
  if (!w.battle) return false;
  runBattle(game, game.content.combat.waves.maxSec + 1, 0);
  return true;
}

/** Kampftempo ×1 oder ×2. */
export function setWaveSpeed(game: Game, speed: number) {
  game.state.waves.speed = speed === 2 ? 2 : 1;
  game.markDirty();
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
  // Fähigkeiten gibt es nur während einer Welle – mit ihrem Ende enden sie (auch nach „Sofort auswerten“)
  for (const a of Object.values(game.state.abilities)) a.until = Math.min(a.until, game.state.time);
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
  // Runde 3, Phase 7 (PK 0.3): Ausrüstung verschleißt, Ersatz aus dem Lager; Feldküche ins Ergebnis
  const wear = wearGear(game, won);
  result.worn = wear.worn;
  result.unequipped = wear.unequipped;
  result.eaten = b.eaten ?? 0;
  // Runde 3, Phase 8: Schaden an Mauern, Türmen und Gebäuden; fehlende Munition ins Ergebnis
  result.damaged = afterBattle(game, b, won);
  if (b.ammoShort) result.ammoShort = b.ammoShort;
  if (won) {
    w.best = Math.max(w.best, b.wave);
    w.next = b.wave + 1;
    // Runde 3, Phase 2.5: Siege zählen (Mission „drei Wellen“, Auto-Wellen ab 5, Heureka bei 25)
    game.addStat('waves.won', D(1));
    // Runde 3, Phase 9: Edelstein – Chance je Sieg, Boss sicher (sobald ein Ausrüstungsteil mit Sockeln steht)
    if (socketParts(game).length) {
      const gem = dropGem(game, result.boss);
      if (gem) result.gem = gem;
    }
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
  // Runde 3, Phase 8: Turmtypen, Spezialisierungen und Schäden ändern die Prognose ebenfalls
  const fort = game.state.fort;
  const fk = `${JSON.stringify(fort.slots)}|${Object.values(fort.dmg).reduce((s, v) => s + v, 0).toFixed(3)}`;
  const key = `${wave}|${game.totalLevels}|${game.state.age}|${Object.keys(game.state.flags).length}|${army}|${militia}|${Math.floor(game.state.time / 30)}|${fk}`;
  if (game.predictCache?.key === key) return game.predictCache.value;
  const copy = { ...game.state, waves: { ...game.state.waves, battle: null }, abilities: {} };
  const clone = new (game.constructor as typeof Game)(game.content, deserialize(serialize(copy), game.content));
  const b = startBattle(clone, wave);
  let r: 'win' | 'lose' | null = null;
  // Runde 3, Phase 7: Feldküche auch im Probelauf – hungrige Soldaten schlagen schwächer zu
  while (!r) {
    b.hungry = feedArmy(clone, 0.2).hungry;
    r = stepBattle(clone, b, 0.2);
  }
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
  if (!def?.ability || !game.isActive(id) || game.abilityCooldown(id) > 0) return false;
  // Runde 3, Phase 2.5: Fähigkeiten nur während einer laufenden Welle; Abklingzeiten grob angehoben (balance.ts)
  if (!game.state.waves.battle) return false;
  const cd = def.ability.cooldown * game.balance.abilityCooldownMult * Math.max(0.2, 1 + (game.stats['ability.cd%'] ?? 0));
  game.state.abilities[id] = { until: game.state.time + def.ability.duration, ready: game.state.time + cd };
  game.events.push({ type: 'ability', id });
  game.recompute();
  return true;
}
