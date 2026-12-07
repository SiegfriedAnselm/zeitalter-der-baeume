import { describe, expect, it } from 'vitest';
import { Game } from '../src/engine/game';
import { levelCost, scale } from '../src/engine/formulas';
import { D, fmt, fmtTime, roman } from '../src/engine/num';
import { applyOffline, loadGame, offlineEfficiency, offlineSimulated, saveGame, SAVE_KEY } from '../src/engine/save';
import { deserialize, OldSaveError, serialize } from '../src/engine/state';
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
  it('Level wirken multiplikativ (×1 / ×1,5 / ×2,2 / ×3,2 / ×4,6), neue Stufe ×3 auf Level 5', () => {
    const vals = [1, 2, 3, 4, 5].map((l) => scale(10, {}, 1, l, balance).toNumber());
    expect(vals).toEqual([10, 15, 22, 32, 46]);
    // Förster II startet bei 46 × 3 = 138 – nie schwächer als die Stufe davor
    expect(scale(10, {}, 2, 1, balance).toNumber()).toBeCloseTo(138);
    expect(scale(10, {}, 2, 1, balance).toNumber()).toBeGreaterThan(scale(10, {}, 1, 5, balance).toNumber());
    expect(scale(10, {}, 1, 0, balance).toNumber()).toBe(0);
  });

  it('„+X je Level“ (growth) bleibt linear', () => {
    const vals = [1, 2, 3, 4, 5].map((l) => scale(10, { growth: 0.25 }, 1, l, balance).toNumber());
    expect(vals).toEqual([10, 12.5, 15, 17.5, 20]);
    expect(scale(10, { growth: 0.25 }, 2, 1, balance).toNumber()).toBe(25);
  });

  it('Verarbeiter: Levelkosten steigen stärker als bei Sammlern', () => {
    const conv = fixture().nodes.find((n) => n.id === 'conv')!;
    expect(levelCost(conv, 1, 2, balance).a.toNumber()).toBe(11); // 5 × 2,2 = 11 (Verflechtung: 2,5 → 2,2)
    expect(balance.costLevelMultProcessor).toBeGreaterThan(balance.costLevelMult);
  });

  it('Kosten = Basis × 2,0^(L−1) × 16^(T−1)', () => {
    const def = fixture().nodes[0];
    expect(levelCost(def, 1, 1, balance)).toEqual({}); // erstes Level gratis
    // Verflechtung (VERFLECHTUNG.md 8): Levelfaktor 2,2 → 2,0, die Zeit kommt aus Hürden und Konkurrenz
    expect(levelCost(def, 1, 2, balance).a.toNumber()).toBe(20);
    expect(levelCost(def, 1, 3, balance).a.toNumber()).toBe(40);
    // Stufe II nutzt den zweiten Kostensatz; Kosten je Stufe ×16 (wachsen schneller als der Ertrag ×13,8)
    expect(levelCost(def, 2, 1, balance).b.toNumber()).toBe(160);
  });

  // Runde 3 (Level n = n Ressourcen): ersetzt „Level 4 und 5 brauchen zusätzliche Rohstoffe des Zeitalters“ (balance.levelExtras.perAge
  // gibt es nicht mehr). Die Güter je Level stehen fest in cost.levels; eigene Zusätze ohne levels (Test-Inhalte) gelten weiter.
  it('Level n kostet die ersten n Güter der Stufe (cost.levels)', () => {
    const def = { ...fixture().nodes[0], firstFree: false };
    const lv = { ...def, cost: { tiers: [{ a: 10 }], levels: [[['a', 10], ['food', 5], ['stone', 4], ['b', 3], ['c', 2]], [['b', 10], ['cloth', 5]]] as Array<Array<[string, number]>> } };
    for (let L = 1; L <= 5; L++) expect(Object.keys(levelCost(lv, 1, L, balance)).length).toBe(L);
    expect(Object.keys(levelCost(lv, 1, 3, balance))).toEqual(['a', 'food', 'stone']);
    // Mengen skalieren wie die Grundkosten: 5 × 2,0³ = 40
    expect(levelCost(lv, 1, 4, balance).food.toNumber()).toBe(40);
    // Stufe II hat ihre eigene Reihe; ist sie kürzer, bleibt es bei allen Gütern der Reihe.
    // Runde 3, Phase 2.9: Stufe II beginnt mit einem Gut mehr (stageExtraGoods = 1) – Level 1 also zwei Güter
    expect(Object.keys(levelCost(lv, 2, 1, balance))).toEqual(['b', 'cloth']);
    expect(Object.keys(levelCost(lv, 2, 1, { ...balance, stageExtraGoods: 0 }))).toEqual(['b']);
    expect(Object.keys(levelCost(lv, 2, 5, balance))).toEqual(['b', 'cloth']);
    // Ohne levels: nur Grundkosten (keine Epochen-Zusätze mehr)
    expect(Object.keys(levelCost(def, 1, 5, balance))).toEqual(['a']);
    // Eigene Zusätze ohne levels (Test-Inhalte) und Abschalten
    const own = { ...def, cost: { tiers: [{ a: 10 }], extras: { 4: { b: 3 }, 5: { c: 2 } } } };
    expect(Object.keys(levelCost(own, 1, 5, balance))).toEqual(['a', 'b', 'c']);
    const ladder = { ...def, cost: { tiers: [{ a: 10 }], extras: { 2: { b: 3 }, 4: { a: 2 } } } };
    expect(Object.keys(levelCost(ladder, 1, 2, balance))).toEqual(['a', 'b']);
    expect(levelCost(ladder, 1, 4, balance).a.toNumber()).toBe(12 * 8);
    const none = { ...def, cost: { tiers: [{ a: 10 }], extras: false as const } };
    expect(Object.keys(levelCost(none, 1, 5, balance))).toEqual(['a']);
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

  it('Auslastungsregler: 50 % halbiert, Stufen werden gerundet', () => {
    const g = new Game(fixture());
    g.buy('prod');
    g.setLoad('prod', 0.5);
    g.simulate(60);
    expect(g.res('a').toNumber()).toBeCloseTo(5, 3);
    g.setLoad('prod', 0.3);
    expect(g.load('prod')).toBe(0.25);
    g.setLoad('prod', 1);
    expect(g.state.nodes.prod.load).toBeUndefined();
  });

  it('Reserve: Verbraucher lassen den Rest übrig', () => {
    const c = fixture();
    c.resources[0].reserve = 10;
    const g = new Game(c);
    g.state.nodes.conv = { tier: 1, level: 1 };
    g.state.res.a = D(25);
    g.recompute();
    g.simulate(120);
    expect(g.res('a').toNumber()).toBeCloseTo(10, 5);
    expect(g.machines.conv.limit).toBe('input');
  });

  it('Lieferung: startet bei 100 % und wächst multiplikativ', () => {
    const c = fixture();
    c.resources[0].raw = true;
    c.nodes.push(
      { id: 'l1', category: 'c1', name: 'L1', desc: '', effects: [{ type: 'stat', key: 'x:delivery', amount: 0.5 }], cost: { tiers: [{ c: 1 }] } },
      { id: 'l2', category: 'c1', name: 'L2', desc: '', effects: [{ type: 'stat', key: 'x:delivery', amount: 1 }], cost: { tiers: [{ c: 1 }] } },
    );
    const g = new Game(c);
    g.buy('prod');
    expect(g.delivery()).toBe(1);
    expect(g.machines.prod.max.mul(60).toNumber()).toBeCloseTo(10);
    g.state.nodes.l1 = { tier: 1, level: 1 };
    g.state.nodes.l2 = { tier: 1, level: 1 };
    g.recompute();
    expect(g.delivery()).toBeCloseTo(3); // 1,5 × 2
    expect(g.machines.prod.max.mul(60).toNumber()).toBeCloseTo(30);
  });

  it('Benötigt-Liste: erfüllte und fehlende Bedingungen', () => {
    const g = new Game(fixture());
    const reqs = g.requirements('conv');
    expect(reqs).toHaveLength(1);
    expect(reqs[0]).toMatchObject({ kind: 'cond', ok: false, cur: 0, need: 20 });
    g.buy('prod');
    g.simulate(130);
    expect(g.requirements('conv')[0].ok).toBe(true);
    const any = g.reqItems({ any: [{ age: 2 }, { stat: 'made:a', gte: 1 }] });
    expect(any[0]).toMatchObject({ kind: 'any', ok: true });
  });

  it('Wird gebraucht für: Verarbeiter, Kosten, Zeitalter', () => {
    const g = new Game(fixture());
    expect(g.usedFor('a')).toEqual({ inputs: ['conv'], costs: ['prod', 'conv'], ages: [], wear: [] });
    expect(g.usedFor('b').ages).toEqual([2]);
    expect(g.makersOf('b').map((n) => n.id)).toEqual(['conv']);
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

  // Runde 3, Phase 2.8: Stufe II ist ein eigener Knoten im Ring der nächsten Epoche, am Vorgänger
  it('Level 5 → Stufe II ist ein eigener Knoten der nächsten Epoche und löst den Vorgänger ab', () => {
    const g = new Game(fixture());
    g.state.nodes.prod = { tier: 1, level: 5 };
    g.state.res.b = D(1000);
    g.recompute();
    expect(g.buyInfo('prod').block).toEqual({ kind: 'max' });
    const t2 = g.nodeById.get('prod_t2')!;
    expect(t2).toMatchObject({ stage: 2, base: 'prod', after: 'prod', ring: 2 });
    expect(g.isVisible('prod_t2')).toBe(false);
    g.state.age = 2;
    g.recompute();
    expect(g.isVisible('prod_t2')).toBe(true);
    expect(g.buy('prod_t2')).toBe(true);
    expect(g.node('prod_t2')).toMatchObject({ tier: 2, level: 1 });
    expect(g.node('prod')).toMatchObject({ level: 5, off: true });
    expect(g.nodeName('prod_t2')).toBe('Erzeuger II');
    expect(g.totalLevels).toBe(6);
    expect(g.totalLevelsOf('prod')).toBe(6);
    // Der Nachfolger wirkt allein (Stufe II L1 = ×3 von Stufe I L5), der Vorgänger nicht mehr
    expect(g.machines.prod.max.toNumber()).toBe(0);
    expect(g.machines.prod_t2.max.toNumber()).toBeGreaterThan(0);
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
    // Runde 3, Phase 2.5: nur während einer laufenden Welle; Abklingzeit = Datenwert × abilityCooldownMult
    expect(g.activateAbility('skill')).toBe(false);
    const wave = () => (g.state.waves.battle = { wave: 1 } as any);
    wave();
    expect(g.activateAbility('skill')).toBe(true);
    g.state.waves.battle = null;
    expect(g.stats['prod%:a']).toBe(1);
    wave();
    expect(g.activateAbility('skill')).toBe(false);
    g.state.waves.battle = null;
    g.simulate(11);
    expect(g.stats['prod%:a']).toBeUndefined();
    const cd = 30 * g.balance.abilityCooldownMult;
    expect(g.abilityCooldown('skill')).toBeCloseTo(cd - 11, 5);
    g.simulate(cd - 11);
    wave();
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

  it('Spielstand-Schnitt: wird abgelehnt statt migriert – vorher: Migration von Version 0', () => {
    const g = new Game(fixture());
    const old = JSON.parse(serialize(g.state));
    old.version = 0;
    delete old.viewed;
    delete old.abilities;
    delete old.waves;
    delete old.research;
    delete old.legacy;
    // Runde 3: Spielstand-Schnitt (SAVE_CUT_VERSION 13) – Stände vor v13 werden nicht mehr migriert, sondern abgelehnt;
    // der Rohtext bleibt zum Sichern erhalten (ENTSCHEIDUNGEN.md). Ersetzt die alte Migrations-Prüfung dieses Tests.
    expect(() => deserialize(JSON.stringify(old), fixture())).toThrow(OldSaveError);
    try {
      deserialize(JSON.stringify(old), fixture());
    } catch (e) {
      expect((e as OldSaveError).raw).toBe(JSON.stringify(old));
    }
  });

  it('Spielstand-Schnitt: wird abgelehnt statt migriert – vorher: Migration von Version 5: Pause wird zur Auslastung 0 %', () => {
    const g = new Game(fixture());
    g.buy('prod');
    const old = JSON.parse(serialize(g.state));
    old.version = 5;
    old.nodes.prod = { tier: 1, level: 1, paused: true };
    old.nodes.boost = { tier: 1, level: 2, paused: false };
    // Runde 3: Spielstand-Schnitt (SAVE_CUT_VERSION 13) – Stände vor v13 werden nicht mehr migriert, sondern abgelehnt;
    // der Rohtext bleibt zum Sichern erhalten (ENTSCHEIDUNGEN.md). Ersetzt die alte Migrations-Prüfung dieses Tests.
    expect(() => deserialize(JSON.stringify(old), fixture())).toThrow(OldSaveError);
    try {
      deserialize(JSON.stringify(old), fixture());
    } catch (e) {
      expect((e as OldSaveError).raw).toBe(JSON.stringify(old));
    }
  });

  it('Neuere Version wird abgelehnt', () => {
    expect(() => deserialize(JSON.stringify({ version: 999 }), fixture())).toThrow();
  });

  // Runde 3, Phase 2 (Plan 2.7): Urzeit 15 %, nach 2 h nur noch die Hälfte, höchstens 8 h
  it('Speichern/Laden und Offline-Fortschritt (15 % Leistung in der Urzeit, nach 2 h halbiert, gekappt auf 8 h)', () => {
    const store = memStore();
    const g = new Game(fixture());
    g.buy('prod');
    saveGame(g, store, 1_000_000);
    expect(store.m.has(SAVE_KEY)).toBe(true);
    const g2 = loadGame(fixture(), store)!;
    const sum = applyOffline(g2, 1_000_000 + 3 * 60 * 1000)!;
    expect(sum.counted).toBe(180);
    expect(sum.efficiency).toBeCloseTo(0.15);
    expect(sum.simulated).toBeCloseTo(27);
    expect(g2.res('a').toNumber()).toBeCloseTo(4.5, 3);
    const sum2 = applyOffline(g2, 1_000_000 + 3 * 60 * 1000 + 10 * 3600 * 1000)!;
    expect(sum2.counted).toBe(8 * 3600);
    // 2 h mit 15 %, die übrigen 6 h mit 7,5 %
    expect(sum2.efficiencyLate).toBeCloseTo(0.075);
    expect(sum2.decayAfter).toBe(2 * 3600);
    expect(sum2.simulated).toBeCloseTo(2 * 3600 * 0.15 + 6 * 3600 * 0.075);
  });

  it('Offline-Leistung steigt je Epoche um 5 % bis höchstens 50 %', () => {
    const g = new Game(fixture());
    const eff = [1, 2, 5, 8, 9, 12].map((age) => {
      g.state.age = age;
      return offlineEfficiency(g);
    });
    // Runde 3, Phase 2: Urzeit 15 %, +5 % je Epoche, höchstens 50 %
    expect(eff.map((e) => Math.round(e * 100))).toEqual([15, 20, 35, 50, 50, 50]);
  });

  it('Offline: genau 2 h zählen voll, jede Stunde danach nur halb', () => {
    const g = new Game(fixture());
    const two = offlineSimulated(g, 2 * 3600);
    expect(two.simulated).toBeCloseTo(2 * 3600 * 0.15);
    const three = offlineSimulated(g, 3 * 3600);
    expect(three.simulated - two.simulated).toBeCloseTo(3600 * 0.075);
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
