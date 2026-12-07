// Lesbare Texte für Bedingungen in der Sim-Ausgabe (ohne Browser).
import { content } from '../src/data';
import type { BotReport } from '../src/engine/bot';
import { fmtTime } from '../src/engine/num';
import type { Cond } from '../src/engine/types';

const nodeName = (id: string) => content.nodes.find((n) => n.id === id)?.name ?? id;

export function condLabel(c: Cond): string {
  if (c === true) return '–';
  if ('flag' in c && c.flag.startsWith('research:')) return `Forschung ${content.research.find((r) => r.id === c.flag.slice(9))?.name ?? c.flag}`;
  if ('node' in c) return `${nodeName(c.node)}${(c.tier ?? 1) > 1 ? ` Stufe ${c.tier}` : ''} L${c.level ?? 1}`;
  if ('jobLevel' in c) return `Bewohner als ${content.professions.find((p) => p.id === c.jobLevel)?.name ?? 'irgendwas'}: Level ${c.gte}`;
  if ('mainJobs' in c) return `${c.mainJobs} Bewohner mit Hauptberuf`;
  if ('promotions' in c) return `${c.promotions} Beförderungen`;
  if ('residents' in c) return `${c.residents} Bewohner`;
  if ('wave' in c) return `Welle ${c.wave}`;
  if ('res' in c) return `${c.gte} ${content.resources.find((r) => r.id === c.res)?.name ?? c.res} im Lager`;
  return JSON.stringify(c);
}

/** Phase 4c: erste Werkzeuge, Verschleiß je Werkzeug und welche Werkzeuge die Glieder am Ende nutzen. */
export function toolPhaseReport(r: BotReport): string[] {
  const g = r.game!;
  const tools = content.resources.filter((x) => x.group === 'tools');
  const out: string[] = [];
  const first = tools.filter((x) => r.firstMade[x.id] !== undefined).map((x) => `${x.name} ${fmtTime(r.firstMade[x.id])}`);
  out.push(`erste Werkzeuge: ${first.join(', ') || 'keine'}`);
  const worn = tools.map((x) => [x.name, g.stat('worn:' + x.id).toNumber()] as const).filter(([, v]) => v > 0);
  out.push(`verschlissen: ${worn.map(([n, v]) => `${n} ${Math.round(v)}`).join(', ') || 'nichts'}`);
  const use: Record<string, number> = {};
  let better = 0;
  let total = 0;
  for (const n of content.nodes) {
    const tool = g.activeTool(n.id);
    if (!tool) continue;
    total++;
    if (tool.bonus) better++;
    const name = content.resources.find((x) => x.id === tool.res)?.name ?? tool.res;
    use[name] = (use[name] ?? 0) + 1;
  }
  out.push(`Glieder mit Verschleiß am Ende: ${total}, davon mit besserem Werkzeug: ${better} (${Object.entries(use).map(([k, v]) => `${k} ${v}`).join(', ')})`);
  const stumpf = content.nodes.filter((n) => g.machines[n.id]?.worn).map((n) => n.name);
  out.push(`stumpf am Ende: ${stumpf.join(', ') || 'keins'}`);
  return out;
}
