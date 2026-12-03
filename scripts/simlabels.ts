// Lesbare Texte für Bedingungen in der Sim-Ausgabe (ohne Browser).
import { content } from '../src/data';
import type { Cond } from '../src/engine/types';

const nodeName = (id: string) => content.nodes.find((n) => n.id === id)?.name ?? id;

export function condLabel(c: Cond): string {
  if (c === true) return '–';
  if ('flag' in c && c.flag.startsWith('research:')) return `Forschung ${content.research.find((r) => r.id === c.flag.slice(9))?.name ?? c.flag}`;
  if ('node' in c) return `${nodeName(c.node)}${(c.tier ?? 1) > 1 ? ` Stufe ${c.tier}` : ''} L${c.level ?? 1}`;
  if ('skill' in c) return `Bewohner als ${content.professions.find((p) => p.id === c.skill)?.name ?? 'irgendwas'}: Fähigkeit ≥ ${Math.round(c.gte * 100)} %`;
  if ('residents' in c) return `${c.residents} Bewohner`;
  if ('wave' in c) return `Welle ${c.wave}`;
  if ('res' in c) return `${c.gte} ${c.res} im Lager`;
  return JSON.stringify(c);
}
