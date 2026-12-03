import { statLabel } from '../data/labels';
import { convertInput, effectValue } from '../engine/formulas';
import type { Game } from '../engine/game';
import { D, fmt, type Decimal } from '../engine/num';
import type { Cond, Effect, Id } from '../engine/types';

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
      return `${list(g, convertInput(e, tier), cycles)} → ${list(g, e.output, cycles)} /min`;
    }
    case 'storage': {
      const grp = g.content.storageGroups.find((x) => x.id === e.group)?.name ?? e.group;
      return `+${fmt(v)} Lagerplatz (${grp})`;
    }
    case 'intel': {
      const name = g.content.combat.intel[e.info] ?? e.info;
      return v.gt(0) ? name : '';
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

// ------------------------------------------------------------ Bedingungen („Benötigt“)

/** Wohin ein Eintrag der „Benötigt“-Liste springt. */
export type JumpTarget = { kind: 'node' | 'cat' | 'realm' | 'research' | 'res'; id: Id } | { kind: 'village' } | null;

const statNames: Record<string, string> = {
  kills: 'Gegner besiegt',
  'waves.won': 'Wellen abgewehrt',
  buys: 'Käufe',
};

/** Lesbarer Text und Sprungziel für eine einfache Bedingung. */
export function condText(g: Game, c: Cond): { text: string; target: JumpTarget } {
  if (c === true) return { text: '–', target: null };
  if ('stat' in c) {
    const m = /^(made|spent):(.+)$/.exec(c.stat);
    if (m) {
      const verb = m[1] === 'made' ? (m[2] === 'trees' ? 'gepflanzt' : 'hergestellt') : 'ausgegeben';
      return { text: `${fmt(D(c.gte))} ${resName(g, m[2])} ${verb}`, target: { kind: 'res', id: m[2] } };
    }
    const k = /^kills:(.+)$/.exec(c.stat);
    if (k) return { text: `${fmt(D(c.gte))} Gegner (${k[1]}) besiegt`, target: null };
    return { text: `${fmt(D(c.gte))} ${statNames[c.stat] ?? c.stat}`, target: null };
  }
  if ('res' in c) return { text: `${fmt(D(c.gte))} ${resName(g, c.res)} auf Lager`, target: { kind: 'res', id: c.res } };
  if ('node' in c) {
    const def = g.nodeById.get(c.node);
    const known = g.isVisible(c.node);
    const name = known ? def?.name ?? c.node : '???';
    const tier = c.tier ?? 1;
    const lvl = c.level ?? 1;
    const what = tier > 1 ? `${known ? g.nodeName(c.node, tier) : name} Level ${lvl}` : lvl > 1 ? `${name} Level ${lvl}` : `${name} gebaut`;
    return { text: what, target: known ? { kind: 'node', id: c.node } : null };
  }
  if ('levels' in c) return { text: `${c.levels} Level insgesamt`, target: { kind: 'village' } };
  if ('age' in c) {
    const a = g.content.ages.find((x) => x.n === c.age);
    return { text: `Zeitalter: ${a?.name ?? c.age}`, target: { kind: 'village' } };
  }
  if ('flag' in c) {
    const f = c.flag;
    if (f.startsWith('research:')) {
      const r = g.researchById.get(f.slice(9));
      return { text: `Forschung: ${r?.name ?? f.slice(9)}`, target: r ? { kind: 'research', id: r.id } : null };
    }
    if (f.startsWith('choice:')) {
      const ch = g.choiceById.get(f.slice(7));
      const opt = c.eq ? ch?.options.find((o) => o.id === c.eq)?.name : undefined;
      return { text: opt ? `${ch?.name}: ${opt}` : `${ch?.name ?? 'Wahl'} getroffen`, target: ch ? { kind: 'cat', id: ch.category } : null };
    }
    const named: Record<string, string> = { waveSeen: 'Erste Welle angekündigt', prestiged: 'Ein neues Zeitalter der Menschheit begonnen' };
    return { text: named[f] ?? f, target: null };
  }
  if ('visible' in c) {
    const known = g.isVisible(c.visible);
    const name = g.nodeById.get(c.visible)?.name ?? g.catById.get(c.visible)?.name ?? g.realmById.get(c.visible)?.name ?? c.visible;
    return { text: `${known ? name : '???'} entdeckt`, target: null };
  }
  if ('not' in c) return { text: `nicht: ${condText(g, c.not).text}`, target: null };
  return { text: '…', target: null };
}
