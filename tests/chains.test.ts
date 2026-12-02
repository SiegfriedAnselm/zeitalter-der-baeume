import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { runBot } from '../src/engine/bot';
import { D } from '../src/engine/num';
import { tierAgeRequirement } from '../src/engine/formulas';

describe('Rohstoff-Ketten Zeitalter 1–3', () => {
  it('Stufen-Sperre richtet sich nach dem Einführungs-Zeitalter', () => {
    const b = content.balance;
    expect(tierAgeRequirement(2, b, 1)).toBe(2);
    expect(tierAgeRequirement(2, b, 3)).toBe(4);
    expect(tierAgeRequirement(20, b, 1)).toBe(9);
    const g = new Game(content);
    g.state.age = 3;
    g.state.nodes.ironmine = { tier: 1, level: 5 };
    g.recompute();
    expect(g.buyInfo('ironmine').block).toEqual({ kind: 'age', age: 4 });
  });

  it('Kategorien erscheinen erst im passenden Zeitalter-Ring', () => {
    const g = new Game(content);
    g.state.stats['made:planks'] = D(100);
    g.state.stats['made:food'] = D(100);
    g.checkDiscoveries(true);
    expect(g.isVisible('food')).toBe(true);
    expect(g.isVisible('stone')).toBe(true);
    expect(g.isVisible('bronze')).toBe(false);
    expect(g.isTeased('bronze')).toBe(true); // nächster Ring angedeutet
    expect(g.isTeased('iron')).toBe(false); // übernächster nicht
    g.state.age = 2;
    g.checkDiscoveries(true);
    expect(g.isVisible('bronze')).toBe(true);
    expect(g.isVisible('lore')).toBe(true);
  });

  it('Bronze: 3 Kupfer + 1 Zinn → 2 Bronze', () => {
    const g = new Game(content);
    g.state.nodes.smelter = { tier: 1, level: 1 };
    g.state.res.copper = D(30);
    g.state.res.tin = D(30);
    g.recompute();
    g.simulate(60);
    expect(g.res('bronze').toNumber()).toBeCloseTo(6, 1);
    expect(g.res('copper').toNumber()).toBeCloseTo(21, 1);
  });

  it('Rennofen wartet auf Kohle, wenn keine Köhlerei läuft', () => {
    const g = new Game(content);
    g.state.age = 3;
    g.state.nodes.ironmine = { tier: 1, level: 1 };
    g.state.nodes.bloomery = { tier: 1, level: 1 };
    g.recompute();
    g.simulate(60);
    expect(g.machines.bloomery.limit).toBe('input');
    expect(g.machines.bloomery.limitRes).toBe('coal');
  });

  it('Zeitalter-Aufstieg mit Doktrin wirkt', () => {
    const g = new Game(content);
    const a = content.ages[1];
    for (const [r, v] of Object.entries(a.cost)) g.state.res[r] = D(v);
    g.state.nodes.forester = { tier: 1, level: 5 };
    g.state.nodes.lumberjack = { tier: 1, level: 5 };
    g.state.nodes.sawmill = { tier: 1, level: 5 };
    g.state.nodes.gatherer = { tier: 1, level: 3 };
    g.recompute();
    expect(g.ageInfo().ok).toBe(true);
    expect(g.ageUp('craft')).toBe(true);
    expect(g.state.age).toBe(2);
    expect(g.state.doctrines[2]).toBe('craft');
    expect(g.stats['prod%:*']).toBeCloseTo(0.15);
  });

  it('Bot erreicht Zeitalter 2 nach 20–30 min und Zeitalter 3 deutlich später', () => {
    const r = runBot(content, { seconds: 3 * 3600, step: 2 });
    const a2 = r.ages.find((a) => a.age === 2)!;
    const a3 = r.ages.find((a) => a.age === 3)!;
    expect(a2.t).toBeGreaterThan(18 * 60);
    expect(a2.t).toBeLessThan(32 * 60);
    expect(a3).toBeDefined();
    expect(a3.t).toBeGreaterThan(a2.t * 3);
  }, 30000);
});
