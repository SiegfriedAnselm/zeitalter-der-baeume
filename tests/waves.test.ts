import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { defenders, planWave } from '../src/engine/combat';
import { deserialize, serialize } from '../src/engine/state';
import { D } from '../src/engine/num';

function ready(): Game {
  const g = new Game(content);
  g.state.stats['made:planks'] = D(20);
  g.simulate(1);
  return g;
}

describe('Verteidigung und Wellen', () => {
  it('Erste Welle wird angekündigt und kommt von selbst', () => {
    const g = new Game(content);
    g.simulate(5);
    expect(g.state.flags.waveSeen).toBeUndefined();
    const g2 = ready();
    expect(g2.state.flags.waveSeen).toBe('1');
    expect(g2.isVisible('defense')).toBe(true);
    expect(g2.state.waves.comesAt).not.toBeNull();
    g2.simulate(content.combat.waves.firstWave.delay + 1);
    expect(g2.state.waves.battle ?? g2.state.waves.last).toBeTruthy();
  });

  it('Welle 1 ist mit dem Helden allein zu schaffen und bringt Ruhm und Beute', () => {
    const g = ready();
    g.state.res.food = D(10);
    g.startWave();
    g.simulate(120);
    expect(g.state.waves.battle).toBeNull();
    expect(g.state.waves.last?.won).toBe(true);
    expect(g.res('fame').toNumber()).toBeGreaterThan(0);
    expect(g.res('food').toNumber()).toBeGreaterThan(10);
    expect(g.state.waves.next).toBe(2);
  });

  it('Niederlage: Teil der Vorräte geht verloren, Welle bleibt gleich', () => {
    const g = ready();
    g.state.waves.next = 30;
    g.state.res.logs = D(50);
    g.startWave();
    g.simulate(300);
    expect(g.state.waves.last?.won).toBe(false);
    expect(g.res('logs').toNumber()).toBeLessThan(50);
    expect(g.state.waves.next).toBe(30);
  });

  it('Stärke wächst um ×1,15 je Welle, Boss alle 10 Wellen', () => {
    const g = ready();
    const w1 = planWave(g, 1)[0];
    const w2 = planWave(g, 2)[0];
    expect(w2.max / w1.max).toBeCloseTo(1.15);
    expect(planWave(g, 10).some((e) => e.boss)).toBe(true);
    expect(planWave(g, 9).some((e) => e.boss)).toBe(false);
  });

  it('Fliegende Gegner ab Bronzezeit; Nahkampf-Held trifft sie nicht, Holzturm schon', () => {
    const g = ready();
    expect(planWave(g, 8).some((e) => e.flying)).toBe(false);
    g.state.age = 2;
    expect(planWave(g, 8).some((e) => e.flying)).toBe(true);
    g.choose('heroClass', 'melee');
    g.state.nodes.tw_wood = { tier: 1, level: 1 };
    g.recompute();
    const d = defenders(g);
    expect(d.find((x) => x.id === 'hero')!.antiAir).toBe(false);
    expect(d.find((x) => x.id === 'wood')!.antiAir).toBe(true);
  });

  it('Turm-Spezialisierung erscheint ab Level 2 und wirkt', () => {
    const g = ready();
    g.state.nodes.tw_wood = { tier: 1, level: 1 };
    g.recompute();
    expect(g.isVisible('spec_wood')).toBe(false);
    g.state.nodes.tw_wood = { tier: 1, level: 2 };
    g.recompute();
    g.checkDiscoveries(true);
    const before = defenders(g).find((x) => x.id === 'wood')!.dps;
    expect(g.choose('spec_wood', 'damage')).toBe(true);
    expect(defenders(g).find((x) => x.id === 'wood')!.dps).toBeCloseTo(before * 1.6);
  });

  it('Wachglocke schaltet Auto-Wellen frei', () => {
    const g = ready();
    expect(g.canAutoWave()).toBe(false);
    g.state.nodes.d_bell = { tier: 1, level: 1 };
    g.recompute();
    g.setAutoWaves(true);
    g.state.waves.comesAt = null;
    g.state.waves.restUntil = 0;
    g.simulate(1);
    expect(g.state.waves.battle).not.toBeNull();
  });

  it('Prognose verändert den Spielstand nicht', () => {
    const g = ready();
    const before = serialize(g.state);
    const p = g.predictWave();
    expect(p.won).toBe(true);
    expect(serialize(g.state)).toBe(before);
  });

  it('Laufender Kampf übersteht Speichern und Laden', () => {
    const g = ready();
    g.startWave();
    g.simulate(5);
    const g2 = new Game(content, deserialize(serialize(g.state), content));
    expect(g2.state.waves.battle?.wave).toBe(1);
    g2.simulate(120);
    expect(g2.state.waves.last?.won).toBe(true);
  });
});
