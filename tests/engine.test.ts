import { describe, expect, it } from 'vitest';
import { Game } from '../src/engine/game';
import { levelCost, scale } from '../src/engine/formulas';
import { D, fmt, fmtTime, roman } from '../src/engine/num';
import { applyOffline, loadGame, saveGame, SAVE_KEY } from '../src/engine/save';
import { deserialize, serialize } from '../src/engine/state';
import { balance } from '../src/data/balance';
import { fixture } from './fixture';

function memStore() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    m,
  };
}

describe('Formeln', () => {
  it('Effekt skaliert mit Level und Stufe (Förster 10/12,5/15/17,5/20, Stufe II 25)', () => {
    const vals = [1, 2, 3, 4, 5].map((l) => scale(10, {}, 1, l, balance).toNumber());
    expect(vals).toEqual([10, 12.5, 15, 17.5, 20]);
    expect(scale(10, {}, 2, 1, balance).toNumber()).toBe(25);
    expect(scale(10, {}, 1, 0, balance).toNumber()).toBe(0);
  });

  it('Kosten = Basis × 1,6^(L−1) × 6^(T−1)', () => {
    const def = fixture().nodes[0];
    expect(levelCost(def, 1, 1, balance)).toEqual({}); // erstes Level gratis
    expect(levelCost(def, 1, 2, balance).a.toNumber()).toBe(16);
    expect(levelCost(def, 1, 3, balance).a.toNumber()).toBe(26); // 25,6 aufgerundet
    // Stufe II nutzt den zweiten Kostensatz
    expect(levelCost(def, 2, 1, balance).b.toNumber()).toBe(60);
  });

  it('Zahlenformat', () => {
    expect(fmt(0)).toBe('0');
    expect(fmt(12.5)).toBe('12,5');
    expect(fmt(1234)).toBe('1,23 k');
    expect(fmt(4.5e6)).toBe('4,5 Mio');
    expect(fmt(D('1e40'))).toBe('1e40');
    expect(roman(4)).toBe('IV');
    expect(roman(14)).toBe('XIV');
    expect(fmtTime(65)).toBe('1 min 5 s');
  });
});

describe('Engine', () => {
  it('Erzeuger produziert pro Minute und wird vom Lager gedeckelt', () => {
    const g = new Game(fixture());
    expect(g.buy('prod')).toBe(true);
    g.simulate(60);
    expect(g.res('a').toNumber()).toBeCloseTo(10, 5);
    g.simulate(600);
    expect(g.res('a').toNumber()).toBe(50);
    expect(g.machines.prod.limit).toBe('output');
  });

  it('Sichtbarkeit und „???“-Nachbarn', () => {
    const g = new Game(fixture());
    expect(g.isVisible('prod')).toBe(true);
    expect(g.isVisible('conv')).toBe(false);
    expect(g.isTeased('conv')).toBe(true);
    expect(g.isTeased('store')).toBe(false);
    expect(g.isVisible('c2')).toBe(false); // Ring 2
    g.buy('prod');
    g.simulate(120);
    expect(g.isVisible('conv')).toBe(true);
    expect(g.drainEvents().some((e) => e.type === 'discover' && e.id === 'conv')).toBe(true);
  });

  it('Wandler wartet auf Eingangsrohstoff (Engpass)', () => {
    const g = new Game(fixture());
    g.buy('prod');
    g.simulate(180); // 30 a
    expect(g.buy('conv')).toBe(true);
    g.simulate(120);
    // Erzeuger 10/min, Wandler könnte 30/min → läuft mit Erzeuger-Tempo
    expect(g.machines.conv.limit).toBe('input');
    expect(g.machines.conv.limitRes).toBe('a');
    expect(g.machines.conv.actual * 60).toBeCloseTo(10, 0);
    expect(g.net.b * 60).toBeCloseTo(20, 0);
  });

  it('Pausierter Wandler verbraucht nichts', () => {
    const g = new Game(fixture());
    g.buy('prod');
    g.simulate(180);
    g.buy('conv');
    g.togglePause('conv');
    const before = g.res('b').toNumber();
    g.simulate(60);
    expect(g.res('b').toNumber()).toBe(before);
    expect(g.machines.conv.limit).toBe('paused');
  });

  it('Lager erhöht Kapazität der Gruppe', () => {
    const g = new Game(fixture());
    expect(g.cap('a')!.toNumber()).toBe(50);
    g.state.nodes.store = { tier: 1, level: 1 };
    g.recompute();
    expect(g.cap('a')!.toNumber()).toBe(150);
    expect(g.cap('b')!.toNumber()).toBe(200);
    expect(g.cap('c')).toBeNull();
  });

  it('Stat-Effekte wirken als Multiplikator', () => {
    const g = new Game(fixture());
    g.buy('prod');
    g.state.nodes.boost = { tier: 1, level: 1 };
    g.recompute();
    expect(g.machines.prod.max.mul(60).toNumber()).toBeCloseTo(15);
  });

  it('Level 5 → nächste Stufe braucht Zeitalter', () => {
    const g = new Game(fixture());
    g.state.nodes.prod = { tier: 1, level: 5 };
    g.state.res.b = D(1000);
    g.recompute();
    const info = g.buyInfo('prod');
    expect(info.action).toBe('tier');
    expect(info.block).toEqual({ kind: 'age', age: 2 });
    g.state.age = 2;
    expect(g.buy('prod')).toBe(true);
    expect(g.node('prod')).toMatchObject({ tier: 2, level: 1 });
    expect(g.nodeName('prod')).toBe('Erzeuger II');
    expect(g.totalLevels).toBe(6);
  });

  it('maxTier sperrt weitere Stufen', () => {
    const g = new Game(fixture());
    g.state.nodes.boost = { tier: 1, level: 5 };
    expect(g.buyInfo('boost').block).toEqual({ kind: 'max' });
  });

  it('Fehlende Rohstoffe und Kosten über Lagergrenze', () => {
    const g = new Game(fixture());
    g.state.nodes.prod = { tier: 1, level: 4 };
    g.recompute();
    // Level 5 kostet 10 × 1,6^4 = 66 > Lager 50
    expect(g.buyInfo('prod').block).toEqual({ kind: 'cap', res: ['a'] });
  });

  it('Zeitalter-Aufstieg mit Doktrin', () => {
    const g = new Game(fixture());
    g.state.nodes.prod = { tier: 1, level: 3 };
    g.state.res.b = D(20);
    g.recompute();
    expect(g.ageInfo().ok).toBe(true);
    expect(g.ageUp('falsch')).toBe(false);
    expect(g.ageUp('d1')).toBe(true);
    expect(g.state.age).toBe(2);
    expect(g.stats['prod%:*']).toBe(1);
    expect(g.isVisible('c2')).toBe(true);
  });
});

describe('Wahlen und Fähigkeiten', () => {
  it('Wahl ist einmalig und wirkt', () => {
    const g = new Game(fixture());
    expect(g.choose('pick', 'z')).toBe(false);
    expect(g.choose('pick', 'x')).toBe(true);
    expect(g.chosen('pick')).toBe('x');
    expect(g.choose('pick', 'y')).toBe(false);
    expect(g.stats['prod%:a']).toBe(1);
  });

  it('Fähigkeit wirkt nur während der Dauer und hat Abklingzeit', () => {
    const g = new Game(fixture());
    expect(g.activateAbility('skill')).toBe(false); // nicht gekauft
    g.state.nodes.skill = { tier: 1, level: 1 };
    g.recompute();
    expect(g.stats['prod%:a']).toBeUndefined();
    expect(g.activateAbility('skill')).toBe(true);
    expect(g.stats['prod%:a']).toBe(1);
    expect(g.activateAbility('skill')).toBe(false);
    g.simulate(11);
    expect(g.stats['prod%:a']).toBeUndefined();
    expect(g.abilityCooldown('skill')).toBeCloseTo(19, 5);
    g.simulate(20);
    expect(g.activateAbility('skill')).toBe(true);
  });
});

describe('Speichern und Offline', () => {
  it('Rundreise über Text erhält Decimal-Werte', () => {
    const g = new Game(fixture());
    g.buy('prod');
    g.state.res.c = D('1e500');
    const s = deserialize(serialize(g.state), fixture());
    expect(s.res.c.eq(D('1e500'))).toBe(true);
    expect(s.nodes.prod.level).toBe(1);
  });

  it('Migration von Version 0', () => {
    const g = new Game(fixture());
    const old = JSON.parse(serialize(g.state));
    old.version = 0;
    delete old.viewed;
    delete old.abilities;
    delete old.waves;
    delete old.research;
    delete old.legacy;
    const s = deserialize(JSON.stringify(old), fixture());
    expect(s.version).toBe(5);
    expect(s.viewed).toEqual({});
    expect(s.abilities).toEqual({});
    expect(s.waves.next).toBe(1);
    expect(s.research.queue).toEqual([]);
    expect(s.legacy.runs).toBe(0);
  });

  it('Neuere Version wird abgelehnt', () => {
    expect(() => deserialize(JSON.stringify({ version: 999 }), fixture())).toThrow();
  });

  it('Speichern/Laden und Offline-Fortschritt (gekappt auf 2 h)', () => {
    const store = memStore();
    const g = new Game(fixture());
    g.buy('prod');
    saveGame(g, store, 1_000_000);
    expect(store.m.has(SAVE_KEY)).toBe(true);
    const g2 = loadGame(fixture(), store)!;
    const sum = applyOffline(g2, 1_000_000 + 3 * 60 * 1000)!;
    expect(sum.simulated).toBe(180);
    expect(g2.res('a').toNumber()).toBeCloseTo(30, 3);
    const sum2 = applyOffline(g2, 1_000_000 + 3 * 60 * 1000 + 10 * 3600 * 1000)!;
    expect(sum2.simulated).toBe(7200);
  });

  it('Kaputter Spielstand liefert null statt Absturz', () => {
    const store = memStore();
    store.setItem(SAVE_KEY, '{kaputt');
    const warn = console.warn;
    console.warn = () => {};
    expect(loadGame(fixture(), store)).toBeNull();
    console.warn = warn;
  });
});

describe('Export und Import', () => {
  it('Text-Export ist umkehrbar (auch mit Umlauten in der Chronik)', async () => {
    const { content } = await import('../src/data');
    const { Game } = await import('../src/engine/game');
    const { exportText, importText } = await import('../src/engine/save');
    const g = new Game(content);
    g.buy('forester');
    g.simulate(200);
    g.state.log.unshift({ t: 1, text: 'Größe – Prüfung ✓', kind: 'info' } as any);
    const t = exportText(g);
    expect(t.startsWith('ZDB1:')).toBe(true);
    const g2 = importText(content, t);
    expect(g2.res('trees').toNumber()).toBeCloseTo(g.res('trees').toNumber());
    expect(g2.state.log[0].text).toBe('Größe – Prüfung ✓');
    expect(() => importText(content, 'Unsinn')).toThrow();
  });
});
