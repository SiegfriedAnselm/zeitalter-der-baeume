// Prestige „Neues Zeitalter der Menschheit“ und Vermächtnis.
// Teil der Klasse Game (../game.ts): Game reicht die Methoden hierher weiter (Runde 3, Phase 2.4).
import { D } from '../num';
import type { Id } from '../types';
import { newState } from '../state';
import { newResidents, rngSeedFrom } from '../residents';

import type { Game } from '../game';

/** Gehört der Knoten / die Kategorie zum Vermächtnis (bleibt beim Prestige)? */
export function isLegacy(game: Game, id: Id): boolean {
  const p = game.balance.prestige;
  if (id === p.realm) return true;
  const cat = game.catById.get(id) ?? game.catById.get(game.nodeById.get(id)?.category ?? game.choiceById.get(id)?.category ?? '');
  return cat?.realm === p.realm;
}

export function prestigeGain(game: Game): number {
  const p = game.balance.prestige;
  const age = Math.max(game.state.age, 1);
  if (age < p.minAge) return 0;
  const best = Math.max(game.state.waves.best, 0);
  const gain = p.ageBase * Math.pow(age - p.minAge + 1, p.agePow) + best * p.perWave + game.totalLevels / p.perLevels;
  return Math.floor(gain * (1 + (game.stats['legacy%'] ?? 0)));
}

export function prestigeInfo(game: Game): { ok: boolean; gain: number; minAge: number } {
  const p = game.balance.prestige;
  const gain = game.prestigeGain();
  return { ok: game.state.age >= p.minAge && gain > 0, gain, minAge: p.minAge };
}

/**
 * „Neues Zeitalter der Menschheit“: alles zurück auf Anfang außer dem Vermächtnis
 * (dessen Knoten, Punkte und Bestwerte). Startboni des Vermächtnisses wirken sofort.
 */
export function prestige(game: Game): boolean {
  const info = game.prestigeInfo();
  if (!info.ok) return false;
  const p = game.balance.prestige;
  const old = game.state;
  const ns = newState(game.content);
  for (const [id, st] of Object.entries(old.nodes)) if (game.isLegacy(id)) ns.nodes[id] = { tier: st.tier, level: st.level };
  for (const [id, t] of Object.entries(old.discovered)) if (game.isLegacy(id) || id === 'res:' + p.resource) ns.discovered[id] = t;
  for (const [id, v] of Object.entries(old.viewed)) if (game.isLegacy(id)) ns.viewed[id] = v;
  ns.res[p.resource] = game.res(p.resource).add(info.gain);
  ns.legacy = {
    runs: old.legacy.runs + 1,
    bestAge: Math.max(old.legacy.bestAge, old.age),
    bestWave: Math.max(old.legacy.bestWave, old.waves.best),
    earned: old.legacy.earned + info.gain,
  };
  ns.flags.prestiged = '1';
  ns.log = old.log.slice(0, 40);
  ns.savedAt = old.savedAt;
  // Neue Bewohner für den neuen Durchgang – anderer Startwert, damit nicht dieselben Namen kommen
  ns.residents = newResidents(game.content, rngSeedFrom(old.residents.rng, ns.legacy.runs));
  ns.time = old.time; // Spielzeit läuft weiter (Chronik, Statistik)
  game.state = ns;
  game.predictCache = null;
  game.recompute();
  // Startboni: Zeitalter und Rohstoffe
  // Runde 3: nie in eine gesperrte Epoche (Epoche 10 bis Phase 13) starten
  const startAge = Math.min(game.content.ages.filter((a) => !a.locked).length, 1 + Math.floor(game.stats['start.age'] ?? 0));
  if (startAge > 1) game.state.age = startAge;
  for (const [k, v] of Object.entries(game.stats)) {
    const m = /^start:(.+)$/.exec(k);
    if (m && game.resById.has(m[1])) game.gain(m[1], D(v));
  }
  game.recompute();
  game.log(`Ein neues Zeitalter der Menschheit beginnt (Durchgang ${ns.legacy.runs + 1}). +${info.gain} Vermächtnis.`, 'age');
  game.checkDiscoveries(true);
  game.events.push({ type: 'prestige', gain: info.gain, runs: ns.legacy.runs });
  return true;
}
