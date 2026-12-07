import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { validateContent } from '../src/engine/validate';
import { Game } from '../src/engine/game';

describe('Spieldaten', () => {
  it('sind gültig (IDs eindeutig, Verweise vorhanden)', () => {
    expect(validateContent(content)).toEqual([]);
  });

  // Runde 3, Phase 2: Start mit Wald, Holzfäller, Sammler (gratis) und Jäger statt nur dem Förster
  it('Neues Spiel: nur Dorf, Rohstoffe und Held sichtbar, Wald, Holzfäller, Sammler, danach Jäger', () => {
    const g = new Game(content);
    const visibleRealms = content.realms.filter((r) => g.isVisible(r.id)).map((r) => r.id);
    expect(visibleRealms.sort()).toEqual(['hero', 'resources']);
    const visibleNodes = content.nodes.filter((n) => g.isVisible(n.id)).map((n) => n.id);
    expect(visibleNodes).toEqual(['forest', 'lumberjack', 'gatherer']);
    // Der Wald steht schon, der Holzfäller ist gratis, der Sammler kostet 10 Holz – danach zeigt sich der Jäger
    expect(g.node('forest').level).toBe(1);
    expect(g.buyInfo('lumberjack').ok).toBe(true);
    expect(g.buyInfo('gatherer').ok).toBe(false);
    g.buy('lumberjack');
    g.simulate(60);
    expect(g.buy('gatherer')).toBe(true);
    // Runde 3, Phase 3.6: Der Sammler hat Bauzeit – der Jäger zeigt sich, sobald er fertig ist
    expect(g.isVisible('hunter')).toBe(false);
    g.simulate(g.buildLeft('gatherer') + 1);
    expect(g.isVisible('hunter')).toBe(true);
  });
});

describe('Navigation: Andeutungen', () => {
  it('Nächstes Reich nach den sichtbaren ist als ??? angedeutet', () => {
    const g = new Game(content);
    const teased = content.realms.filter((r) => g.isTeased(r.id)).map((r) => r.id);
    expect(teased).toEqual(['economy']);
  });
});

describe('Kosten passen in die Lager', () => {
  it('Stufe I jedes Knotens ist auf Level 1 mit Grundlager + ausgebautem Lager bezahlbar', async () => {
    const { content } = await import('../src/data');
    const { Game } = await import('../src/engine/game');
    // Alle Lagerknoten auf Stufe I Level 5: so viel Platz hat man spätestens, wenn ein Zeitalter läuft.
    const g = new Game(content);
    for (const n of content.nodes) if (n.effects.some((e) => e.type === 'storage')) g.state.nodes[n.id] = { tier: 1, level: 5 };
    g.recompute();
    const bad: string[] = [];
    for (const n of content.nodes) {
      const cost = n.cost.tiers[0];
      for (const [r, v] of Object.entries(cost)) {
        const cap = g.cap(r);
        if (cap && cap.lt(v * 1.6 ** 2)) bad.push(`${n.id}: ${v} ${r} (L3) > Lager ${cap}`);
      }
    }
    for (const a of content.ages) for (const [r, v] of Object.entries(a.cost)) {
      const cap = g.cap(r);
      if (cap && cap.lt(v)) bad.push(`Zeitalter ${a.n}: ${v} ${r} > Lager ${cap}`);
    }
    expect(bad).toEqual([]);
  });
});

describe('Ziele', () => {
  it('verweisen nur auf vorhandene Knoten, Kategorien und Forschungen', async () => {
    const { content } = await import('../src/data');
    const { goals } = await import('../src/data/goals');
    const nodes = new Set(content.nodes.map((n) => n.id));
    const cats = new Set(content.categories.map((c) => c.id));
    const research = new Set(content.research.map((r) => r.id));
    const choices = new Set(content.choices.map((c) => c.id));
    for (const goal of goals) {
      const d = goal.done as any;
      if (d.node) expect(nodes.has(d.node), d.node).toBe(true);
      if (d.flag?.startsWith('research:')) expect(research.has(d.flag.slice(9)), d.flag).toBe(true);
      if (d.flag?.startsWith('choice:')) expect(choices.has(d.flag.slice(7)), d.flag).toBe(true);
      if (goal.cat) expect(cats.has(goal.cat), goal.cat).toBe(true);
    }
  });
});
