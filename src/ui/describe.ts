import { resGroupNames, statLabel } from '../data/labels';
import { convertInput, effectValue, mainOutput, wearActive } from '../engine/formulas';
import type { Game } from '../engine/game';
import { D, fmt, type Decimal } from '../engine/num';
import type { Cond, Effect, Id, WearOption } from '../engine/types';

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
      // Querverbindung: verstärkt genau einen anderen Knoten – kurz „Jäger gestärkt +3 %“ (Spieltest 0.8.0, Bild 10).
      // Ein noch unbekannter Zielknoten wird nicht verraten: dann steht dort nichts.
      if (e.key.startsWith('node%:')) {
        const target = e.key.slice(6);
        if (!g.isVisible(target)) return '';
        return `${g.nodeById.get(target)?.name ?? target} gestärkt ${fmtStat(v.toNumber(), 'pct')}`;
      }
      const l = statLabel(e.key, (id) => resName(g, id), (id) => g.content.storageGroups.find((x) => x.id === id)?.name ?? id);
      return `${l.name} ${fmtStat(v.toNumber(), l.fmt)}`;
    }
  }
}

/**
 * Verschleiß-Text („1 Steinaxt je 400 Stämme“) oder null, wenn auf dieser Stufe/diesem Level kein Verschleiß wirkt.
 * `tool`: das Werkzeug, das gerade genutzt wird (sonst das Grundwerkzeug).
 */
export function wearText(g: Game, e: Effect, tier: number, level = Infinity, tool?: WearOption): string | null {
  if (!wearActive(e, tier, level) || (e.type !== 'produce' && e.type !== 'convert') || !e.wear) return null;
  const out = mainOutput(e);
  if (!out) return null;
  const t = tool ?? { res: e.wear.res, per: e.wear.per };
  const bonus = t.bonus ? ` (+${Math.round(t.bonus * 100)} % Leistung)` : '';
  return `1 ${resName(g, t.res)} je ${fmt(D(t.per * g.balance.wearPerMult))} ${resName(g, out.res)}${bonus} – fehlt es, nur ${Math.round(g.balance.wearMissing * 100)} % Leistung`;
}

/** Ab wann ein Verschleiß greift („ab Stufe I Level 4“, „ab Stufe II“). */
export function wearFromText(w: { fromTier?: number; fromLevel?: number }): string {
  const t = ['I', 'II', 'III', 'IV'][(w.fromTier ?? 2) - 1];
  return w.fromLevel && w.fromLevel > 1 ? `ab Stufe ${t} Level ${w.fromLevel}` : `ab Stufe ${t}`;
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
export type JumpTarget = { kind: 'node' | 'cat' | 'realm' | 'research' | 'res'; id: Id } | { kind: 'village' } | { kind: 'residents' } | null;

const statNames: Record<string, string> = {
  kills: 'Gegner besiegt',
  'flag:full:food': 'Nahrungslager einmal voll',
  'waves.won': 'Wellen abgewehrt',
  buys: 'Käufe',
  // Runde 3, Phase 10: Meilenstein 6 → 7
  'research.books': 'Forschungs-Level mit Büchern',
};

/** Lesbarer Text und Sprungziel für eine einfache Bedingung. */
export function condText(g: Game, c: Cond): { text: string; target: JumpTarget } {
  if (c === true) return { text: '–', target: null };
  if ('stat' in c) {
    const m = /^(made|spent|worn):(.+)$/.exec(c.stat);
    if (m) {
      const verb = m[1] === 'made' ? (m[2] === 'trees' ? 'gepflanzt' : m[2] === 'preserved' ? 'konserviert' : 'hergestellt') : m[1] === 'worn' ? 'verschlissen' : 'ausgegeben';
      const isGroup = !g.resById.has(m[2]);
      const name = isGroup ? resGroupNames[m[2]] ?? m[2] : resName(g, m[2]);
      // Runde 3, Phase 5: Gruppen springen zum ersten Gut der Gruppe (haltbare Nahrung → Pökelfleisch)
      const first = isGroup ? g.content.resources.find((r) => r.group === m[2]) : undefined;
      return { text: `${fmt(D(c.gte))} ${name} ${verb}`, target: isGroup ? (first && m[2] !== 'tools' ? { kind: 'res', id: first.id } : null) : { kind: 'res', id: m[2] } };
    }
    const k = /^kills:(.+)$/.exec(c.stat);
    if (k) {
      // Runde 3, Phase 7: Name der Gegnerart in der aktuellen Epoche statt der Kennung
      const e = g.content.combat.enemies.find((x) => x.id === k[1]);
      const name = e ? e.names[Math.min(g.state.age, e.names.length) - 1] : k[1];
      return { text: `${fmt(D(c.gte))} Gegner (${name}) besiegt`, target: null };
    }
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
  if ('residents' in c) return { text: `${c.residents} Bewohner`, target: { kind: 'residents' } };
  if ('wave' in c) return { text: `Welle ${c.wave} abgewehrt`, target: { kind: 'cat', id: 'def_kern' } };
  if ('jobLevel' in c) {
    const p = g.content.professions.find((x) => x.id === c.jobLevel);
    const job = c.jobLevel === '*' ? 'irgendeinem Beruf' : p?.name ?? c.jobLevel;
    const main = c.gte >= g.balance.residents.mainLevel ? ' (Hauptberuf)' : '';
    return { text: `Bewohner als ${job} auf Level ${c.gte}${main}`, target: c.jobLevel === '*' ? { kind: 'residents' } : { kind: 'cat', id: 'gj_' + c.jobLevel } };
  }
  if ('mainJobs' in c) return { text: `${c.mainJobs} Bewohner mit Hauptberuf (Level ${g.balance.residents.mainLevel})`, target: { kind: 'residents' } };
  if ('promotions' in c) return { text: `${c.promotions} Beförderungen`, target: { kind: 'cat', id: 'g_tree' } };
  if ('researchLevels' in c) return { text: `${c.researchLevels} Forschungs-Level`, target: { kind: 'realm', id: 'knowledge' } };
  if ('energized' in c) {
    const k = c.kind ? g.energyDef(c.kind) : undefined;
    const cat = g.content.categories.find((x) => x.energy && (!c.kind || x.energy === c.kind));
    return { text: `${c.energized} Gebäude mit Energie${k ? ` (${k.units})` : ''}`, target: cat ? { kind: 'cat', id: cat.id } : null };
  }
  // Runde 3, Phase 6: Soldaten (einer Einheit) und Träger
  if ('soldiers' in c) {
    const u = c.unit ? g.content.combat.units.find((x) => x.id === c.unit) : undefined;
    const node = u?.node ? g.nodeById.get(u.node) : undefined;
    // Runde 3, Phase 10: Soldaten einer Klasse (z. B. 10 Reiter)
    const clsName = c.cls ? g.content.combat.classes?.[c.cls] ?? c.cls : undefined;
    const clsCat = c.cls === 'cavalry' ? 'm_cavalry' : undefined;
    if (!u && clsName) return { text: `${c.soldiers} ${clsName} in der Armee`, target: clsCat ? { kind: 'cat', id: clsCat } : { kind: 'realm', id: 'military' } };
    return { text: `${c.soldiers} ${u ? u.name : 'Soldaten in der Armee'}`, target: node ? { kind: 'cat', id: node.category } : { kind: 'realm', id: 'military' } };
  }
  // Runde 3, Phase 10: Teamjobs (Paare aus Hauptkraft und Gehilfe)
  if ('teams' in c) {
    const n = g.content.nodes.find((x) => x.team && g.isVisible(x.id)) ?? g.content.nodes.find((x) => x.team);
    return { text: `${c.teams} Teamjobs voll besetzt (je zwei Bewohner)`, target: n ? { kind: 'node', id: n.id } : { kind: 'residents' } };
  }
  if ('carriers' in c) {
    const n = g.content.nodes.find((x) => x.carriers);
    return { text: `${c.carriers} Träger im Einsatz`, target: n ? { kind: 'cat', id: n.category } : null };
  }

  return { text: '…', target: null };
}
