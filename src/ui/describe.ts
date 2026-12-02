import { statLabel } from '../data/labels';
import { effectValue } from '../engine/formulas';
import type { Game } from '../engine/game';
import { D, fmt, type Decimal } from '../engine/num';
import type { Effect, Id } from '../engine/types';

export function resName(g: Game, id: Id): string {
  return g.resById.get(id)?.name ?? id;
}

function list(g: Game, m: Record<Id, number>, mult: Decimal): string {
  return Object.entries(m)
    .map(([r, a]) => `${fmt(mult.mul(a))} ${resName(g, r)}`)
    .join(' + ');
}

/** Text für einen Effekt auf gegebener Stufe/Level, inkl. aktiver Multiplikatoren. */
export function describeEffect(g: Game, e: Effect, tier: number, level: number): string {
  const v = effectValue(e, tier, level, g.balance);
  switch (e.type) {
    case 'produce':
      return `${fmt(v.mul(g.prodMult(e)))} ${resName(g, e.res)}/min`;
    case 'convert': {
      const cycles = v.mul(g.prodMult(e));
      return `${list(g, e.input, cycles)} → ${list(g, e.output, cycles)} /min`;
    }
    case 'storage': {
      const grp = g.content.storageGroups.find((x) => x.id === e.group)?.name ?? e.group;
      return `+${fmt(v)} Lagerplatz (${grp})`;
    }
    case 'stat': {
      const l = statLabel(e.key, (id) => resName(g, id), (id) => g.content.storageGroups.find((x) => x.id === id)?.name ?? id);
      return `${l.name} ${fmtStat(v.toNumber(), l.fmt)}`;
    }
  }
}

export function fmtStat(v: number, f: 'pct' | 'num' | 'sec' | 'h'): string {
  const sign = v >= 0 ? '+' : '−';
  const a = Math.abs(v);
  if (f === 'pct') return `${sign}${fmt(D(a * 100))} %`;
  if (f === 'sec') return `${sign}${fmt(D(a))} s`;
  if (f === 'h') return `${sign}${fmt(D(a))} h`;
  return `${sign}${fmt(D(a))}`;
}
