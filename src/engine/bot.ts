import { Game } from './game';
import { fmt } from './num';
import type { Content } from './types';

export interface BotReport {
  milestones: Array<{ t: number; text: string }>;
  ages: Array<{ t: number; age: number; name: string }>;
  stalls: Array<{ from: number; length: number; next: string }>;
  final: { age: number; levels: number; buys: number; resources: Array<[string, string]> };
}

export interface BotOptions {
  seconds: number;
  step?: number;
  /** Wie oft der Bot nachdenkt (Sekunden Spielzeit). */
  thinkEvery?: number;
  /** Optional eigener Zug pro Denkschritt (z. B. Entscheidungen treffen, Wellen starten). */
  extra?: (g: Game) => void;
}

/** Bewertung: wie „teuer“ ist ein Kauf gemessen am aktuellen Bestand? Kleiner = eher kaufen. */
function priceScore(g: Game, cost: Record<string, { toNumber(): number }>): number {
  let worst = 0;
  for (const [r, v] of Object.entries(cost)) {
    const have = Math.max(1, g.res(r).toNumber());
    worst = Math.max(worst, v.toNumber() / have);
  }
  return worst;
}

/** Gieriger Bot: kauft alles Bezahlbare (billigstes zuerst), steigt auf, sobald möglich. */
export function runBot(content: Content, opt: BotOptions): BotReport {
  const g = new Game(content);
  const step = opt.step ?? 1;
  const think = opt.thinkEvery ?? 5;
  const report: BotReport = { milestones: [], ages: [], stalls: [], final: { age: 1, levels: 0, buys: 0, resources: [] } };
  let lastBuy = 0;
  let buys = 0;
  let sinceThink = think;
  const stalls: BotReport['stalls'] = [];

  for (let t = 0; t < opt.seconds; t += step) {
    g.tick(step);
    sinceThink += step;
    if (sinceThink < think) {
      drain();
      continue;
    }
    sinceThink = 0;
    opt.extra?.(g);
    // Zeitalter zuerst
    const ai = g.ageInfo();
    if (ai.ok && ai.def) {
      g.ageUp(ai.def.doctrines[0]?.id ?? '');
      report.ages.push({ t: g.state.time, age: ai.def.n, name: ai.def.name });
    }
    // Kluger Spieler: Verarbeiter pausieren, die Rohstoffe für das nächste Ziel auffressen
    managePauses(g, content);
    // Dann gierig kaufen
    for (let guard = 0; guard < 50; guard++) {
      const options = content.nodes
        .filter((n) => g.isVisible(n.id))
        .map((n) => ({ n, info: g.buyInfo(n.id) }))
        .filter((x) => x.info.ok)
        .sort((a, b) => priceScore(g, a.info.cost) - priceScore(g, b.info.cost));
      if (!options.length) break;
      const pick = options[0];
      // Nicht das Zeitalter-Ziel verhungern lassen: Nur kaufen, wenn es den Aufstieg nicht verhindert.
      g.buy(pick.n.id);
      buys++;
      const gap = g.state.time - lastBuy;
      const st = g.node(pick.n.id);
      if (gap > 60) stalls.push({ from: lastBuy, length: gap, next: `${g.nodeName(pick.n.id)} L${st.level}` });
      lastBuy = g.state.time;
    }
    drain();
  }

  function drain() {
    for (const e of g.drainEvents()) {
      if (e.type === 'discover' && e.kind !== 'resource') report.milestones.push({ t: g.state.time, text: `entdeckt: ${e.name}` });
      if (e.type === 'level' && e.level === 1) report.milestones.push({ t: g.state.time, text: `gekauft: ${g.nodeName(e.id, e.tier)}` });
      if (e.type === 'message') report.milestones.push({ t: g.state.time, text: e.text });
    }
  }

  report.stalls = stalls.sort((a, b) => b.length - a.length).slice(0, 8).sort((a, b) => a.from - b.from);
  report.final = {
    age: g.state.age,
    levels: g.totalLevels,
    buys,
    resources: content.resources.filter((r) => g.res(r.id).gt(0)).map((r) => [r.name, fmt(g.res(r.id))]),
  };
  return report;
}

/** Pausiert Verarbeiter, die einen Rohstoff verbrauchen, der für den nächsten günstigsten Kauf fehlt. */
function managePauses(g: Game, content: Content) {
  const wanted = content.nodes
    .filter((n) => g.isVisible(n.id))
    .map((n) => ({ n, info: g.buyInfo(n.id) }))
    .filter((x) => !x.info.ok && x.info.action === 'hire' && x.info.block?.kind === 'res')
    .sort((a, b) => priceScore(g, a.info.cost) - priceScore(g, b.info.cost))[0];
  const missing = new Set(wanted?.info.block?.kind === 'res' ? wanted.info.block.missing : []);
  for (const n of content.nodes) {
    const st = g.state.nodes[n.id];
    if (!st || st.level <= 0) continue;
    const conv = n.effects.find((e) => e.type === 'convert');
    if (!conv || conv.type !== 'convert') continue;
    const eatsMissing = Object.keys(conv.input).some((r) => missing.has(r));
    const makesMissing = Object.keys(conv.output).some((r) => missing.has(r));
    const shouldPause = eatsMissing && !makesMissing;
    if (!!st.paused !== shouldPause) g.togglePause(n.id);
  }
}
