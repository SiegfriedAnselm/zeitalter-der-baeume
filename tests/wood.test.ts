import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { runBot } from '../src/engine/bot';
import { D } from '../src/engine/num';

describe('Holz-Kette und langsamer Start', () => {
  it('Start: nur Förster, kostenlos, 10 Bäume/min', () => {
    const g = new Game(content);
    expect(g.buyInfo('forester').cost).toEqual({});
    expect(g.buy('forester')).toBe(true);
    g.simulate(60);
    expect(g.res('trees').toNumber()).toBeCloseTo(10, 1);
  });

  it('Holzfäller erscheint nach 20 gepflanzten Bäumen, Sägewerk nach den ersten Stämmen', () => {
    const g = new Game(content);
    g.buy('forester');
    g.simulate(115);
    expect(g.isVisible('lumberjack')).toBe(false);
    expect(g.isTeased('lumberjack')).toBe(true);
    g.simulate(10);
    expect(g.isVisible('lumberjack')).toBe(true);
    expect(g.buy('lumberjack')).toBe(true);
    g.simulate(30);
    expect(g.res('logs').toNumber()).toBeGreaterThan(5);
    expect(g.isVisible('sawmill')).toBe(true);
    expect(g.isVisible('woodstore')).toBe(false);
    expect(g.isTeased('woodstore')).toBe(true);
  });

  it('Holzfäller macht aus einem Baum zwei Stämme', () => {
    const g = new Game(content);
    g.state.nodes.lumberjack = { tier: 1, level: 1 };
    g.state.res.trees = D(30);
    g.recompute();
    g.simulate(60);
    expect(g.res('trees').toNumber()).toBeCloseTo(24, 1);
    expect(g.res('logs').toNumber()).toBeCloseTo(12, 1);
  });

  it('Engpass: Sägewerk wartet auf Stämme, Wald läuft voll ohne Holzfäller', () => {
    const g = new Game(content);
    g.state.nodes.forester = { tier: 1, level: 1 };
    g.state.nodes.lumberjack = { tier: 1, level: 1 };
    g.state.nodes.sawmill = { tier: 1, level: 3 }; // braucht 15 Stämme/min, bekommt 12
    g.recompute();
    g.simulate(120);
    expect(g.machines.sawmill.limit).toBe('input');
    expect(g.machines.sawmill.limitRes).toBe('logs');
    g.togglePause('lumberjack');
    g.simulate(600);
    expect(g.machines.forester.limit).toBe('output');
    expect(g.res('trees').eq(g.cap('trees')!)).toBe(true);
  });

  it('Holzlager erhöht die Kapazität aller Holzprodukte', () => {
    const g = new Game(content);
    const before = g.cap('logs')!.toNumber();
    g.state.nodes.woodstore = { tier: 1, level: 2 };
    g.recompute();
    expect(g.cap('logs')!.toNumber()).toBe(before + 100);
    expect(g.cap('planks')!.toNumber()).toBe(before + 100);
    expect(g.cap('trees')!.toNumber()).toBe(40);
  });

  it('Verbraucher eines fehlenden Rohstoffs werden erkannt (Rätselhilfe)', () => {
    const g = new Game(content);
    g.state.nodes.sawmill = { tier: 1, level: 1 };
    g.recompute();
    expect(g.consumersOf('logs').map((n) => n.id)).toEqual(['sawmill']);
    g.togglePause('sawmill');
    expect(g.consumersOf('logs')).toEqual([]);
  });

  it('Alle Holz-Kosten passen in die Lager, wenn das Holzlager mitwächst', () => {
    // Level L jedes Holzknotens (Stufe I) muss bezahlbar sein, wenn das Holzlager auf L−1 steht.
    const g = new Game(content);
    for (const id of ['forester', 'lumberjack', 'sawmill', 'platemill', 'woodstore']) {
      for (let L = 2; L <= 5; L++) {
        g.state.nodes = { woodstore: { tier: 1, level: Math.max(0, L - 1) }, forester: { tier: 1, level: Math.max(1, L - 1) } };
        g.recompute();
        g.state.nodes[id] = { tier: 1, level: L - 1 };
        g.recompute();
        const info = g.buyInfo(id);
        for (const [r, v] of Object.entries(info.cost)) {
          expect(v.lte(g.cap(r)!), `${id} L${L}: ${v} ${r} > Lager ${g.cap(r)}`).toBe(true);
        }
      }
    }
  });

  it('Bot: Holzfäller nach ~2 min, Sägewerk < 5 min, Plattenwerk vor Zeitalter 2', () => {
    const r = runBot(content, { seconds: 30 * 60 });
    const when = (text: string) => r.milestones.find((m) => m.text === text)?.t ?? Infinity;
    expect(when('entdeckt: Holzfäller')).toBeGreaterThan(90);
    expect(when('entdeckt: Holzfäller')).toBeLessThan(150);
    expect(when('gekauft: Sägewerk I')).toBeLessThan(5 * 60);
    expect(when('gekauft: Plattenwerk I')).toBeLessThan(r.ages[0]?.t ?? Infinity);
  });
});
