import type { Game } from './game';

/** Grundwerte des Helden (aus den Daten). */
export interface HeroBase {
  atk: number;
  aps: number;
  hp: number;
  range: number;
  crit: number;
  critDmg: number;
}

export interface CombatConfig {
  hero: HeroBase;
}

export interface HeroStats {
  atk: number;
  aps: number;
  dps: number;
  hp: number;
  armor: number;
  regen: number;
  dodge: number;
  range: number;
  crit: number;
  targets: number;
  armorPen: number;
  antiAir: boolean;
  airMult: number;
  dot: number;
}

const st = (g: Game, k: string) => g.stats[k] ?? 0;

/** Abgeleitete Kampfwerte des Helden aus Grundwerten + Kennzahlen. */
export function heroStats(g: Game, base: HeroBase): HeroStats {
  const power = 1 + st(g, 'power%');
  const atk = (base.atk + st(g, 'hero.atk')) * (1 + st(g, 'hero.atk%')) * power;
  const aps = base.aps * (1 + st(g, 'hero.aps%'));
  const crit = Math.min(1, base.crit + st(g, 'hero.crit'));
  const dps = atk * aps * (1 + crit * (base.critDmg - 1));
  return {
    atk,
    aps,
    dps,
    hp: (base.hp + st(g, 'hero.hp')) * power,
    armor: st(g, 'hero.armor'),
    regen: st(g, 'hero.regen'),
    dodge: Math.min(0.75, st(g, 'hero.dodge')),
    range: base.range + st(g, 'hero.range'),
    crit,
    targets: 1 + st(g, 'hero.targets'),
    armorPen: Math.min(0.9, st(g, 'hero.armorPen')),
    antiAir: st(g, 'hero.antiAir') > 0,
    airMult: 1 + st(g, 'hero.airDmg%'),
    dot: st(g, 'hero.dot') * power,
  };
}
